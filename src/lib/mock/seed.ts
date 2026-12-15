import type { Batch, Interaction, Medicine, OnlineOrder, Sale, Settings, Supplier, User } from "../types";
import { addDays, isoDate } from "../dates";

export const users: (User & { password: string })[] = [
  { id: "u1", name: "Mst. Munni Khatun", email: "admin@medistock.com", role: "ADMIN", phone: "01711000001", password: "Password123!" },
  { id: "u2", name: "Md. Rakib Hasan", email: "pharmacist@medistock.com", role: "PHARMACIST", phone: "01811000002", password: "Password123!" },
  { id: "u3", name: "Sadia Rahman", email: "customer@medistock.com", role: "CUSTOMER", phone: "01711223344", password: "Password123!" },
];

export const suppliers: Supplier[] = [
  { id: "s1", name: "Square Pharmaceuticals Ltd.", contactPerson: "Kamrul Islam", phone: "01713000101", email: "depot.dhk@squarepharma.com.bd", address: "Square Centre, Mohakhali, Dhaka", leadTimeDays: 3 },
  { id: "s2", name: "Beximco Pharmaceuticals Ltd.", contactPerson: "Shafiqul Alam", phone: "01713000202", address: "Tejgaon I/A, Dhaka", leadTimeDays: 4 },
  { id: "s3", name: "Incepta Pharmaceuticals Ltd.", contactPerson: "Nusrat Jahan", phone: "01713000303", address: "Savar, Dhaka", leadTimeDays: 5 },
  { id: "s4", name: "Renata Limited", contactPerson: "Tanvir Ahmed", phone: "01713000404", address: "Mirpur-14, Dhaka", leadTimeDays: 4 },
  { id: "s5", name: "ACI Limited", contactPerson: "Farhana Akter", phone: "01713000505", address: "Tejgaon, Dhaka", leadTimeDays: 6 },
  { id: "s6", name: "ACME Laboratories Ltd.", contactPerson: "Jahid Hossain", phone: "01713000606", address: "Dhamrai, Dhaka", leadTimeDays: 5 },
];

