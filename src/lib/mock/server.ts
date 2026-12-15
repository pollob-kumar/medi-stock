import type { Alert, Batch, Medicine, MedicineWithStock, OnlineOrder, OrderItem, OrderStatus, PaymentMethod, PurchaseOrder, Sale, SaleItem, StoreProduct, Supplier } from "../types";
import { getDb, nextId, saveDb, resetDb, type StoredUser } from "./db";
import { interactions, salesHistory } from "./seed";
import { allocateFefo, allocateFromBatch, expiryTier } from "../fefo";
import { classifyAbc, classifyXyz, coefficientOfVariation, reorderPlan } from "../analytics";
import { addDays, daysUntil, isoDate } from "../dates";

type Res = { status: number; body: unknown };
type Ctx = { params: any; query: URLSearchParams; body: any; userId: string | null };
type Handler = (c: Ctx) => Res | Promise<Res>;
const ok = (body: unknown, status = 200): Res => ({ status, body });
const fail = (status: number, message: string): Res => ({ status, body: { success: false, message } });

const routes: { method: string; pattern: RegExp; keys: string[]; auth: boolean; handler: Handler }[] = [];
function on(method: string, path: string, handler: Handler, auth = true) {
  const keys: string[] = [];
  const pattern = new RegExp("^" + path.replace(/:(\w+)/g, (_, k) => { keys.push(k); return "([^/]+)"; }) + "$");
  routes.push({ method, pattern, keys, auth, handler });
}

const tokenFor = (id: string) => `mock.${btoa(id)}.${Date.now().toString(36)}`;
const userFromToken = (t: string | null) => { if (!t?.startsWith("mock.")) return null; try { return atob(t.split(".")[1]!); } catch { return null; } };
const publicUser = (id: string | null) => { const u = getDb().users.find((x) => x.id === id); if (!u) return null; const { password: _p, ...rest } = u; return rest; };

function stockOf(mid: string) { return getDb().batches.filter((b) => b.medicineId === mid && b.status === "ACTIVE" && daysUntil(b.expiryDate) >= 0).reduce((s, b) => s + b.currentQuantity, 0); }
function withStock(m: Medicine): MedicineWithStock {
  const active = getDb().batches.filter((b) => b.medicineId === m.id && b.status === "ACTIVE" && b.currentQuantity > 0 && daysUntil(b.expiryDate) >= 0).sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
  return { ...m, totalStock: active.reduce((s, b) => s + b.currentQuantity, 0), batchCount: active.length, nearestExpiry: active[0]?.expiryDate ?? null };
}
function toStoreProduct(m: Medicine): StoreProduct {
  const ws = withStock(m);
  const disc = m.discountPercent ?? 0;
  const mrp = disc > 0 && disc < 100 ? +(m.unitPrice / (1 - disc / 100)).toFixed(2) : m.unitPrice;
  return {
    id: m.id,
    brandName: m.brandName,
    genericName: m.genericName,
    category: m.category,
    strength: m.strength,
    manufacturer: m.manufacturer,
    unitPrice: m.unitPrice,
    mrpPrice: mrp,
    discountPercent: disc,
    packSize: m.packSize ?? `Per ${m.category}`,
    requiresPrescription: !!m.requiresPrescription,
    totalStock: ws.totalStock,
    nearestExpiry: ws.nearestExpiry,
  };
}
function refreshExpired() { for (const b of getDb().batches) if (b.status === "ACTIVE" && daysUntil(b.expiryDate) < 0) b.status = "EXPIRED"; }
const components = (generic: string) => generic.split("+").map((s) => s.trim().toLowerCase());

function buildAlerts(): Alert[] {
  const db = getDb();
  const out: Alert[] = [];
  for (const b of db.batches) {
    if (b.currentQuantity <= 0 || b.status === "RETURNED" || b.status === "EXHAUSTED") continue;
    const days = daysUntil(b.expiryDate); const tier = expiryTier(days);
    if (tier === "HEALTHY") continue;
    const m = db.medicines.find((x) => x.id === b.medicineId)!; const s = db.suppliers.find((x) => x.id === b.supplierId);
    const alertType = tier === "EXPIRED" ? "EXPIRED" : tier === "D30" ? "EXPIRY_30_DAYS" : tier === "D60" ? "EXPIRY_60_DAYS" : "EXPIRY_90_DAYS";
    const id = `al-${b.id}`;
    out.push({ id, batchId: b.id, medicineId: m.id, brandName: m.brandName, batchNumber: b.batchNumber, supplierId: b.supplierId, supplierName: s?.name ?? "—", alertType, daysRemaining: days, quantity: b.currentQuantity, valueAtRisk: +(b.currentQuantity * b.purchaseUnitPrice).toFixed(2), isResolved: db.resolvedAlerts.includes(id), createdAt: new Date().toISOString() });
  }
  for (const m of db.medicines.filter((x) => x.isActive)) {
    const stock = stockOf(m.id);
    if (stock <= m.reorderLevel * db.settings.lowStockMultiplier) {
      const id = `al-low-${m.id}`;
      out.push({ id, batchId: "", medicineId: m.id, brandName: m.brandName, batchNumber: "—", supplierId: "", supplierName: "—", alertType: "LOW_STOCK", daysRemaining: 0, quantity: stock, valueAtRisk: 0, isResolved: db.resolvedAlerts.includes(id), createdAt: new Date().toISOString() });
    }
  }
  return out.sort((a, b) => a.daysRemaining - b.daysRemaining);
}

