import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { APP_CONFIG } from "./config/app.config.js";
import { API_ROUTES } from "./config/routes.config.js";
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
  const prefix = APP_CONFIG.apiPrefix;

  const configuredOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        if (configuredOrigins.includes(origin) || APP_CONFIG.corsLocalOriginRegex.test(origin)) {
          return cb(null, true);
        }
        return cb(null, false);
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: APP_CONFIG.jsonBodyLimit }));

  app.get(`${prefix}${API_ROUTES.health}`, (_req, res) => {
    res.json({
      success: true,
      service: "medistock-backend",
      mongoState: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    });
  });

  app.use(`${prefix}${API_ROUTES.auth}`, authRoutes);
  app.use(`${prefix}${API_ROUTES.store}`, storeRoutes);
  app.use(`${prefix}${API_ROUTES.orders}`, ordersRoutes);
  app.use(`${prefix}${API_ROUTES.dashboard}`, dashboardRoutes);
  app.use(`${prefix}${API_ROUTES.medicines}`, medicinesRoutes);
  app.use(`${prefix}${API_ROUTES.batches}`, batchesRoutes);
  app.use(`${prefix}${API_ROUTES.alerts}`, alertsRoutes);
  app.use(`${prefix}${API_ROUTES.pos}`, salesRoutes);
  app.use(`${prefix}${API_ROUTES.sales}`, salesRoutes);
  app.use(`${prefix}${API_ROUTES.clinical}`, clinicalRoutes);
  app.post(`${prefix}${API_ROUTES.interactionsCheck}`, checkDdiHandler);
  app.use(`${prefix}${API_ROUTES.ocr}`, ocrRoutes);
  app.use(`${prefix}${API_ROUTES.suppliers}`, suppliersRoutes);
  app.use(`${prefix}${API_ROUTES.purchaseOrders}`, purchaseOrdersRoutes);
  app.use(prefix, analyticsRoutes);
  app.use(prefix, reportsSettingsRoutes);

  app.use(prefix, (req, res) => {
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
