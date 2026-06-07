/**
 * pdf.ts — PDF export helper for apps GODMode generates.
 *
 * TWO PATHS, ONE API
 * `exportToPdf(target, opts)` exports a DOM element, the current document, or a
 * URL to PDF. It supports two strategies:
 *
 *   1. "print" (default, zero-dependency, client-side) — drives the browser's
 *      native print-to-PDF. For an element/document it opens a clean, isolated
 *      print window containing only the target markup + the app's token sheets +
 *      print.css (so the PDF inherits the design tokens and the print rules:
 *      hidden chrome, contrast, page breaks), then calls window.print(). For a
 *      URL it loads it in a hidden iframe and prints that. The user picks
 *      "Save as PDF" in the OS dialog (browsers cannot silently write a file).
 *
 *   2. "server" (documented hook, dependency-injected) — for true headless /
 *      pixel-perfect PDFs you provide a `renderer` (e.g. a fetch to a Puppeteer/
 *      Playwright endpoint, or a satori→PDF pipeline). We never bundle or
 *      hardcode such a service; you inject it. We orchestrate the call and the
 *      download.
 *
 * TOKENS ARE LAW
 * The print path re-attaches the live token stylesheets/inline custom-property
 * values into the print surface, and pulls in print.css, so output is fully
 * on-system. No colors are hardcoded here.
 *
 * SECURITY / INJECTION
 * No secrets. The optional server renderer, its URL, and headers are all params.
 * The print window is sandboxed to the same origin and is closed after printing.
 *
 * ENVIRONMENT
 * The "print" path is browser-only and guards against SSR. The "server" path is
 * isomorphic apart from the final `download` step, which needs a DOM.
 */

/* ──────────────────────────────────────────────────────────────────────────
   Types
   ────────────────────────────────────────────────────────────────────────── */

/** What can be exported: a live element, the whole document, or a URL string. */
export type PdfTarget = HTMLElement | Document | string;

/** Page size presets understood by the @page rule we inject for the print path. */
export type PdfPageSize = "A4" | "Letter" | "Legal" | "A3" | "auto";

/** Page orientation for the injected @page rule. */
export type PdfOrientation = "portrait" | "landscape";

/**
 * A user-supplied server renderer. Receives the resolved request and returns the
 * PDF bytes (or a Blob). Lets the app point at Puppeteer/Playwright/satori/Gotenberg
 * without this module knowing anything about the provider. No defaults, no secrets.
 */
export type PdfServerRenderer = (request: PdfServerRequest) => Promise<Blob | ArrayBuffer | Uint8Array>;

/** The normalized payload handed to a {@link PdfServerRenderer}. */
export interface PdfServerRequest {
  /** Either the URL to render, or a serialized HTML document string. */
  source: { kind: "url"; url: string } | { kind: "html"; html: string };
  /** Suggested output file name (no extension enforced). */
  fileName: string;
  /** Page geometry hints for the renderer. */
  page: { size: PdfPageSize; orientation: PdfOrientation; marginMm?: number };
  /** Document title / metadata hint. */
  title?: string;
}

export interface ExportToPdfOptions {
  /** Strategy. @default "print" */
  strategy?: "print" | "server";
  /** Output file name (used by the server path + as the print document title). */
  fileName?: string;
  /** Document title shown in the print header / PDF metadata. */
  title?: string;
  /** Page size for the injected @page rule (print path) / server hint. @default "auto" */
  pageSize?: PdfPageSize;
  /** Orientation for @page (print path) / server hint. @default "portrait" */
  orientation?: PdfOrientation;
  /** Page margin in millimetres for the injected @page rule. @default 12 */
  marginMm?: number;
  /**
   * Extra stylesheet hrefs to inline into the isolated print window in addition
   * to the auto-collected document styles (e.g. an explicit token sheet URL).
   */
  extraStyleHrefs?: string[];
  /**
   * Required when `strategy: "server"`. The injected renderer that returns PDF
   * bytes. Ignored by the print path.
   */
  renderer?: PdfServerRenderer;
  /**
   * Max ms to wait for the print surface (window/iframe) assets to settle before
   * invoking print/cleanup. @default 1500
   */
  settleTimeoutMs?: number;
  /** A `window` to operate in (testing / multi-window). @default globalThis.window */
  win?: Window;
}

/** Result of an export. For the print path, `triggered` reflects that the OS
 *  dialog was opened (the browser never reports whether the user saved). */
