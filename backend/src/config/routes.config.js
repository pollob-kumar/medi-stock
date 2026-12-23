/**
 * Global API Route Mount Table — Change any endpoint prefix here
 * and Express mounts update automatically (keep in sync with `src/lib/api/index.ts`).
 */
export const API_ROUTES = {
  health: "/health",
  auth: "/auth",
  store: "/store",
  orders: "/orders",
  dashboard: "/dashboard",
  medicines: "/medicines",
  batches: "/batches",
  alerts: "/alerts",
  pos: "/pos",
  sales: "/sales",
  clinical: "/clinical",
  interactionsCheck: "/interactions/check",
  ocr: "/ocr",
  suppliers: "/suppliers",
  purchaseOrders: "/purchase-orders",
};
