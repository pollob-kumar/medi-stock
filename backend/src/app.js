import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import authRoutes from "./routes/auth.routes.js";
import storeRoutes from "./routes/store.routes.js";
import ordersRoutes from "./routes/orders.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import medicinesRoutes from "./routes/medicines.routes.js";
import batchesRoutes from "./routes/batches.routes.js";
import alertsRoutes from "./routes/alerts.routes.js";
import salesRoutes from "./routes/sales.routes.js";
import clinicalRoutes, { checkDdiHandler } from "./routes/clinical.routes.js";
import ocrRoutes from "./routes/ocr.routes.js";
import suppliersRoutes from "./routes/suppliers.routes.js";
import analyticsRoutes from "./routes/analytics.routes.js";
import purchaseOrdersRoutes from "./routes/purchaseOrders.routes.js";
import reportsSettingsRoutes from "./routes/reportsSettings.routes.js";

export function createApp() {
  const app = express();

  const configuredOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",").map((s) => s.trim()).filter(Boolean)
    : [];
  const localDevOrigin = /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/;

  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        if (configuredOrigins.includes(origin) || localDevOrigin.test(origin)) {
          return cb(null, true);
        }
        return cb(null, false);
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/v1/health", (_req, res) => {
    res.json({
      success: true,
      service: "medistock-backend",
      mongoState: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    });
  });

  app.use("/api/v1/auth", authRoutes);
  app.use("/api/v1/store", storeRoutes);
  app.use("/api/v1/orders", ordersRoutes);
  app.use("/api/v1/dashboard", dashboardRoutes);
  app.use("/api/v1/medicines", medicinesRoutes);
  app.use("/api/v1/batches", batchesRoutes);
  app.use("/api/v1/alerts", alertsRoutes);
  app.use("/api/v1/pos", salesRoutes);
  app.use("/api/v1/sales", salesRoutes);
  app.use("/api/v1/clinical", clinicalRoutes);
  app.post("/api/v1/interactions/check", checkDdiHandler);
  app.use("/api/v1/ocr", ocrRoutes);
  app.use("/api/v1/suppliers", suppliersRoutes);
  app.use("/api/v1/purchase-orders", purchaseOrdersRoutes);
  app.use("/api/v1", analyticsRoutes);
  app.use("/api/v1", reportsSettingsRoutes);

  app.use("/api/v1", (req, res) => {
    res.status(404).json({ success: false, message: `No route for ${req.method} ${req.originalUrl}` });
  });

  app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    const message = err.message || "Internal server error";
    if (status >= 500) console.error(err);
    res.status(status).json({ success: false, message });
  });

  return app;
}