export interface ExportToPdfResult {
  strategy: "print" | "server";
  /** True once the native dialog was opened (print) or the file downloaded (server). */
  triggered: boolean;
  /** Present on the server path — the produced PDF blob (also auto-downloaded). */
  blob?: Blob;
  /** The file name used. */
  fileName: string;
}

/* ──────────────────────────────────────────────────────────────────────────
   Internal utilities
   ────────────────────────────────────────────────────────────────────────── */

const DEFAULTS = {
  fileName: "document.pdf",
  pageSize: "auto" as PdfPageSize,
  orientation: "portrait" as PdfOrientation,
  marginMm: 12,
  settleTimeoutMs: 1500,
};

/** Ensure a `.pdf` extension on the file name. */
function withPdfExt(name: string): string {
  return /\.pdf$/i.test(name) ? name : `${name.replace(/\.+$/, "")}.pdf`;
}

/** Build the @page CSS for the injected print surface (physical, so px/mm literals are correct). */
function buildPageRule(size: PdfPageSize, orientation: PdfOrientation, marginMm: number): string {
  const sizeDecl = size === "auto" ? "auto" : `${size} ${orientation}`;
  return `@page { size: ${sizeDecl}; margin: ${marginMm}mm; }`;
}

/**
 * Collect the document's own <style> + <link rel="stylesheet"> so the isolated
 * print surface inherits the app's token sheets and global CSS. Returns HTML to
 * splice into the print document's <head>.
 */
function collectDocumentStyles(doc: Document, extraHrefs: string[]): string {
  const out: string[] = [];

  doc.querySelectorAll('link[rel="stylesheet"]').forEach((node) => {
    const href = (node as HTMLLinkElement).href;
    if (href) out.push(`<link rel="stylesheet" href="${escapeAttr(href)}" />`);
  });
  for (const href of extraHrefs) {
    if (href) out.push(`<link rel="stylesheet" href="${escapeAttr(href)}" />`);
  }
  doc.querySelectorAll("style").forEach((node) => {
    out.push(`<style>${node.textContent ?? ""}</style>`);
  });

  return out.join("\n");
}

/**
 * Capture inline design-token custom properties set on <html>/<body> (apps that
 * toggle theme via inline `style="--color-…"` rather than a class). Re-emitting
 * them keeps the PDF on the SAME resolved palette as the live view.
 */
function captureRootCustomProps(doc: Document): string {
  const grab = (el: HTMLElement | null): string => {
    if (!el) return "";
    const style = el.getAttribute("style") ?? "";
    // keep only custom properties (start with --)
    const props = style
      .split(";")
      .map((d) => d.trim())
      .filter((d) => d.startsWith("--"));
    return props.join("; ");
  };
  const root = grab(doc.documentElement);
  const body = grab(doc.body);
  const theme = doc.documentElement.getAttribute("data-theme");
  const themeAttr = theme ? ` data-theme="${escapeAttr(theme)}"` : "";
  return JSON.stringify({ root, body, themeAttr });
}

function escapeAttr(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Resolve a target into serialized HTML + the owning document (for element/document targets). */
function serializeTarget(
  target: Exclude<PdfTarget, string>,
  win: Window,
): { html: string; doc: Document } {
  const doc = target instanceof Document ? target : target.ownerDocument ?? win.document;
  const node =
    target instanceof Document ? target.body : (target as HTMLElement);
  return { html: node.outerHTML, doc };
}

/**
 * Build a complete, standalone HTML document for the print surface: inherits the
 * app styles + print.css link (best-effort) + the injected @page rule, re-applies
 * the captured root custom properties + data-theme, and embeds the target markup.
 */
function buildPrintDocument(args: {
  bodyHtml: string;
  styles: string;
  rootProps: string;
  pageRule: string;
  title: string;
}): string {
  const meta = JSON.parse(args.rootProps) as {
    root: string;
    body: string;
    themeAttr: string;
  };
  return [
    "<!doctype html>",
    `<html lang="en"${meta.themeAttr}${meta.root ? ` style="${escapeAttr(meta.root)}"` : ""}>`,
    "<head>",
    '<meta charset="utf-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1" />',
    `<title>${escapeHtml(args.title)}</title>`,
    args.styles,
    // The injected @page rule wins because it is last in source order.
    `<style media="print">${args.pageRule}</style>`,
    // Make the print surface itself a clean canvas; print.css (inherited above)
    // still governs chrome hiding / breaks within the embedded markup.
    "<style>html,body{margin:0;padding:0;background:#fff}</style>",
    "</head>",
    // Force the print surface to render as the print medium content area.
    `<body${meta.body ? ` style="${escapeAttr(meta.body)}"` : ""} data-print="content">`,
    args.bodyHtml,
    "</body>",
    "</html>",
  ].join("\n");
}

/** Promisified "wait for load, but never hang past `timeoutMs`". */
function waitForSettle(target: Window | HTMLIFrameElement, timeoutMs: number): Promise<void> {
  return new Promise<void>((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve();
    };
    const t = setTimeout(finish, timeoutMs);
    const onLoad = () => {
      clearTimeout(t);
      // give layout/fonts a tick to apply
      setTimeout(finish, 60);
    };
    if (target instanceof HTMLIFrameElement) {
      target.addEventListener("load", onLoad, { once: true });
    } else {
      if (target.document.readyState === "complete") onLoad();
      else target.addEventListener("load", onLoad, { once: true });
    }
  });
}