function abcXyz() {
  const db = getDb();
  const rows = db.medicines.filter((m) => m.isActive).map((m) => {
    const h = salesHistory(m.id, 180);
    const weekly: number[] = []; for (let i = 0; i < h.length; i += 7) weekly.push(h.slice(i, i + 7).reduce((s, v) => s + v, 0));
    const units = h.reduce((s, v) => s + v, 0) * (365 / 180);
    return { medicineId: m.id, brandName: m.brandName, genericName: m.genericName, annualUnits: Math.round(units), annualRevenue: +(units * m.unitPrice).toFixed(2), cv: +coefficientOfVariation(weekly).toFixed(3) };
  });
  const abc = classifyAbc(rows.map((r) => ({ id: r.medicineId, revenue: r.annualRevenue })));
  return rows.map((r) => { const a = abc[r.medicineId]!; const x = classifyXyz(r.cv); return { ...r, abc: a, xyz: x, segment: a + x, stock: stockOf(r.medicineId) }; });
}

function forecast(mid: string) {
  const db = getDb(); const m = db.medicines.find((x) => x.id === mid); if (!m) return null;
  const h = salesHistory(mid, 180);
  const last28 = h.slice(-28); const prev = h.slice(-56, -28);
  const avg = last28.reduce((s, v) => s + v, 0) / 28;
  const trend = prev.length ? (avg - prev.reduce((s, v) => s + v, 0) / 28) / 28 : 0;
  const month = (d: Date) => d.getMonth();
  const seasonFactor = (d: Date) => (month(d) === 11 || month(d) <= 1 ? 1.15 : 1);
  const daily = Array.from({ length: 30 }, (_, i) => Math.max(0, (avg + trend * i * 0.5) * seasonFactor(addDays(i + 1))));
  const sigma = Math.sqrt(last28.reduce((s, v) => s + (v - avg) ** 2, 0) / 28);
  const sup = db.suppliers.find((s) => s.id === db.batches.find((b) => b.medicineId === mid)?.supplierId);
  const plan = reorderPlan(daily, sigma, sup?.leadTimeDays ?? 5, stockOf(mid));
  const history: { month: string; units: number }[] = [];
  for (let i = 0; i < 6; i++) { const slice = h.slice(i * 30, i * 30 + 30); history.push({ month: addDays(-180 + i * 30).toLocaleString("en", { month: "short" }), units: slice.reduce((s, v) => s + v, 0) }); }
  return {
    medicineId: mid, brandName: m.brandName, model: "Seasonal-trend baseline (RF-ready)",
    history, daily: daily.map((v, i) => ({ date: isoDate(addDays(i + 1)), predicted: +v.toFixed(1), lower: +Math.max(0, v - 1.28 * sigma).toFixed(1), upper: +(v + 1.28 * sigma).toFixed(1) })),
    leadTimeDays: sup?.leadTimeDays ?? 5, supplierId: sup?.id ?? null, onHand: stockOf(mid), ...plan, avgDaily: +plan.avgDaily.toFixed(2),
  };
}

// ---------- Auth ----------
on("POST", "/auth/login", ({ body }) => {
  const email = String(body?.email ?? "").trim().toLowerCase();
  const u = getDb().users.find((x) => x.email.toLowerCase() === email && x.password === body?.password);
  if (!u) return fail(401, "Invalid email or password");
  return ok({ success: true, token: tokenFor(u.id), user: publicUser(u.id) });
}, false);