type M = Omit<Medicine, "isActive" | "barcode" | "shelfLocation"> & { supplierId: string };
const base: M[] = [
  { id: "m1", brandName: "Napa Extra", genericName: "Paracetamol + Caffeine", strength: "500mg+65mg", category: "Tablet", manufacturer: "Beximco", reorderLevel: 300, unitPrice: 2.5, purchasePrice: 2.0, supplierId: "s2", packSize: "Per Tablet (Strip 10)", discountPercent: 0, requiresPrescription: false },
  { id: "m2", brandName: "Ace Plus", genericName: "Paracetamol + Caffeine", strength: "500mg+65mg", category: "Tablet", manufacturer: "Square", reorderLevel: 200, unitPrice: 2.5, purchasePrice: 2.05, supplierId: "s1", packSize: "Per Tablet (Strip 10)", discountPercent: 8, requiresPrescription: false },
  { id: "m3", brandName: "Fast Plus", genericName: "Paracetamol + Caffeine", strength: "500mg+65mg", category: "Tablet", manufacturer: "ACI", reorderLevel: 150, unitPrice: 2.4, purchasePrice: 1.95, supplierId: "s5", packSize: "Per Tablet (Strip 10)", discountPercent: 10, requiresPrescription: false },
  { id: "m4", brandName: "Napa 500", genericName: "Paracetamol", strength: "500mg", category: "Tablet", manufacturer: "Beximco", reorderLevel: 400, unitPrice: 1.2, purchasePrice: 0.95, supplierId: "s2", packSize: "Per Tablet", discountPercent: 0, requiresPrescription: false },
  { id: "m5", brandName: "Seclo 20", genericName: "Omeprazole", strength: "20mg", category: "Capsule", manufacturer: "Square", reorderLevel: 200, unitPrice: 6, purchasePrice: 4.8, supplierId: "s1", packSize: "Per Capsule", discountPercent: 10, requiresPrescription: false },
  { id: "m6", brandName: "Omenix 20", genericName: "Omeprazole", strength: "20mg", category: "Capsule", manufacturer: "Incepta", reorderLevel: 120, unitPrice: 5.5, purchasePrice: 4.3, supplierId: "s3", packSize: "Per Capsule", discountPercent: 12, requiresPrescription: false },
  { id: "m7", brandName: "Zimax 500", genericName: "Azithromycin", strength: "500mg", category: "Tablet", manufacturer: "Square", reorderLevel: 60, unitPrice: 40, purchasePrice: 32, supplierId: "s1", packSize: "Per Tablet", discountPercent: 0, requiresPrescription: true },
  { id: "m8", brandName: "Azithrocin 500", genericName: "Azithromycin", strength: "500mg", category: "Tablet", manufacturer: "Beximco", reorderLevel: 50, unitPrice: 38, purchasePrice: 30.5, supplierId: "s2", packSize: "Per Tablet", discountPercent: 5, requiresPrescription: true },
  { id: "m9", brandName: "Monas 10", genericName: "Montelukast", strength: "10mg", category: "Tablet", manufacturer: "ACME", reorderLevel: 100, unitPrice: 16, purchasePrice: 12.8, supplierId: "s6", packSize: "Per Tablet", discountPercent: 0, requiresPrescription: true },
  { id: "m10", brandName: "Montene 10", genericName: "Montelukast", strength: "10mg", category: "Tablet", manufacturer: "Incepta", reorderLevel: 80, unitPrice: 15, purchasePrice: 12, supplierId: "s3", packSize: "Per Tablet", discountPercent: 6, requiresPrescription: true },
  { id: "m11", brandName: "Ciprocin 500", genericName: "Ciprofloxacin", strength: "500mg", category: "Tablet", manufacturer: "Square", reorderLevel: 80, unitPrice: 15, purchasePrice: 12, supplierId: "s1", packSize: "Per Tablet", discountPercent: 0, requiresPrescription: true },
  { id: "m12", brandName: "Entacyd Plus", genericName: "Aluminium Hydroxide + Magnesium Hydroxide", strength: "200ml", category: "Suspension", manufacturer: "Square", reorderLevel: 30, unitPrice: 85, purchasePrice: 68, supplierId: "s1", packSize: "Bottle of 200 ml", discountPercent: 12, requiresPrescription: false },
  { id: "m13", brandName: "Ecosprin 75", genericName: "Aspirin", strength: "75mg", category: "Tablet", manufacturer: "ACI", reorderLevel: 200, unitPrice: 0.8, purchasePrice: 0.6, supplierId: "s5", packSize: "Per Tablet", discountPercent: 0, requiresPrescription: true },
  { id: "m14", brandName: "Warin 5", genericName: "Warfarin", strength: "5mg", category: "Tablet", manufacturer: "Renata", reorderLevel: 60, unitPrice: 8, purchasePrice: 6.2, supplierId: "s4", packSize: "Per Tablet", discountPercent: 0, requiresPrescription: true },
  { id: "m15", brandName: "Ramace 2.5", genericName: "Ramipril", strength: "2.5mg", category: "Tablet", manufacturer: "Square", reorderLevel: 100, unitPrice: 8, purchasePrice: 6.3, supplierId: "s1", packSize: "Per Tablet", discountPercent: 0, requiresPrescription: true },
  { id: "m16", brandName: "Kaloride", genericName: "Potassium Chloride", strength: "100ml", category: "Syrup", manufacturer: "Renata", reorderLevel: 20, unitPrice: 70, purchasePrice: 55, supplierId: "s4", packSize: "Bottle of 100 ml", discountPercent: 0, requiresPrescription: true },
  { id: "m17", brandName: "Fexo 120", genericName: "Fexofenadine", strength: "120mg", category: "Tablet", manufacturer: "Square", reorderLevel: 120, unitPrice: 9, purchasePrice: 7, supplierId: "s1", packSize: "Per Tablet", discountPercent: 10, requiresPrescription: false },
  { id: "m18", brandName: "Alatrol 10", genericName: "Cetirizine", strength: "10mg", category: "Tablet", manufacturer: "Square", reorderLevel: 150, unitPrice: 3, purchasePrice: 2.3, supplierId: "s1", packSize: "Per Tablet", discountPercent: 0, requiresPrescription: false },
  { id: "m19", brandName: "Napa Syrup", genericName: "Paracetamol", strength: "120mg/5ml", category: "Syrup", manufacturer: "Beximco", reorderLevel: 40, unitPrice: 45, purchasePrice: 36, supplierId: "s2", packSize: "Bottle of 60 ml", discountPercent: 11, requiresPrescription: false },
  { id: "m20", brandName: "Ceftron 1g", genericName: "Ceftriaxone", strength: "1g", category: "Injection", manufacturer: "Incepta", reorderLevel: 20, unitPrice: 190, purchasePrice: 155, supplierId: "s3", packSize: "Vial of 1 g", discountPercent: 0, requiresPrescription: true },
  { id: "m21", brandName: "Savlon Antiseptic", genericName: "Chlorhexidine + Cetrimide", strength: "500ml", category: "Syrup", manufacturer: "ACI", reorderLevel: 25, unitPrice: 165, purchasePrice: 132, supplierId: "s5", packSize: "Bottle of 500 ml", discountPercent: 15, requiresPrescription: false },
  { id: "m22", brandName: "Burna Cream", genericName: "Silver Sulfadiazine", strength: "1% w/w", category: "Ointment", manufacturer: "Square", reorderLevel: 30, unitPrice: 55, purchasePrice: 42, supplierId: "s1", packSize: "Tube of 25 g", discountPercent: 10, requiresPrescription: false },
  { id: "m23", brandName: "Bactroban Ointment", genericName: "Mupirocin", strength: "2% w/w", category: "Ointment", manufacturer: "ACI", reorderLevel: 20, unitPrice: 135, purchasePrice: 108, supplierId: "s5", packSize: "Tube of 15 g", discountPercent: 8, requiresPrescription: true },
  { id: "m24", brandName: "Normal Saline 0.9%", genericName: "Sodium Chloride", strength: "0.9% IV", category: "Saline", manufacturer: "Beximco", reorderLevel: 25, unitPrice: 95, purchasePrice: 74, supplierId: "s2", packSize: "Bag of 500 ml", discountPercent: 10, requiresPrescription: false },
];