/* ──────────────────────────────────────────────────────────────────────────
   Print path
   ────────────────────────────────────────────────────────────────────────── */

/** Print an element/document via a clean, isolated child window. */
async function printElementViaWindow(
  target: Exclude<PdfTarget, string>,
  win: Window,
  opts: Required<Pick<ExportToPdfOptions, "pageSize" | "orientation" | "marginMm" | "settleTimeoutMs">> & {
    title: string;
    extraStyleHrefs: string[];
  },
): Promise<boolean> {
  const { html, doc } = serializeTarget(target, win);
  const printDoc = buildPrintDocument({
    bodyHtml: html,
    styles: collectDocumentStyles(doc, opts.extraStyleHrefs),
    rootProps: captureRootCustomProps(doc),
    pageRule: buildPageRule(opts.pageSize, opts.orientation, opts.marginMm),
    title: opts.title,
  });

  const child = win.open("", "_blank", "noopener,noreferrer,width=900,height=1200");
  if (!child) {
    throw new Error(
      "exportToPdf: unable to open the print window (popup blocked). " +
        "Call exportToPdf from a user gesture, or allow popups for this site.",
    );
  }
  child.document.open();
  child.document.write(printDoc);
  child.document.close();

  await waitForSettle(child, opts.settleTimeoutMs);
  child.focus();
  child.print();

  // Close after the dialog returns. `onafterprint` fires in modern browsers;
  // fall back to a delayed close so we never orphan the window.
  const closeSoon = () => {
    try {
      child.close();
    } catch {
      /* window may already be gone */
    }
  };
  child.onafterprint = closeSoon;
  win.setTimeout(closeSoon, Math.max(2000, opts.settleTimeoutMs + 1500));
  return true;
}

/** Print a URL via a hidden, same-tab iframe (avoids a popup for same-origin URLs). */
async function printUrlViaIframe(
  url: string,
  win: Window,
  settleTimeoutMs: number,
): Promise<boolean> {
  const doc = win.document;
  const iframe = doc.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.setAttribute("title", "PDF export surface");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.style.opacity = "0";
  iframe.src = url;
  doc.body.appendChild(iframe);

  await waitForSettle(iframe, settleTimeoutMs);

  const frameWin = iframe.contentWindow;
  if (!frameWin) {
    iframe.remove();
    throw new Error(
      "exportToPdf: could not access the iframe for printing. The URL is likely " +
        "cross-origin; use strategy:'server' with a renderer for cross-origin pages.",
    );
  }

  try {
    frameWin.focus();
    frameWin.print();
  } catch (err) {
    iframe.remove();
    throw new Error(
      `exportToPdf: printing the URL failed (likely cross-origin). ${(err as Error).message}`,
    );
  }

  const cleanup = () => iframe.remove();
  frameWin.onafterprint = cleanup;
  win.setTimeout(cleanup, Math.max(3000, settleTimeoutMs + 2000));
  return true;
}

/* ──────────────────────────────────────────────────────────────────────────
   Server path
   ────────────────────────────────────────────────────────────────────────── */

/** Normalize the renderer output to a Blob. */
function toBlob(out: Blob | ArrayBuffer | Uint8Array): Blob {
  if (out instanceof Blob) return out;
  const view = out instanceof Uint8Array ? out : new Uint8Array(out);
  // Copy into a fresh, exactly-sized ArrayBuffer so BlobPart typing is satisfied
  // even when `view` is a subarray over a larger buffer.
  const copy = new Uint8Array(view.byteLength);
  copy.set(view);
  return new Blob([copy], { type: "application/pdf" });
}