on("POST", "/auth/signup", ({ body }) => {
  const name = String(body?.name ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  const phone = String(body?.phone ?? "").trim();
  const password = String(body?.password ?? "");
  if (!name || !email || !phone || !password) return fail(422, "Name, email, phone and password are required");
  if (password.length < 6) return fail(422, "Password must be at least 6 characters");
  const db = getDb();
  if (db.users.some((x) => x.email.toLowerCase() === email)) return fail(409, "An account with this email already exists");
  const newUser: StoredUser = { id: nextId("u"), name, email, phone, role: "CUSTOMER", password };
  db.users.push(newUser);
  saveDb();
  return ok({ success: true, token: tokenFor(newUser.id), user: publicUser(newUser.id) }, 201);
}, false);

on("GET", "/auth/me", ({ userId }) => ok({ success: true, user: publicUser(userId) }));
on("POST", "/auth/logout", () => ok({ success: true }));
on("POST", "/auth/register", ({ userId, body }) => {
  if (publicUser(userId)?.role !== "ADMIN") return fail(403, "Admin only");
  const email = String(body?.email ?? "").trim().toLowerCase();
  const name = String(body?.name ?? "").trim();
  const password = String(body?.password ?? "Password123!");
  if (!email || !name) return fail(422, "name and email are required");
  const db = getDb();
  if (db.users.some((x) => x.email.toLowerCase() === email)) return fail(409, "Email already registered");
  const u: StoredUser = { id: nextId("u"), name, email, role: body.role ?? "PHARMACIST", phone: body.phone ?? "", password };
  db.users.push(u);
  saveDb();
  return ok({ success: true, user: publicUser(u.id) }, 201);
});

// ---------- Public Storefront ----------
on("GET", "/store/settings", () => {
  const s = getDb().settings;
  return ok({ pharmacyName: s.pharmacyName, branch: s.branch, address: s.address, phone: s.phone, vatRate: s.vatRate });
}, false);

on("GET", "/store/medicines", ({ query }) => {
  refreshExpired();
  const q = (query.get("q") ?? "").toLowerCase().trim();
  const cat = query.get("category");
  const mf = query.get("manufacturer");
  const minPrice = query.get("minPrice") ? Number(query.get("minPrice")) : null;
  const maxPrice = query.get("maxPrice") ? Number(query.get("maxPrice")) : null;
  const inStock = query.get("inStock") === "true";
  const discounted = query.get("discounted") === "true";
  const rx = query.get("rx");
  const sort = query.get("sort") ?? "featured";
  const page = Number(query.get("page") ?? 1);
  const limit = Number(query.get("limit") ?? 100);

  let rows = getDb().medicines.filter((m) => m.isActive).map(toStoreProduct);
  if (q) rows = rows.filter((m) => m.brandName.toLowerCase().includes(q) || m.genericName.toLowerCase().includes(q) || m.manufacturer.toLowerCase().includes(q));
  if (cat) rows = rows.filter((m) => m.category === cat);
  if (mf) rows = rows.filter((m) => m.manufacturer === mf);
  if (minPrice !== null && !Number.isNaN(minPrice)) rows = rows.filter((m) => m.unitPrice >= minPrice);
  if (maxPrice !== null && !Number.isNaN(maxPrice)) rows = rows.filter((m) => m.unitPrice <= maxPrice);
  if (inStock) rows = rows.filter((m) => m.totalStock > 0);
  if (discounted) rows = rows.filter((m) => m.discountPercent > 0);
  if (rx === "true") rows = rows.filter((m) => m.requiresPrescription);
  if (rx === "false") rows = rows.filter((m) => !m.requiresPrescription);

  if (sort === "price_asc") rows.sort((a, b) => a.unitPrice - b.unitPrice);
  else if (sort === "price_desc") rows.sort((a, b) => b.unitPrice - a.unitPrice);
  else if (sort === "name_asc") rows.sort((a, b) => a.brandName.localeCompare(b.brandName));

  return ok({ data: rows.slice((page - 1) * limit, page * limit), total: rows.length, page, limit });
}, false);

on("GET", "/store/medicines/:id", ({ params }) => {
  refreshExpired();
  const m = getDb().medicines.find((x) => x.id === params.id && x.isActive);
  return m ? ok(toStoreProduct(m)) : fail(404, "Product not found");
}, false);

// ---------- Online Orders & Express Pickup ----------
on("POST", "/orders", ({ body, userId }) => {
  const db = getDb();
  refreshExpired();
  const reqItems: { medicineId: string; requestedQuantity: number }[] = body?.items ?? [];
  if (!reqItems.length) return fail(422, "Cart is empty");
  const customerName = String(body?.customerName ?? "").trim();
  const customerPhone = String(body?.customerPhone ?? "").trim();
  if (!customerName || !customerPhone) return fail(422, "Customer name and phone number are required for pickup");

  const items: OrderItem[] = [];
  for (const it of reqItems) {
    const qty = Math.floor(Number(it.requestedQuantity));
    if (qty <= 0) return fail(422, "Invalid item quantity");
    const m = db.medicines.find((x) => x.id === it.medicineId && x.isActive);
    if (!m) return fail(404, `Medicine ${it.medicineId} not found`);
    const alloc = allocateFefo(db.batches, m.id, qty);
    if (alloc.shortfall > 0) return fail(409, `Insufficient stock for ${m.brandName} (short by ${alloc.shortfall})`);
    for (const a of alloc.allocated) {
      const b = db.batches.find((x) => x.id === a.batchId)!;
      items.push({
        medicineId: m.id,
        brandName: m.brandName,
        genericName: m.genericName,
        strength: m.strength,
        batchId: b.id,
        batchNumber: b.batchNumber,
        expiryDate: b.expiryDate,
        shelfLocation: b.shelfLocation,
        quantity: a.quantity,
        unitPrice: b.sellingPrice,
        subtotal: +(a.quantity * b.sellingPrice).toFixed(2),
      });
    }
  }

  const hits = ddi(reqItems.map((i) => i.medicineId));
  if (hits.length && !body.ddiWarningAcknowledged) {
    return fail(409, "Please review and acknowledge the drug interaction notice before placing your order");
  }

  // Reserve FEFO batches immediately so another buyer/counter cannot take the same units
  for (const it of items) {
    const b = db.batches.find((x) => x.id === it.batchId)!;
    b.currentQuantity -= it.quantity;
    if (b.currentQuantity <= 0) b.status = "EXHAUSTED";
  }

  const total = +items.reduce((s, x) => s + x.subtotal, 0).toFixed(2);
  const vat = +(total * (db.settings.vatRate / 100)).toFixed(2);
  const discount = Number(body.discount ?? 0);
  const paymentMethod = (body.paymentMethod ?? "BKASH") as PaymentMethod;
  const isPaidOnline = paymentMethod !== "CASH";
  const now = new Date();
  const ymd = isoDate(now).replace(/-/g, "");
  const count = db.orders.filter((o) => o.orderNumber.includes(ymd)).length + 1;
  const pickupNum = 400 + db.orders.length + 1;
  const user = publicUser(userId);
  const txPrefix = paymentMethod === "BKASH" ? "BKS" : paymentMethod === "NAGAD" ? "NGD" : "CRD";

  const order: OnlineOrder = {
    id: nextId("ord"),
    orderNumber: `ORD-${ymd}-${String(count).padStart(3, "0")}`,
    pickupCode: `PK-${pickupNum}`,
    customerId: userId ?? undefined,
    customerName,
    customerPhone,
    customerEmail: body.customerEmail || user?.email || undefined,
    items,
    totalAmount: total,
    vat,
    discount,
    netPayable: +Math.max(0, total + vat - discount).toFixed(2),
    paymentMethod,
    paymentStatus: isPaidOnline ? "PAID" : "PAY_AT_PICKUP",
    transactionId: isPaidOnline ? (body.transactionId || `${txPrefix}-${String(Date.now()).slice(-6)}`) : undefined,
    orderStatus: "PENDING",
    prescriptionNote: body.prescriptionNote || undefined,
    pickupNote: body.pickupNote || undefined,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  db.orders.unshift(order);
  saveDb();
  return ok({ success: true, order }, 201);
}, false);

on("GET", "/orders/my", ({ userId }) => {
  const user = publicUser(userId);
  if (!user) return fail(401, "Unauthorized");
  const orders = getDb().orders.filter(
    (o) => o.customerId === user.id || (o.customerEmail && o.customerEmail.toLowerCase() === user.email.toLowerCase()) || (user.phone && o.customerPhone === user.phone)
  );
  return ok(orders);
});

on("GET", "/orders/track", ({ query }) => {
  const q = (query.get("q") ?? "").trim().toLowerCase();
  if (!q) return ok([]);
  const orders = getDb().orders.filter(
    (o) =>
      o.orderNumber.toLowerCase() === q ||
      o.pickupCode.toLowerCase() === q ||
      o.customerPhone.replace(/\D/g, "") === q.replace(/\D/g, "")
  );
  return ok(orders);
}, false);

on("GET", "/orders", ({ userId, query }) => {
  const user = publicUser(userId);
  if (!user || user.role === "CUSTOMER") return fail(403, "Staff access only");
  const status = query.get("status");
  const q = (query.get("q") ?? "").trim().toLowerCase();
  let rows = [...getDb().orders];
  if (status) rows = rows.filter((o) => o.orderStatus === status);
  if (q) {
    rows = rows.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.pickupCode.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.includes(q)
    );
  }
  return ok(rows);
});

on("GET", "/orders/:id", ({ params }) => {
  const o = getDb().orders.find((x) => x.id === params.id || x.orderNumber === params.id || x.pickupCode === params.id);
  return o ? ok({ order: o, pharmacy: getDb().settings }) : fail(404, "Order not found");
}, false);

on("PATCH", "/orders/:id/status", ({ params, body, userId }) => {
  const user = publicUser(userId);
  if (!user || user.role === "CUSTOMER") return fail(403, "Staff access only");
  const db = getDb();
  const o = db.orders.find((x) => x.id === params.id);
  if (!o) return fail(404, "Order not found");
  const nextStatus = body?.orderStatus as OrderStatus;
  if (!["PENDING", "PACKING", "READY_FOR_PICKUP", "PICKED_UP", "CANCELLED"].includes(nextStatus)) {
    return fail(422, "Invalid orderStatus");
  }
  const now = new Date().toISOString();

  if (nextStatus === "CANCELLED" && o.orderStatus !== "CANCELLED" && o.orderStatus !== "PICKED_UP") {
    for (const it of o.items) {
      const b = db.batches.find((x) => x.id === it.batchId);
      if (b) {
        b.currentQuantity += it.quantity;
        if (b.status === "EXHAUSTED" && daysUntil(b.expiryDate) >= 0) b.status = "ACTIVE";
      }
    }
    if (o.paymentStatus === "PAID") o.paymentStatus = "REFUNDED";
  }

  if (nextStatus === "PACKING" || nextStatus === "READY_FOR_PICKUP") {
    o.packedBy = user.name;
  }
  if (nextStatus === "READY_FOR_PICKUP" && !o.readyAt) {
    o.readyAt = now;
  }
  if (nextStatus === "PICKED_UP" && o.orderStatus !== "PICKED_UP") {
    o.pickedUpAt = now;
    o.paymentStatus = "PAID";
    if (!o.saleId) {
      const ymd = isoDate(new Date()).replace(/-/g, "");
      const count = db.sales.filter((s) => s.invoiceNumber.includes(ymd)).length + 1;
      const saleItems: SaleItem[] = o.items.map((it) => ({
        medicineId: it.medicineId,
        brandName: it.brandName,
        batchId: it.batchId,
        batchNumber: it.batchNumber,
        expiryDate: it.expiryDate,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        subtotal: it.subtotal,
      }));
      const sale: Sale = {
        id: nextId("sale"),
        invoiceNumber: `INV-${ymd}-${String(count).padStart(3, "0")}`,
        pharmacistId: user.id,
        pharmacistName: user.name,
        customerName: o.customerName,
        customerPhone: o.customerPhone,
        items: saleItems,
        totalAmount: o.totalAmount,
        vat: o.vat,
        discount: o.discount,
        netPayable: o.netPayable,
        paymentMethod: o.paymentMethod,
        prescriptionScanned: !!o.prescriptionNote,
        ddiWarningAcknowledged: true,
        createdAt: now,
      };
      db.sales.unshift(sale);
      o.saleId = sale.id;
    }
  }

  o.orderStatus = nextStatus;
  o.updatedAt = now;
  saveDb();
  return ok({ success: true, order: o });
});

// ---------- Dashboard ----------
on("GET", "/dashboard/summary", () => {
  refreshExpired();
  const db = getDb(); const meds = db.medicines.filter((m) => m.isActive).map(withStock);
  const active = db.batches.filter((b) => b.status === "ACTIVE");
  const inventoryValue = active.reduce((s, b) => s + b.currentQuantity * b.purchaseUnitPrice, 0);
  const near = active.filter((b) => { const d = daysUntil(b.expiryDate); return d >= 0 && d <= 90; });
  const today = isoDate(new Date());
  const todays = db.sales.filter((s) => s.createdAt.slice(0, 10) === today);
  const radar = { D30: { count: 0, value: 0 }, D60: { count: 0, value: 0 }, D90: { count: 0, value: 0 }, EXPIRED: { count: 0, value: 0 } };
  for (const b of db.batches) { if (b.currentQuantity <= 0 || b.status === "RETURNED") continue; const t = expiryTier(daysUntil(b.expiryDate)); if (t !== "HEALTHY") { radar[t].count++; radar[t].value += b.currentQuantity * b.purchaseUnitPrice; } }
  const trend = Array.from({ length: 7 }, (_, i) => { const d = isoDate(addDays(i - 6)); const ss = db.sales.filter((s) => s.createdAt.slice(0, 10) === d); return { date: d, revenue: +ss.reduce((s, x) => s + x.netPayable, 0).toFixed(2), invoices: ss.length }; });
  const tally: Record<string, number> = {}; for (const s of db.sales) for (const it of s.items) tally[it.brandName] = (tally[it.brandName] ?? 0) + it.quantity;
  const topSelling = Object.entries(tally).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([brandName, units]) => ({ brandName, units }));
  return ok({
    inventoryValue: +inventoryValue.toFixed(2), valueAtRisk: +near.reduce((s, b) => s + b.currentQuantity * b.purchaseUnitPrice, 0).toFixed(2),
    lowStockCount: meds.filter((m) => m.totalStock <= m.reorderLevel * db.settings.lowStockMultiplier).length, totalMedicines: meds.length,
    todaySales: +todays.reduce((s, x) => s + x.netPayable, 0).toFixed(2), todayInvoices: todays.length, expiryRadar: radar, salesTrend: trend, topSelling,
  });
});

