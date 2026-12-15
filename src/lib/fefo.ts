import type { Batch, AllocationResult, ExpiryTier } from "./types";
import { daysUntil, startOfToday } from "./dates";

/** Expiry tier per spec: red <=30d, orange 31-60, amber 61-90, green >90. */
export function expiryTier(days: number): ExpiryTier {
  if (days < 0) return "EXPIRED";
  if (days <= 30) return "D30";
  if (days <= 60) return "D60";
  if (days <= 90) return "D90";
  return "HEALTHY";
}

/** Sellable batches for a medicine, earliest expiry first (First-Expired, First-Out). */
export function sellableBatches(batches: Batch[], medicineId: string, now = startOfToday()) {
  return batches
    .filter((b) => b.medicineId === medicineId && b.status === "ACTIVE" && b.currentQuantity > 0 && daysUntil(b.expiryDate, now) >= 0)
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
}

/** FEFO allocation with multi-batch split. Expired batches are never allocated. */
export function allocateFefo(batches: Batch[], medicineId: string, requestedQuantity: number, now = startOfToday()): AllocationResult {
  let remaining = requestedQuantity;
  const allocated: AllocationResult["allocated"] = [];
  for (const b of sellableBatches(batches, medicineId, now)) {
    if (remaining <= 0) break;
    const take = Math.min(b.currentQuantity, remaining);
    allocated.push({ batchId: b.id, batchNumber: b.batchNumber, expiryDate: b.expiryDate, daysToExpiry: daysUntil(b.expiryDate, now), quantity: take });
    remaining -= take;
  }
  return { medicineId, requestedQuantity, allocated, shortfall: Math.max(0, remaining) };
}

/** Manual batch pick: take from the chosen batch first, then fall back to FEFO for the rest. */
export function allocateFromBatch(batches: Batch[], medicineId: string, qty: number, batchId: string, now = startOfToday()): AllocationResult {
  const chosen = sellableBatches(batches, medicineId, now).find((b) => b.id === batchId);
  if (!chosen) return allocateFefo(batches, medicineId, qty, now);
  const first = Math.min(chosen.currentQuantity, qty);
  const rest = allocateFefo(batches.filter((b) => b.id !== batchId), medicineId, qty - first, now);
  return {
    medicineId, requestedQuantity: qty, shortfall: rest.shortfall,
    allocated: [{ batchId: chosen.id, batchNumber: chosen.batchNumber, expiryDate: chosen.expiryDate, daysToExpiry: daysUntil(chosen.expiryDate, now), quantity: first }, ...rest.allocated.filter((a) => a.quantity > 0)],
  };
}