export const medicines: Medicine[] = base.map((m, i) => {
  const { supplierId: _s, ...rest } = m;
  return { ...rest, isActive: true, barcode: "8941" + String(100200 + i * 37).padStart(9, "0"), shelfLocation: `R${(i % 4) + 1}-S${(i % 5) + 1}` };
});
export const supplierOf = Object.fromEntries(base.map((m) => [m.id, m.supplierId]));

// [medicineId, expiryOffsetDays, qty]
const batchPlan: [string, number, number][] = [
  ["m1", 22, 140], ["m1", 145, 600], ["m1", 400, 900],
  ["m2", 55, 80], ["m2", 300, 400],
  ["m3", 190, 250],
  ["m4", -6, 60], ["m4", 74, 500], ["m4", 520, 800],
  ["m5", 12, 45], ["m5", 210, 300],
  ["m6", 360, 180],
  ["m7", 40, 18], ["m7", 280, 30],
  ["m8", 160, 60],
  ["m9", 88, 70], ["m9", 330, 90],
  ["m10", 25, 40],
  ["m11", 63, 120],
  ["m12", 18, 12], ["m12", 240, 24],
  ["m13", 470, 600],
  ["m14", 150, 45],
  ["m15", 35, 60], ["m15", 410, 150],
  ["m16", 81, 14],
  ["m17", 9, 30], ["m17", 260, 200],
  ["m18", 58, 160], ["m18", 380, 300],
  ["m19", -15, 6], ["m19", 120, 50],
  ["m20", 200, 16],
  ["m21", 280, 40],
  ["m22", 220, 45],
  ["m23", 175, 25],
  ["m24", 310, 50],
];

const prefix: Record<string, string> = { Square: "SQ", Beximco: "BX", Incepta: "IN", Renata: "RN", ACI: "AC", ACME: "AM" };
export const batches: Batch[] = batchPlan.map(([mid, off, qty], i) => {
  const med = medicines.find((m) => m.id === mid)!;
  const exp = addDays(off);
  const mfg = addDays(off - 730);
  const purchase = addDays(Math.min(-20, off - 600));
  return {
    id: "b" + (i + 1), medicineId: mid,
    batchNumber: `${prefix[med.manufacturer]}-${exp.getFullYear() - 2}${String.fromCharCode(65 + (i % 26))}${String(10 + i * 7).slice(-2)}`,
    mfgDate: isoDate(mfg), expiryDate: isoDate(exp), purchaseDate: isoDate(purchase), supplierId: supplierOf[mid]!,
    initialQuantity: Math.round(qty * 1.6), currentQuantity: qty, purchaseUnitPrice: med.purchasePrice, sellingPrice: med.unitPrice,
    shelfLocation: med.shelfLocation, status: off < 0 ? "EXPIRED" : "ACTIVE",
  };
});