// ---------- Medicines ----------
on("GET", "/medicines", ({ query }) => {
  refreshExpired();
  const q = (query.get("q") ?? "").toLowerCase(); const cat = query.get("category"); const mf = query.get("manufacturer"); const stock = query.get("stock");
  const page = Number(query.get("page") ?? 1); const limit = Number(query.get("limit") ?? 100);
  let rows = getDb().medicines.filter((m) => m.isActive).map(withStock);
  if (q) rows = rows.filter((m) => m.brandName.toLowerCase().includes(q) || m.genericName.toLowerCase().includes(q) || m.barcode.includes(q));
  if (cat) rows = rows.filter((m) => m.category === cat);
  if (mf) rows = rows.filter((m) => m.manufacturer === mf);
  if (stock === "out") rows = rows.filter((m) => m.totalStock === 0);
  if (stock === "low") rows = rows.filter((m) => m.totalStock > 0 && m.totalStock <= m.reorderLevel);
  return ok({ data: rows.slice((page - 1) * limit, page * limit), total: rows.length, page, limit });
});
on("GET", "/medicines/:id", ({ params }) => { const m = getDb().medicines.find((x) => x.id === params.id); return m ? ok({ ...withStock(m), batches: getDb().batches.filter((b) => b.medicineId === m.id) }) : fail(404, "Medicine not found"); });
on("POST", "/medicines", ({ body }) => {
  if (!body?.brandName || !body?.genericName) return fail(422, "brandName and genericName are required");
  const m: Medicine = { id: nextId("m"), brandName: body.brandName, genericName: body.genericName, category: body.category ?? "Tablet", strength: body.strength ?? "", manufacturer: body.manufacturer ?? "", reorderLevel: Number(body.reorderLevel ?? 50), unitPrice: Number(body.unitPrice ?? 0), purchasePrice: Number(body.purchasePrice ?? 0), barcode: body.barcode ?? String(Date.now()).slice(-13), shelfLocation: body.shelfLocation ?? "", isActive: true, packSize: body.packSize, discountPercent: Number(body.discountPercent ?? 0), requiresPrescription: !!body.requiresPrescription };
  getDb().medicines.push(m); saveDb(); return ok(withStock(m), 201);
});
on("PUT", "/medicines/:id", ({ params, body }) => { const m = getDb().medicines.find((x) => x.id === params.id); if (!m) return fail(404, "Medicine not found"); Object.assign(m, body, { id: m.id }); saveDb(); return ok(withStock(m)); });
on("DELETE", "/medicines/:id", ({ params }) => { const m = getDb().medicines.find((x) => x.id === params.id); if (!m) return fail(404, "Medicine not found"); m.isActive = false; saveDb(); return ok({ success: true }); });
on("GET", "/medicines/:id/batches", ({ params }) => ok(getDb().batches.filter((b) => b.medicineId === params.id).sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))));

