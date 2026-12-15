import type { Batch, Medicine, OnlineOrder, PurchaseOrder, Sale, Settings, Supplier, User } from "../types";
import * as seed from "./seed";

export type StoredUser = User & { password: string };

export interface Db {
  users: StoredUser[];
  medicines: Medicine[]; batches: Batch[]; suppliers: Supplier[]; sales: Sale[];
  orders: OnlineOrder[];
  settings: Settings; resolvedAlerts: string[]; purchaseOrders: PurchaseOrder[]; seq: number;
}
const KEY = "medistock.mockdb.v2";

function fresh(): Db {
  return {
    users: structuredClone(seed.users),
    medicines: structuredClone(seed.medicines),
    batches: structuredClone(seed.batches),
    suppliers: structuredClone(seed.suppliers),
    sales: seed.seedSales(),
    orders: seed.seedOrders(),
    settings: { ...seed.defaultSettings },
    resolvedAlerts: [],
    purchaseOrders: [],
    seq: 1000,
  };
}

let db: Db | null = null;
export function getDb(): Db {
  if (db) return db;
  if (typeof window !== "undefined") {
    try { const raw = localStorage.getItem(KEY); if (raw) { db = JSON.parse(raw) as Db; return db; } } catch { /* ignore */ }
  }
  db = fresh();
  return db;
}
export function saveDb() { if (typeof window !== "undefined" && db) localStorage.setItem(KEY, JSON.stringify(db)); }
export function resetDb() { db = fresh(); saveDb(); }
export function nextId(prefix: string) { const d = getDb(); d.seq += 1; return `${prefix}${d.seq}`; }