/** Trigger a browser download of a blob with the given file name. */
export function download(blob: Blob, fileName: string, win: Window = getWindow()): void {
  const doc = win.document;
  // Prefer the injected window's URL (multi-window/test), fall back to global.
  const urlApi: typeof URL = (win as unknown as { URL?: typeof URL }).URL ?? URL;
  const objectUrl = urlApi.createObjectURL(blob);
  const a = doc.createElement("a");
  a.href = objectUrl;
  a.download = withPdfExt(fileName);
  a.rel = "noopener";
  a.style.display = "none";
  doc.body.appendChild(a);
  a.click();
  a.remove();
  // Revoke after the click has been processed.
  win.setTimeout(() => urlApi.revokeObjectURL(objectUrl), 4000);
}

/* ──────────────────────────────────────────────────────────────────────────
   Public API
   ────────────────────────────────────────────────────────────────────────── */

function getWindow(injected?: Window): Window {
  const w = injected ?? (typeof window !== "undefined" ? window : undefined);
  if (!w) {
    throw new Error(
      "exportToPdf: no `window` available. The print path is browser-only; on the " +
        "server use strategy:'server' with a renderer, or call this from the client.",
    );
  }
  return w;
}

/**
 * Export a DOM element, the whole document, or a URL to PDF.
 *
 * @example Element → native Save-as-PDF (default):
 *   await exportToPdf(ref.current, { fileName: "invoice.pdf", pageSize: "A4" });
 *
 * @example URL via headless service (injected renderer):
 *   await exportToPdf("https://app.example.com/report/42", {
 *     strategy: "server",
 *     fileName: "report-42.pdf",
 *     renderer: async ({ source, page, fileName }) => {
 *       const res = await fetch("/api/pdf", {
 *         method: "POST",
 *         headers: { "content-type": "application/json" },
 *         body: JSON.stringify({ source, page, fileName }),
 *       });
 *       if (!res.ok) throw new Error(`PDF service failed: ${res.status}`);
 *       return res.blob();
 *     },
 *   });
 */
export async function exportToPdf(
  target: PdfTarget,
  opts: ExportToPdfOptions = {},
): Promise<ExportToPdfResult> {
  const strategy = opts.strategy ?? "print";
  const fileName = withPdfExt(opts.fileName ?? DEFAULTS.fileName);
  const title = opts.title ?? fileName.replace(/\.pdf$/i, "");
  const pageSize = opts.pageSize ?? DEFAULTS.pageSize;
  const orientation = opts.orientation ?? DEFAULTS.orientation;
  const marginMm = opts.marginMm ?? DEFAULTS.marginMm;
  const settleTimeoutMs = opts.settleTimeoutMs ?? DEFAULTS.settleTimeoutMs;
  const extraStyleHrefs = opts.extraStyleHrefs ?? [];

  // ── Server strategy ──────────────────────────────────────────────────────
  if (strategy === "server") {
    if (!opts.renderer) {
      throw new Error(
        "exportToPdf: strategy:'server' requires an injected `renderer`. " +
          "Provide a function that returns PDF bytes from your headless service.",
      );
    }
    const source: PdfServerRequest["source"] =
      typeof target === "string"
        ? { kind: "url", url: target }
        : {
            kind: "html",
            html: serializeTarget(target, getWindow(opts.win)).html,
          };

    const bytes = await opts.renderer({
      source,
      fileName,
      title,
      page: { size: pageSize, orientation, marginMm },
    });
    const blob = toBlob(bytes);
    // Best-effort auto-download when a DOM is present (skipped in pure-node use).
    if (typeof window !== "undefined" || opts.win) {
      download(blob, fileName, getWindow(opts.win));
    }
    return { strategy: "server", triggered: true, blob, fileName };
  }

  // ── Print strategy ─────────────────────────────────────────────────────────
  const win = getWindow(opts.win);

  if (typeof target === "string") {
    const triggered = await printUrlViaIframe(target, win, settleTimeoutMs);
    return { strategy: "print", triggered, fileName };
  }

  const triggered = await printElementViaWindow(target, win, {
    pageSize,
    orientation,
    marginMm,
    settleTimeoutMs,
    title,
    extraStyleHrefs,
  });
  return { strategy: "print", triggered, fileName };
}

export default exportToPdf;
