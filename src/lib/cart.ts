import { useSyncExternalStore } from "react";
import type { Category, StoreProduct } from "./types";

export interface CartItem {
  medicineId: string;
  brandName: string;
  genericName: string;
  strength: string;
  category: Category;
  manufacturer: string;
  packSize: string;
  unitPrice: number;
  mrpPrice: number;
  requiresPrescription: boolean;
  totalStock: number;
  quantity: number;
}

const KEY = "medistock.cart.v1";
const EMPTY: CartItem[] = [];
let listeners: (() => void)[] = [];
let cached: CartItem[] | undefined;

function read(): CartItem[] {
  if (typeof window === "undefined") return EMPTY;
  if (cached !== undefined) return cached;
  try {
    const raw = localStorage.getItem(KEY);
    cached = raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    cached = [];
  }
  return cached;
}

function write(next: CartItem[]) {
  cached = next;
  if (typeof window !== "undefined") {
    localStorage.setItem(KEY, JSON.stringify(next));
  }
  listeners.forEach((l) => l());
}

export function addToCart(product: StoreProduct, qty = 1) {
  if (product.totalStock <= 0) return;
  const items = read();
  const existing = items.find((i) => i.medicineId === product.id);
  if (existing) {
    const nextQty = Math.min(product.totalStock, existing.quantity + qty);
    write(items.map((i) => (i.medicineId === product.id ? { ...i, totalStock: product.totalStock, unitPrice: product.unitPrice, mrpPrice: product.mrpPrice, quantity: nextQty } : i)));
  } else {
    const initialQty = Math.min(product.totalStock, qty);
    write([
      ...items,
      {
        medicineId: product.id,
        brandName: product.brandName,
        genericName: product.genericName,
        strength: product.strength,
        category: product.category,
        manufacturer: product.manufacturer,
        packSize: product.packSize,
        unitPrice: product.unitPrice,
        mrpPrice: product.mrpPrice,
        requiresPrescription: product.requiresPrescription,
        totalStock: product.totalStock,
        quantity: initialQty,
      },
    ]);
  }
}

export function setCartQuantity(medicineId: string, quantity: number) {
  const items = read();
  if (quantity <= 0) {
    write(items.filter((i) => i.medicineId !== medicineId));
    return;
  }
  write(items.map((i) => (i.medicineId === medicineId ? { ...i, quantity: Math.min(i.totalStock || quantity, quantity) } : i)));
}

export function removeFromCart(medicineId: string) {
  write(read().filter((i) => i.medicineId !== medicineId));
}

export function clearCart() {
  write([]);
}

export function useCart() {
  return useSyncExternalStore(
    (l) => {
      listeners.push(l);
      return () => {
        listeners = listeners.filter((x) => x !== l);
      };
    },
    read,
    () => EMPTY,
  );
}
