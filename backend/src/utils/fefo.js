import { BUSINESS_RULES } from "../config/app.config.js";
import { daysUntil } from "./dates.js";

export function expiryTier(days) {
  const { d30, d60, d90 } = BUSINESS_RULES.expiryTiers;
  if (days < 0) return "EXPIRED";
  if (days <= d30) return "D30";
  if (days <= d60) return "D60";
  if (days <= d90) return "D90";
  return "HEALTHY";
}

export function sellableBatches(batches, medicineId, now = new Date()) {
  return batches
    .filter(
      (b) =>
        b.medicineId === medicineId &&
        b.status === "ACTIVE" &&
        b.currentQuantity > 0 &&
        daysUntil(b.expiryDate, now) >= 0,
    )
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
}

function takeFrom(list, medicineId, qty, now) {
  let rem = qty;
  const allocated = [];
  for (const b of list) {
    if (rem <= 0) break;
    const take = Math.min(rem, b.currentQuantity);
    allocated.push({
      batchId: b.id,
      batchNumber: b.batchNumber,
      expiryDate: b.expiryDate,
      daysToExpiry: daysUntil(b.expiryDate, now),
      quantity: take,
    });
    rem -= take;
  }
  return { medicineId, requestedQuantity: qty, allocated, shortfall: Math.max(0, rem) };
}

export function allocateFefo(batches, medicineId, qty, now = new Date()) {
  return takeFrom(sellableBatches(batches, medicineId, now), medicineId, qty, now);
}

export function allocateFromBatch(batches, medicineId, qty, preferredBatchId, now = new Date()) {
  const list = sellableBatches(batches, medicineId, now);
  const picked = list.find((b) => b.id === preferredBatchId);
  const ordered = picked ? [picked, ...list.filter((b) => b.id !== preferredBatchId)] : list;
  return takeFrom(ordered, medicineId, qty, now);
}