export const interactions: Interaction[] = [
  { id: "i1", drugA: "Aspirin", drugB: "Warfarin", severity: "SEVERE", mechanism: "Additive antiplatelet and anticoagulant effect; aspirin also displaces warfarin from plasma proteins.", clinicalRisk: "Severe risk of gastrointestinal and intracranial bleeding.", recommendation: "Avoid co-dispensing. Refer to prescriber; if unavoidable, monitor INR closely." },
  { id: "i2", drugA: "Ciprofloxacin", drugB: "Aluminium Hydroxide", severity: "MODERATE", mechanism: "Polyvalent cations chelate ciprofloxacin in the gut, cutting absorption by up to 90%.", clinicalRisk: "Antibiotic treatment failure.", recommendation: "Take ciprofloxacin 2 h before or 6 h after the antacid." },
  { id: "i3", drugA: "Ciprofloxacin", drugB: "Magnesium Hydroxide", severity: "MODERATE", mechanism: "Magnesium forms insoluble chelates with fluoroquinolones.", clinicalRisk: "Reduced ciprofloxacin serum levels.", recommendation: "Separate doses by at least 2–6 hours." },
  { id: "i4", drugA: "Ramipril", drugB: "Potassium Chloride", severity: "SEVERE", mechanism: "ACE inhibitors reduce aldosterone, lowering potassium excretion.", clinicalRisk: "Hyperkalaemia, cardiac arrhythmia.", recommendation: "Do not dispense together without prescriber confirmation and serum K+ check." },
  { id: "i5", drugA: "Azithromycin", drugB: "Warfarin", severity: "MODERATE", mechanism: "Macrolides may potentiate warfarin's anticoagulant effect.", clinicalRisk: "Raised INR and bleeding risk.", recommendation: "Counsel patient; monitor INR during and after the course." },
  { id: "i6", drugA: "Aspirin", drugB: "Ramipril", severity: "LOW", mechanism: "NSAID-class prostaglandin inhibition may blunt antihypertensive effect at high doses.", clinicalRisk: "Slightly reduced blood pressure control.", recommendation: "Low-dose aspirin is generally acceptable; monitor BP." },
];

export const defaultSettings: Settings = { pharmacyName: "Shifa Community Pharmacy", branch: "Dhanmondi 27", address: "House 41, Road 16 (old 27), Dhanmondi, Dhaka 1209", phone: "01911-224466", vatRate: 0, lowStockMultiplier: 1, dlNumber: "DL-DHK-04812" };

/** Deterministic PRNG so every load sees the same history. */
function rng(seed: number) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }

const baseDaily: Record<string, number> = { m1: 38, m2: 22, m3: 12, m4: 55, m5: 20, m6: 9, m7: 2.2, m8: 1.6, m9: 6, m10: 3.5, m11: 4, m12: 1.2, m13: 14, m14: 1.5, m15: 5, m16: 0.4, m17: 9, m18: 14, m19: 2.5, m20: 0.5, m21: 3.2, m22: 2.8, m23: 1.4, m24: 2.0 };
const seasonal = new Set(["m1", "m2", "m3", "m4", "m17", "m18", "m19", "m9", "m10"]);
const erratic = new Set(["m16", "m20", "m12", "m14"]);

/** Daily units sold for the last `days` days, index 0 = oldest. */
export function salesHistory(medicineId: string, days = 180): number[] {
  const r = rng(medicineId.split("").reduce((s, c) => s + c.charCodeAt(0) * 31, 7));
  const out: number[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = addDays(-i);
    const month = d.getMonth();
    let level = baseDaily[medicineId] ?? 1;
    if (seasonal.has(medicineId)) {
      const flu = month === 11 || month <= 1 ? 1.7 : month >= 5 && month <= 8 ? 1.35 : 0.85;
      level *= flu;
    }
    const noise = erratic.has(medicineId) ? (r() < 0.55 ? 0 : r() * 3.2) : 0.82 + r() * 0.36;
    out.push(Math.max(0, Math.round(level * noise)));
  }
  return out;
}