// ---------- Batches ----------
function stockIn(body: any): Res {
  const db = getDb(); const m = db.medicines.find((x) => x.id === body?.medicineId);
  if (!m) return fail(404, "Medicine not found");
  if (!body.batchNumber || !body.expiryDate || !(Number(body.quantity) > 0)) return fail(422, "batchNumber, expiryDate and quantity > 0 are required");
  if (daysUntil(body.expiryDate) < 0) return fail(422, "Cannot receive an already expired batch");
  const b: Batch = { id: nextId("b"), medicineId: m.id, batchNumber: body.batchNumber, mfgDate: body.mfgDate ?? isoDate(new Date()), expiryDate: body.expiryDate.slice(0, 10), purchaseDate: isoDate(new Date()), supplierId: body.supplierId ?? "", initialQuantity: Number(body.quantity), currentQuantity: Number(body.quantity), purchaseUnitPrice: Number(body.purchaseUnitPrice ?? m.purchasePrice), sellingPrice: Number(body.sellingPrice ?? m.unitPrice), shelfLocation: body.shelfLocation ?? m.shelfLocation, status: "ACTIVE" };
  db.batches.push(b); saveDb(); return ok(b, 201);
}
on("POST", "/medicines/:id/batches", ({ params, body }) => stockIn({ ...body, medicineId: params.id }));
on("POST", "/batches/stock-in", ({ body }) => stockIn(body));
on("GET", "/batches", ({ query }) => {
  refreshExpired();
  const tier = query.get("expiry"); const status = query.get("status"); const mid = query.get("medicineId");
  let rows = [...getDb().batches];
  if (mid) rows = rows.filter((b) => b.medicineId === mid);
  if (status) rows = rows.filter((b) => b.status === status);
  if (tier) rows = rows.filter((b) => expiryTier(daysUntil(b.expiryDate)) === tier);
  return ok(rows.sort((a, b) => a.expiryDate.localeCompare(b.expiryDate)));
});
on("GET", "/batches/near-expiry", ({ query }) => { const within = Number(query.get("days") ?? 90); return ok(getDb().batches.filter((b) => { const d = daysUntil(b.expiryDate); return b.currentQuantity > 0 && b.status === "ACTIVE" && d >= 0 && d <= within; }).sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))); });
on("PATCH", "/batches/:id/status", ({ params, body }) => { const b = getDb().batches.find((x) => x.id === params.id); if (!b) return fail(404, "Batch not found"); if (!["ACTIVE", "EXHAUSTED", "EXPIRED", "RETURNED"].includes(body?.status)) return fail(422, "Invalid status"); b.status = body.status; saveDb(); return ok(b); });
on("GET", "/inventory/expiry-alerts", ({ query }) => { const tier = query.get("tier"); return ok(buildAlerts().filter((a) => a.alertType !== "LOW_STOCK" && (!tier || a.alertType === tier))); });

