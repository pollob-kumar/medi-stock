import crypto from "node:crypto";
import { Batch, Medicine, ResolvedAlert, Settings, Supplier } from "../models/index.js";
import { daysUntil } from "./dates.js";
import { expiryTier } from "./fefo.js";

export function makeId(prefix) {
  return `${prefix}${crypto.randomUUID().slice(0, 8)}`;
}

export async function refreshExpiredBatches() {
  const active = await Batch.find({ status: "ACTIVE" }).lean();
  const expiredIds = active.filter((b) => daysUntil(b.expiryDate) < 0).map((b) => b.id);
  if (expiredIds.length) {
    await Batch.updateMany({ id: { $in: expiredIds } }, { $set: { status: "EXPIRED" } });
  }
}

export function computeStockForMedicine(m, batches) {
  const active = batches
    .filter((b) => b.medicineId === m.id && b.status === "ACTIVE" && b.currentQuantity > 0 && daysUntil(b.expiryDate) >= 0)
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
  return {
    ...m,
    totalStock: active.reduce((s, b) => s + b.currentQuantity, 0),
    batchCount: active.length,
    nearestExpiry: active[0]?.expiryDate ?? null,
  };
}

export function toStoreProduct(m, batches) {
  const ws = computeStockForMedicine(m, batches);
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
    packSize: m.packSize || `Per ${m.category}`,
    requiresPrescription: !!m.requiresPrescription,
    totalStock: ws.totalStock,
    nearestExpiry: ws.nearestExpiry,
  };
}

export async function getSettingsDoc() {
  let s = await Settings.findOne({ key: "default" }).lean();
  if (!s) {
    s = {
      pharmacyName: "Shifa Community Pharmacy",
      branch: "Dhanmondi 27",
      address: "House 41, Road 16 (old 27), Dhanmondi, Dhaka 1209",
      phone: "01911-224466",
      vatRate: 0,
      lowStockMultiplier: 1,
      dlNumber: "DL-DHK-04812",
    };
  } else {
    delete s._id;
    delete s.key;
  }
  return s;
}

export async function buildAlerts() {
  await refreshExpiredBatches();
  const [batches, medicines, suppliers, resolvedDocs, settings] = await Promise.all([
    Batch.find().lean(),
    Medicine.find({ isActive: true }).lean(),
    Supplier.find().lean(),
    ResolvedAlert.find().lean(),
    getSettingsDoc(),
  ]);

  const resolvedSet = new Set(resolvedDocs.map((r) => r.alertId));
  const medMap = Object.fromEntries(medicines.map((m) => [m.id, m]));
  const supMap = Object.fromEntries(suppliers.map((s) => [s.id, s]));
  const out = [];

  for (const b of batches) {
    if (b.currentQuantity <= 0 || b.status === "RETURNED" || b.status === "EXHAUSTED") continue;
    const days = daysUntil(b.expiryDate);
    const tier = expiryTier(days);
    if (tier === "HEALTHY") continue;
    const m = medMap[b.medicineId];
    if (!m) continue;
    const sup = supMap[b.supplierId];
    const alertType =
      tier === "EXPIRED"
        ? "EXPIRED"
        : tier === "D30"
          ? "EXPIRY_30_DAYS"
          : tier === "D60"
            ? "EXPIRY_60_DAYS"
            : "EXPIRY_90_DAYS";
    const id = `al-${b.id}`;
    out.push({
      id,
      batchId: b.id,
      medicineId: m.id,
      brandName: m.brandName,
      batchNumber: b.batchNumber,
      supplierId: b.supplierId,
      supplierName: sup?.name ?? "—",
      alertType,
      daysRemaining: days,
      quantity: b.currentQuantity,
      valueAtRisk: +(b.currentQuantity * b.purchaseUnitPrice).toFixed(2),
      isResolved: resolvedSet.has(id),
      createdAt: new Date().toISOString(),
    });
  }

  for (const m of medicines) {
    const stock = computeStockForMedicine(m, batches).totalStock;
    if (stock <= m.reorderLevel * (settings.lowStockMultiplier ?? 1)) {
      const id = `al-low-${m.id}`;
      out.push({
        id,
        batchId: "",
        medicineId: m.id,
        brandName: m.brandName,
        batchNumber: "—",
        supplierId: "",
        supplierName: "—",
        alertType: "LOW_STOCK",
        daysRemaining: 0,
        quantity: stock,
        valueAtRisk: 0,
        isResolved: resolvedSet.has(id),
        createdAt: new Date().toISOString(),
      });
    }
  }

  return out.sort((a, b) => a.daysRemaining - b.daysRemaining);
}
