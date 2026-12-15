import { request, type Query } from "./client";
import type { Alert, AllocationResult, Batch, Interaction, Medicine, MedicineWithStock, OnlineOrder, OrderStatus, Paginated, PaymentMethod, PurchaseOrder, Sale, Settings, StoreProduct, Supplier, User } from "../types";

export type DashboardSummary = {
  inventoryValue: number; valueAtRisk: number; lowStockCount: number; totalMedicines: number; todaySales: number; todayInvoices: number;
  expiryRadar: Record<"D30" | "D60" | "D90" | "EXPIRED", { count: number; value: number }>;
  salesTrend: { date: string; revenue: number; invoices: number }[]; topSelling: { brandName: string; units: number }[];
};
export type DdiAlert = Interaction & { medicineA: string; medicineB: string };
export type AbcXyzRow = { medicineId: string; brandName: string; genericName: string; annualUnits: number; annualRevenue: number; cv: number; abc: "A" | "B" | "C"; xyz: "X" | "Y" | "Z"; segment: string; stock: number };
export type Forecast = { medicineId: string; brandName: string; model: string; history: { month: string; units: number }[]; daily: { date: string; predicted: number; lower: number; upper: number }[]; leadTimeDays: number; supplierId: string | null; onHand: number; avgDaily: number; safetyStock: number; reorderPoint: number; demand30: number; recommendedQty: number; daysOfCover: number };
export type CartLine = { medicineId: string; requestedQuantity: number; preferredBatchId?: string };
export type OcrMatch = { extractedText: string; matchedMedicineId: string; brandName: string; genericName: string; confidence: number; inStock: boolean; availableQuantity: number };
export type PublicPharmacyInfo = Pick<Settings, "pharmacyName" | "branch" | "address" | "phone" | "vatRate">;

