// cn() — the class-merge helper every generated component imports as "@/lib/utils".
// Emitted into generated apps alongside the component library.
// Peer deps the library expects in the target app:
//   clsx, tailwind-merge, class-variance-authority, @radix-ui/react-*,
//   lucide-react, recharts, framer-motion, react-hook-form, zod, @hookform/resolvers
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
