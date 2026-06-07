import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import path from "path";
import { fileURLToPath } from "url";
import prisma from "./config/db.js";

import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/products.js";
import carrierRoutes from "./routes/carriers.js";
import orderRoutes from "./routes/orders.js";
import shipmentRoutes from "./routes/shipments.js";
import rateRoutes from "./routes/rates.js";
import alertRoutes from "./routes/alerts.js";
import aiRoutes from "./routes/ai.js";
import seedRoutes from "./routes/seed.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:3000", credentials: true }));
app.use(express.json({ limit: "10mb" }));

const authLimiter = rateLimit({
  windowMs: 60_000,
  max: 10,
  message: { error: "Too many attempts. Try again in a minute." },
});

const apiLimiter = rateLimit({
  windowMs: 60_000,
  max: 100,
  message: { error: "Rate limit exceeded. Slow down." },
});

app.use("/api/auth", authLimiter);
app.use("/api", apiLimiter);

app.get("/api/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", db: "ok" });
  } catch {
    res.status(503).json({ status: "down", db: "fail" });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/carriers", carrierRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/shipments", shipmentRoutes);
app.use("/api/rates", rateRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/seed", seedRoutes);

app.use(express.static(path.join(__dirname, "../frontend/dist")));
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/dist/index.html"));
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({
    error: process.env.NODE_ENV === "production" ? "Internal server error" : err.message,
  });
});

const server = app.listen(PORT, "0.0.0.0", () => {
  console.log(`RouteRight API running on port ${PORT}`);
});

process.on("SIGTERM", () => {
  server.close(() => prisma.$disconnect());
});

process.on("SIGINT", () => {
  server.close(() => prisma.$disconnect());
});