export const api = {
  auth: {
    login: (email: string, password: string) => request<{ success: boolean; token: string; user: User }>("POST", "/auth/login", { body: { email, password } }),
    signup: (body: { name: string; email: string; phone: string; password: string }) => request<{ success: boolean; token: string; user: User }>("POST", "/auth/signup", { body }),
    me: () => request<{ success: boolean; user: User }>("GET", "/auth/me"),
    logout: () => request<{ success: boolean }>("POST", "/auth/logout"),
    register: (body: { name: string; email: string; password: string; role: User["role"]; phone?: string }) => request<{ success: boolean; user: User }>("POST", "/auth/register", { body }),
  },
  store: {
    settings: () => request<PublicPharmacyInfo>("GET", "/store/settings"),
    medicines: (query?: Query) => request<Paginated<StoreProduct>>("GET", "/store/medicines", { query }),
    medicine: (id: string) => request<StoreProduct>("GET", `/store/medicines/${id}`),
  },
  orders: {
    create: (body: {
      customerName: string;
      customerPhone: string;
      customerEmail?: string;
      items: { medicineId: string; requestedQuantity: number }[];
      paymentMethod: PaymentMethod;
      transactionId?: string;
      prescriptionNote?: string;
      pickupNote?: string;
      ddiWarningAcknowledged?: boolean;
    }) => request<{ success: boolean; order: OnlineOrder }>("POST", "/orders", { body }),
    my: () => request<OnlineOrder[]>("GET", "/orders/my"),
    track: (q: string) => request<OnlineOrder[]>("GET", "/orders/track", { query: { q } }),
    list: (query?: Query) => request<OnlineOrder[]>("GET", "/orders", { query }),
    get: (id: string) => request<{ order: OnlineOrder; pharmacy: Settings }>("GET", `/orders/${id}`),
    setStatus: (id: string, orderStatus: OrderStatus) => request<{ success: boolean; order: OnlineOrder }>("PATCH", `/orders/${id}/status`, { body: { orderStatus } }),
  },
  dashboard: { summary: () => request<DashboardSummary>("GET", "/dashboard/summary") },
  medicines: {
    list: (query?: Query) => request<Paginated<MedicineWithStock>>("GET", "/medicines", { query }),
    get: (id: string) => request<MedicineWithStock & { batches: Batch[] }>("GET", `/medicines/${id}`),
    create: (body: Partial<Medicine>) => request<MedicineWithStock>("POST", "/medicines", { body }),
    update: (id: string, body: Partial<Medicine>) => request<MedicineWithStock>("PUT", `/medicines/${id}`, { body }),
    remove: (id: string) => request<{ success: boolean }>("DELETE", `/medicines/${id}`),
    batches: (id: string) => request<Batch[]>("GET", `/medicines/${id}/batches`),
    addBatch: (id: string, body: Record<string, unknown>) => request<Batch>("POST", `/medicines/${id}/batches`, { body }),
  },
  batches: {
    list: (query?: Query) => request<Batch[]>("GET", "/batches", { query }),
    stockIn: (body: Record<string, unknown>) => request<Batch>("POST", "/batches/stock-in", { body }),
    nearExpiry: (days = 90) => request<Batch[]>("GET", "/batches/near-expiry", { query: { days } }),
    setStatus: (id: string, status: Batch["status"]) => request<Batch>("PATCH", `/batches/${id}/status`, { body: { status } }),
  },
  inventory: { expiryAlerts: (tier?: string) => request<Alert[]>("GET", "/inventory/expiry-alerts", { query: { tier } }) },
  alerts: {
    list: (query?: Query) => request<Alert[]>("GET", "/alerts", { query }),
    resolve: (id: string) => request<{ success: boolean }>("PATCH", `/alerts/${id}/resolve`),
  },
  pos: { allocate: (items: CartLine[]) => request<{ allocations: AllocationResult[] }>("POST", "/pos/allocate-batches", { body: { items } }) },
  sales: {
    checkout: (body: { customerName?: string; customerPhone?: string; items: CartLine[]; discount: number; paymentMethod: Sale["paymentMethod"]; prescriptionScanned: boolean; ddiWarningAcknowledged: boolean }) => request<{ success: boolean; sale: Sale }>("POST", "/sales/checkout", { body }),
    list: (query?: Query) => request<Paginated<Sale>>("GET", "/sales", { query }),
    invoice: (id: string) => request<{ sale: Sale; pharmacy: Settings }>("GET", `/sales/invoices/${id}`),
  },
  clinical: {
    checkDdi: (medicineIds: string[]) => request<{ hasInteractions: boolean; alerts: DdiAlert[] }>("POST", "/clinical/check-ddi", { body: { medicineIds } }),
    interactions: () => request<Interaction[]>("GET", "/clinical/interactions"),
    substitutes: (medicineId: string) => request<{ source: MedicineWithStock | null; genericName: string; strength: string; substitutes: (MedicineWithStock & { priceDiff: number })[] }>("GET", "/clinical/substitutes", { query: { medicineId } }),
  },
  ocr: {
    scan: (file: File) => { const form = new FormData(); form.append("prescription_image", file); return request<{ success: boolean; detectedMedicines: OcrMatch[] }>("POST", "/ocr/scan-prescription", { form }); },
  },
  suppliers: {
    list: () => request<Supplier[]>("GET", "/suppliers"),
    create: (body: Partial<Supplier>) => request<Supplier>("POST", "/suppliers", { body }),
    update: (id: string, body: Partial<Supplier>) => request<Supplier>("PUT", `/suppliers/${id}`, { body }),
  },
  analytics: {
    abcXyz: (segment?: string) => request<{ matrix: Record<string, number>; items: AbcXyzRow[] }>("GET", "/analytics/abc-xyz", { query: { segment } }),
    forecast: (medicineId: string) => request<Forecast>("GET", `/analytics/forecast/${medicineId}`),
  },
  forecasts: {
    reorderSuggestions: () => request<Omit<Forecast, "history" | "daily">[]>("GET", "/forecasts/reorder-suggestions"),
    metrics: () => request<{ baseline: Record<string, string | number>; candidate: Record<string, string | number>; evaluatedOn: string }>("GET", "/forecasts/evaluation-metrics"),
  },
  purchaseOrders: {
    list: () => request<PurchaseOrder[]>("GET", "/purchase-orders"),
    create: (items: { medicineId: string; quantity: number }[]) => request<{ success: boolean; purchaseOrders: PurchaseOrder[] }>("POST", "/purchase-orders", { body: { items } }),
    setStatus: (id: string, status: PurchaseOrder["status"]) => request<PurchaseOrder>("PATCH", `/purchase-orders/${id}`, { body: { status } }),
  },
  reports: { expiry: (days = 90) => request<Alert[]>("GET", "/reports/expiry", { query: { days } }) },
  settings: {
    get: () => request<Settings>("GET", "/settings"),
    update: (body: Partial<Settings>) => request<Settings>("PUT", "/settings", { body }),
  },
};