// ---------- Alerts ----------
on("GET", "/alerts", ({ query }) => { const type = query.get("type"); const res = query.get("resolved"); let rows = buildAlerts(); if (type) rows = rows.filter((a) => a.alertType === type); if (res !== null) rows = rows.filter((a) => a.isResolved === (res === "true")); return ok(rows); });
on("PATCH", "/alerts/:id/resolve", ({ params }) => { const db = getDb(); if (!db.resolvedAlerts.includes(params.id!)) db.resolvedAlerts.push(params.id!); saveDb(); return ok({ success: true, id: params.id }); });

// ---------- POS ----------
on("POST", "/pos/allocate-batches", ({ body }) => {
  const items: { medicineId: string; requestedQuantity: number; preferredBatchId?: string }[] = body?.items ?? [];
  return ok({ allocations: items.map((i) => i.preferredBatchId ? allocateFromBatch(getDb().batches, i.medicineId, i.requestedQuantity, i.preferredBatchId) : allocateFefo(getDb().batches, i.medicineId, i.requestedQuantity)) });
});
on("POST", "/sales/checkout", ({ body, userId }) => {
  const db = getDb(); refreshExpired();
  const reqItems: { medicineId: string; requestedQuantity: number; preferredBatchId?: string }[] = body?.items ?? [];
  if (!reqItems.length) return fail(422, "Cart is empty");
  const items: SaleItem[] = [];
  for (const it of reqItems) {
    const m = db.medicines.find((x) => x.id === it.medicineId); if (!m) return fail(404, `Medicine ${it.medicineId} not found`);
    const alloc = it.preferredBatchId ? allocateFromBatch(db.batches, m.id, it.requestedQuantity, it.preferredBatchId) : allocateFefo(db.batches, m.id, it.requestedQuantity);
    if (alloc.shortfall > 0) return fail(409, `Insufficient stock for ${m.brandName} (short by ${alloc.shortfall})`);
    for (const a of alloc.allocated) { const b = db.batches.find((x) => x.id === a.batchId)!; items.push({ medicineId: m.id, brandName: m.brandName, batchId: b.id, batchNumber: b.batchNumber, expiryDate: b.expiryDate, quantity: a.quantity, unitPrice: b.sellingPrice, subtotal: +(a.quantity * b.sellingPrice).toFixed(2) }); }
  }
  const hits = ddi(reqItems.map((i) => i.medicineId));
  if (hits.length && !body.ddiWarningAcknowledged) return fail(409, "Drug interaction must be acknowledged by the pharmacist");
  for (const it of items) { const b = db.batches.find((x) => x.id === it.batchId)!; b.currentQuantity -= it.quantity; if (b.currentQuantity <= 0) b.status = "EXHAUSTED"; }
  const total = +items.reduce((s, x) => s + x.subtotal, 0).toFixed(2);
  const vat = +(total * (db.settings.vatRate / 100)).toFixed(2); const discount = Number(body.discount ?? 0);
  const now = new Date(); const ymd = isoDate(now).replace(/-/g, "");
  const count = db.sales.filter((s) => s.invoiceNumber.includes(ymd)).length + 1;
  const user = publicUser(userId);
  const sale: Sale = { id: nextId("sale"), invoiceNumber: `INV-${ymd}-${String(count).padStart(3, "0")}`, pharmacistId: userId ?? "", pharmacistName: user?.name ?? "", customerName: body.customerName || undefined, customerPhone: body.customerPhone || undefined, items, totalAmount: total, vat, discount, netPayable: +(total + vat - discount).toFixed(2), paymentMethod: (body.paymentMethod ?? "CASH") as PaymentMethod, prescriptionScanned: !!body.prescriptionScanned, ddiWarningAcknowledged: !!body.ddiWarningAcknowledged, createdAt: now.toISOString() };
  db.sales.unshift(sale); saveDb(); return ok({ success: true, sale }, 201);
});
on("GET", "/sales", ({ query }) => { const q = (query.get("q") ?? "").toLowerCase(); const pm = query.get("paymentMethod"); const from = query.get("from"); const to = query.get("to"); let rows = getDb().sales; if (q) rows = rows.filter((s) => s.invoiceNumber.toLowerCase().includes(q) || (s.customerName ?? "").toLowerCase().includes(q) || (s.customerPhone ?? "").includes(q)); if (pm) rows = rows.filter((s) => s.paymentMethod === pm); if (from) rows = rows.filter((s) => s.createdAt.slice(0, 10) >= from); if (to) rows = rows.filter((s) => s.createdAt.slice(0, 10) <= to); return ok({ data: rows, total: rows.length, page: 1, limit: rows.length }); });
const getSale: Handler = ({ params }) => { const s = getDb().sales.find((x) => x.id === params.id || x.invoiceNumber === params.id); return s ? ok({ sale: s, pharmacy: getDb().settings }) : fail(404, "Invoice not found"); };
on("GET", "/sales/invoices/:id", getSale);
on("GET", "/sales/:id", getSale);