export function seedSales(): Sale[] {
  const r = rng(99);
  const out: Sale[] = [];
  for (let i = 0; i < 14; i++) {
    const day = addDays(-Math.floor(i / 2));
    day.setHours(9 + Math.floor(r() * 11), Math.floor(r() * 60));
    const picks = [medicines[Math.floor(r() * 6)]!, medicines[6 + Math.floor(r() * 12)]!];
    const items = picks.map((m) => {
      const b = batches.find((x) => x.medicineId === m.id && x.status === "ACTIVE")!;
      const q = m.unitPrice > 30 ? 1 + Math.floor(r() * 3) : 5 + Math.floor(r() * 20);
      return { medicineId: m.id, brandName: m.brandName, batchId: b.id, batchNumber: b.batchNumber, expiryDate: b.expiryDate, quantity: q, unitPrice: m.unitPrice, subtotal: +(q * m.unitPrice).toFixed(2) };
    });
    const total = items.reduce((s, x) => s + x.subtotal, 0);
    const pm = (["CASH", "BKASH", "NAGAD", "CARD", "CASH"] as const)[Math.floor(r() * 5)]!;
    const ymd = isoDate(day).replace(/-/g, "");
    out.push({ id: "sale" + (i + 1), invoiceNumber: `INV-${ymd}-${String(100 + i).slice(-3)}`, pharmacistId: "u2", pharmacistName: "Md. Rakib Hasan", customerName: ["Rahim Uddin", "Salma Begum", undefined, "Abdul Karim", "Nasrin Sultana"][i % 5], items, totalAmount: +total.toFixed(2), vat: 0, discount: 0, netPayable: +total.toFixed(2), paymentMethod: pm, prescriptionScanned: i % 3 === 0, ddiWarningAcknowledged: false, createdAt: day.toISOString() });
  }
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function seedOrders(): OnlineOrder[] {
  const now = new Date();
  const ymd = isoDate(now).replace(/-/g, "");
  const t1 = new Date(now.getTime() - 45 * 60 * 1000).toISOString();
  const t2 = new Date(now.getTime() - 12 * 60 * 1000).toISOString();
  const b1 = batches.find((b) => b.medicineId === "m1" && b.status === "ACTIVE")!;
  const b12 = batches.find((b) => b.medicineId === "m12" && b.status === "ACTIVE")!;
  const b5 = batches.find((b) => b.medicineId === "m5" && b.status === "ACTIVE")!;
  return [
    {
      id: "ord1",
      orderNumber: `ORD-${ymd}-001`,
      pickupCode: "PK-401",
      customerId: "u3",
      customerName: "Sadia Rahman",
      customerPhone: "01711223344",
      customerEmail: "customer@medistock.com",
      items: [
        { medicineId: "m1", brandName: "Napa Extra", genericName: "Paracetamol + Caffeine", strength: "500mg+65mg", batchId: b1.id, batchNumber: b1.batchNumber, expiryDate: b1.expiryDate, shelfLocation: b1.shelfLocation, quantity: 10, unitPrice: 2.5, subtotal: 25 },
        { medicineId: "m12", brandName: "Entacyd Plus", genericName: "Aluminium Hydroxide + Magnesium Hydroxide", strength: "200ml", batchId: b12.id, batchNumber: b12.batchNumber, expiryDate: b12.expiryDate, shelfLocation: b12.shelfLocation, quantity: 1, unitPrice: 85, subtotal: 85 },
      ],
      totalAmount: 110,
      vat: 0,
      discount: 0,
      netPayable: 110,
      paymentMethod: "BKASH",
      paymentStatus: "PAID",
      transactionId: "BKS-982341",
      orderStatus: "READY_FOR_PICKUP",
      pickupNote: "Will pick up around 5:00 PM",
      packedBy: "Md. Rakib Hasan",
      createdAt: t1,
      updatedAt: t2,
      readyAt: t2,
    },
    {
      id: "ord2",
      orderNumber: `ORD-${ymd}-002`,
      pickupCode: "PK-402",
      customerName: "Tanvir Mahmud",
      customerPhone: "01819556677",
      items: [
        { medicineId: "m5", brandName: "Seclo 20", genericName: "Omeprazole", strength: "20mg", batchId: b5.id, batchNumber: b5.batchNumber, expiryDate: b5.expiryDate, shelfLocation: b5.shelfLocation, quantity: 14, unitPrice: 6, subtotal: 84 },
      ],
      totalAmount: 84,
      vat: 0,
      discount: 0,
      netPayable: 84,
      paymentMethod: "NAGAD",
      paymentStatus: "PAID",
      transactionId: "NGD-551029",
      orderStatus: "PENDING",
      createdAt: t2,
      updatedAt: t2,
    },
  ];
}
