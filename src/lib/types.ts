export type Role = "ADMIN" | "PHARMACIST" | "CUSTOMER";
export type Category = "Tablet" | "Syrup" | "Injection" | "Capsule" | "Suspension" | "Ointment" | "Saline";
export type BatchStatus = "ACTIVE" | "EXHAUSTED" | "EXPIRED" | "RETURNED";
export type PaymentMethod = "CASH" | "BKASH" | "NAGAD" | "CARD";
export type Severity = "LOW" | "MODERATE" | "SEVERE";
export type ExpiryTier = "EXPIRED" | "D30" | "D60" | "D90" | "HEALTHY";
export type OrderStatus = "PENDING" | "PACKING" | "READY_FOR_PICKUP" | "PICKED_UP" | "CANCELLED";
export type PaymentStatus = "PAID" | "PAY_AT_PICKUP" | "REFUNDED";

export interface User { id: string; name: string; email: string; role: Role; phone: string }
export interface Supplier { id: string; name: string; contactPerson: string; phone: string; email?: string | undefined; address: string; leadTimeDays: number }
export interface Medicine {
  id: string; brandName: string; genericName: string; category: Category; strength: string;
  manufacturer: string; reorderLevel: number; unitPrice: number; purchasePrice: number;
  barcode: string; shelfLocation: string; isActive: boolean;
  packSize?: string | undefined; discountPercent?: number | undefined; requiresPrescription?: boolean | undefined;
}
export interface Batch {
  id: string; medicineId: string; batchNumber: string; mfgDate: string; expiryDate: string;
  purchaseDate: string; supplierId: string; initialQuantity: number; currentQuantity: number;
  purchaseUnitPrice: number; sellingPrice: number; shelfLocation: string; status: BatchStatus;
}
export interface MedicineWithStock extends Medicine { totalStock: number; batchCount: number; nearestExpiry: string | null }
export interface StoreProduct {
  id: string; brandName: string; genericName: string; category: Category; strength: string;
  manufacturer: string; unitPrice: number; mrpPrice: number; discountPercent: number;
  packSize: string; requiresPrescription: boolean; totalStock: number; nearestExpiry: string | null;
}
export interface Allocation { batchId: string; batchNumber: string; expiryDate: string; daysToExpiry: number; quantity: number }
export interface AllocationResult { medicineId: string; requestedQuantity: number; allocated: Allocation[]; shortfall: number }
export interface SaleItem { medicineId: string; brandName: string; batchId: string; batchNumber: string; expiryDate: string; quantity: number; unitPrice: number; subtotal: number }
export interface Sale {
  id: string; invoiceNumber: string; pharmacistId: string; pharmacistName: string; customerName?: string | undefined; customerPhone?: string | undefined;
  items: SaleItem[]; totalAmount: number; vat: number; discount: number; netPayable: number;
  paymentMethod: PaymentMethod; prescriptionScanned: boolean; ddiWarningAcknowledged: boolean; createdAt: string;
}
export interface OrderItem {
  medicineId: string; brandName: string; genericName: string; strength: string;
  batchId: string; batchNumber: string; expiryDate: string; shelfLocation: string;
  quantity: number; unitPrice: number; subtotal: number;
}
export interface OnlineOrder {
  id: string; orderNumber: string; pickupCode: string; customerId?: string | undefined;
  customerName: string; customerPhone: string; customerEmail?: string | undefined;
  items: OrderItem[]; totalAmount: number; vat: number; discount: number; netPayable: number;
  paymentMethod: PaymentMethod; paymentStatus: PaymentStatus; transactionId?: string | undefined;
  orderStatus: OrderStatus; prescriptionNote?: string | undefined; pickupNote?: string | undefined;
  saleId?: string | undefined; packedBy?: string | undefined;
  createdAt: string; updatedAt: string; readyAt?: string | undefined; pickedUpAt?: string | undefined;
}
export interface Interaction { id: string; drugA: string; drugB: string; severity: Severity; mechanism: string; clinicalRisk: string; recommendation: string }
export interface Alert {
  id: string; batchId: string; medicineId: string; brandName: string; batchNumber: string; supplierId: string; supplierName: string;
  alertType: "EXPIRY_90_DAYS" | "EXPIRY_60_DAYS" | "EXPIRY_30_DAYS" | "LOW_STOCK" | "EXPIRED";
  daysRemaining: number; quantity: number; valueAtRisk: number; isResolved: boolean; createdAt: string;
}
export interface Settings { pharmacyName: string; branch: string; address: string; phone: string; vatRate: number; lowStockMultiplier: number; dlNumber: string }
export interface PurchaseOrder { id: string; poNumber: string; supplierId: string; supplierName: string; status: "DRAFT" | "SENT"; items: { medicineId: string; brandName: string; quantity: number; unitCost: number }[]; total: number; createdAt: string }
export interface Paginated<T> { data: T[]; total: number; page: number; limit: number }