// ---------- Clinical ----------
function ddi(ids: string[]) {
  const meds = ids.map((id) => getDb().medicines.find((m) => m.id === id)).filter(Boolean) as Medicine[];
  const hits: (typeof interactions[number] & { medicineA: string; medicineB: string })[] = [];
  for (let i = 0; i < meds.length; i++) for (let j = i + 1; j < meds.length; j++) {
    const a = components(meds[i]!.genericName), b = components(meds[j]!.genericName);
    for (const r of interactions) { const x = r.drugA.toLowerCase(), y = r.drugB.toLowerCase(); if ((a.includes(x) && b.includes(y)) || (a.includes(y) && b.includes(x))) hits.push({ ...r, medicineA: meds[i]!.brandName, medicineB: meds[j]!.brandName }); }
  }
  return hits;
}
const ddiHandler: Handler = ({ body }) => { const hits = ddi(body?.medicineIds ?? []); return ok({ hasInteractions: hits.length > 0, alerts: hits }); };
on("POST", "/clinical/check-ddi", ddiHandler, false);
on("POST", "/interactions/check", ddiHandler, false);
on("GET", "/clinical/interactions", () => ok(interactions));
on("GET", "/clinical/substitutes", ({ query }) => {
  const db = getDb(); const src = db.medicines.find((m) => m.id === query.get("medicineId")); const generic = query.get("genericName") ?? src?.genericName; const strength = query.get("strength") ?? src?.strength;
  if (!generic) return fail(422, "medicineId or genericName is required");
  const rows = db.medicines.filter((m) => m.isActive && m.genericName === generic && m.strength === strength && m.id !== src?.id).map(withStock).filter((m) => m.totalStock > 0).sort((a, b) => a.unitPrice - b.unitPrice);
  return ok({ source: src ? withStock(src) : null, genericName: generic, strength, substitutes: rows.map((m) => ({ ...m, priceDiff: src ? +(m.unitPrice - src.unitPrice).toFixed(2) : 0 })) });
}, false);

// ---------- OCR ----------
on("POST", "/ocr/scan-prescription", async () => {
  await new Promise((r) => setTimeout(r, 1400));
  const picks = ["m1", "m7", "m5"]; const db = getDb();
  const texts: Record<string, string> = { m1: "Tab. Napa Extra 1+0+1", m7: "Tab. Zimax 500 0+0+1 x3d", m5: "Cap. Seclo 20 1+0+1 (a/c)" };
  return ok({ success: true, detectedMedicines: picks.map((id, i) => { const m = db.medicines.find((x) => x.id === id)!; const s = stockOf(id); return { extractedText: texts[id], matchedMedicineId: id, brandName: m.brandName, genericName: m.genericName, confidence: [0.94, 0.88, 0.81][i], inStock: s > 0, availableQuantity: s }; }) });
});

// ---------- Suppliers ----------
on("GET", "/suppliers", () => ok(getDb().suppliers));
on("POST", "/suppliers", ({ body }) => { if (!body?.name) return fail(422, "name is required"); const s: Supplier = { id: nextId("s"), name: body.name, contactPerson: body.contactPerson ?? "", phone: body.phone ?? "", email: body.email, address: body.address ?? "", leadTimeDays: Number(body.leadTimeDays ?? 5) }; getDb().suppliers.push(s); saveDb(); return ok(s, 201); });
on("PUT", "/suppliers/:id", ({ params, body }) => { const s = getDb().suppliers.find((x) => x.id === params.id); if (!s) return fail(404, "Supplier not found"); Object.assign(s, body, { id: s.id }); saveDb(); return ok(s); });

// ---------- Analytics & forecasting ----------
on("GET", "/analytics/abc-xyz", ({ query }) => { const seg = query.get("segment"); const rows = abcXyz(); const matrix: Record<string, number> = {}; for (const r of rows) matrix[r.segment] = (matrix[r.segment] ?? 0) + 1; return ok({ matrix, items: seg ? rows.filter((r) => r.segment === seg) : rows }); });
on("GET", "/analytics/forecast/:medicineId", ({ params }) => { const f = forecast(params.medicineId!); return f ? ok(f) : fail(404, "Medicine not found"); });
on("GET", "/forecasts/reorder-suggestions", () => ok(getDb().medicines.filter((m) => m.isActive).map((m) => forecast(m.id)!).filter((f) => f.recommendedQty > 0).sort((a, b) => a.daysOfCover - b.daysOfCover).map(({ history: _h, daily: _d, ...rest }) => rest)));
on("GET", "/forecasts/evaluation-metrics", () => ok({ baseline: { model: "Moving average (28d)", MAE: 4.82, RMSE: 6.91, MAPE: 18.4 }, candidate: { model: "Random Forest", MAE: 3.27, RMSE: 4.88, MAPE: 12.1 }, evaluatedOn: "Last 60 days hold-out" }));

// ---------- Purchase orders ----------
on("GET", "/purchase-orders", () => ok(getDb().purchaseOrders));
on("POST", "/purchase-orders", ({ body }) => {
  const db = getDb(); const items: { medicineId: string; quantity: number }[] = body?.items ?? []; if (!items.length) return fail(422, "items are required");
  const bySupplier: Record<string, PurchaseOrder["items"]> = {};
  for (const it of items) { const m = db.medicines.find((x) => x.id === it.medicineId); if (!m) continue; const sid = body.supplierId ?? db.batches.find((b) => b.medicineId === m.id)?.supplierId ?? "s1"; (bySupplier[sid] ??= []).push({ medicineId: m.id, brandName: m.brandName, quantity: it.quantity, unitCost: m.purchasePrice }); }
  const created = Object.entries(bySupplier).map(([sid, its]) => { const po: PurchaseOrder = { id: nextId("po"), poNumber: `PO-${isoDate(new Date()).replace(/-/g, "")}-${db.seq}`, supplierId: sid, supplierName: db.suppliers.find((s) => s.id === sid)?.name ?? "", status: "DRAFT", items: its, total: +its.reduce((s, x) => s + x.quantity * x.unitCost, 0).toFixed(2), createdAt: new Date().toISOString() }; db.purchaseOrders.unshift(po); return po; });
  saveDb(); return ok({ success: true, purchaseOrders: created }, 201);
});
on("PATCH", "/purchase-orders/:id", ({ params, body }) => { const po = getDb().purchaseOrders.find((x) => x.id === params.id); if (!po) return fail(404, "PO not found"); if (body?.status) po.status = body.status; saveDb(); return ok(po); });

// ---------- Reports & settings ----------
on("GET", "/reports/expiry", ({ query }) => { const within = Number(query.get("days") ?? 90); return ok(buildAlerts().filter((a) => a.alertType !== "LOW_STOCK" && a.daysRemaining <= within)); });
on("GET", "/settings", () => ok(getDb().settings));
on("PUT", "/settings", ({ body }) => { Object.assign(getDb().settings, body); saveDb(); return ok(getDb().settings); });
on("POST", "/dev/reset", () => { resetDb(); return ok({ success: true }); });

export async function mockHandle(method: string, url: string, body: unknown, token: string | null): Promise<Res> {
  await new Promise((r) => setTimeout(r, 120 + Math.random() * 160));
  const u = new URL(url, "http://mock");
  const path = u.pathname.replace(/^\/api\/v1/, "");
  for (const r of routes) {
    if (r.method !== method) continue;
    const m = path.match(r.pattern); if (!m) continue;
    const userId = userFromToken(token);
    if (r.auth && !publicUser(userId)) return fail(401, "Unauthorized");
    const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1]!)]));
    return r.handler({ params, query: u.searchParams, body, userId });
  }
  return fail(404, `No mock route for ${method} ${path}`);
}
