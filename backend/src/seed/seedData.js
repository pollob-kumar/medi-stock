import bcrypt from "bcryptjs";
import { APP_CONFIG, BUSINESS_RULES, DEFAULT_PHARMACY } from "../config/app.config.js";
import {
  Batch,
  Interaction,
  Medicine,
  OnlineOrder,
  PurchaseOrder,
  ResolvedAlert,
  Sale,
  Settings,
  Supplier,
  User,
} from "../models/index.js";
import { addDays, isoDate } from "../utils/dates.js";
import {
  SEED_BATCH_PLAN,
  SEED_DEMO_PASSWORD,
  SEED_INTERACTIONS,
  SEED_MEDICINES,
  SEED_SUPPLIERS,
  SEED_USERS,
} from "./seedPresets.js";

function rng(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

export async function seedDatabase({ reset = false } = {}) {
  if (reset) {
    await Promise.all([
      User.deleteMany({}),
      Supplier.deleteMany({}),
      Medicine.deleteMany({}),
      Batch.deleteMany({}),
      Sale.deleteMany({}),
      OnlineOrder.deleteMany({}),
      Interaction.deleteMany({}),
      PurchaseOrder.deleteMany({}),
      Settings.deleteMany({}),
      ResolvedAlert.deleteMany({}),
    ]);
  }

  const existingMeds = await Medicine.countDocuments();
  if (existingMeds > 0 && !reset) return false;

  const passwordHash = await bcrypt.hash(SEED_DEMO_PASSWORD, APP_CONFIG.bcryptRounds);
  const users = SEED_USERS.map((u) => ({ ...u, passwordHash }));

  const supplierOf = Object.fromEntries(SEED_MEDICINES.map((m) => [m.id, m.supplierId]));
  const medicines = SEED_MEDICINES.map((m, i) => {
    const { supplierId: _s, ...rest } = m;
    return {
      ...rest,
      isActive: true,
      barcode: "8941" + String(100200 + i * 37).padStart(9, "0"),
      shelfLocation: `R${(i % 4) + 1}-S${(i % 5) + 1}`,
    };
  });

  const prefix = { Square: "SQ", Beximco: "BX", Incepta: "IN", Renata: "RN", ACI: "AC", ACME: "AM" };
  const batches = SEED_BATCH_PLAN.map(([mid, off, qty], i) => {
    const med = medicines.find((m) => m.id === mid);
    const exp = addDays(off);
    const mfg = addDays(off - 730);
    const purchase = addDays(Math.min(-20, off - 600));
    return {
      id: "b" + (i + 1),
      medicineId: mid,
      batchNumber: `${prefix[med.manufacturer]}-${exp.getFullYear() - 2}${String.fromCharCode(65 + (i % 26))}${String(10 + i * 7).slice(-2)}`,
      mfgDate: isoDate(mfg),
      expiryDate: isoDate(exp),
      purchaseDate: isoDate(purchase),
      supplierId: supplierOf[mid],
      initialQuantity: Math.round(qty * 1.6),
      currentQuantity: qty,
      purchaseUnitPrice: med.purchasePrice,
      sellingPrice: med.unitPrice,
      shelfLocation: med.shelfLocation,
      status: off < 0 ? "EXPIRED" : "ACTIVE",
    };
  });

  const r = rng(99);
  const sales = [];
  for (let i = 0; i < 14; i++) {
    const day = addDays(-Math.floor(i / 2));
    day.setHours(9 + Math.floor(r() * 11), Math.floor(r() * 60));
    const picks = [medicines[Math.floor(r() * 6)], medicines[6 + Math.floor(r() * 12)]];
    const items = picks.map((m) => {
      const b = batches.find((x) => x.medicineId === m.id && x.status === "ACTIVE");
      const q = m.unitPrice > 30 ? 1 + Math.floor(r() * 3) : 5 + Math.floor(r() * 20);
      return {
        medicineId: m.id,
        brandName: m.brandName,
        batchId: b.id,
        batchNumber: b.batchNumber,
        expiryDate: b.expiryDate,
        quantity: q,
        unitPrice: m.unitPrice,
        subtotal: +(q * m.unitPrice).toFixed(2),
      };
    });
    const total = items.reduce((s, x) => s + x.subtotal, 0);
    const pm = ["CASH", "BKASH", "NAGAD", "CARD", "CASH"][Math.floor(r() * 5)];
    const ymd = isoDate(day).replace(/-/g, "");
    sales.push({
      id: "sale" + (i + 1),
      invoiceNumber: `${BUSINESS_RULES.invoicePrefix}${ymd}-${String(100 + i).slice(-3)}`,
      pharmacistId: "u2",
      pharmacistName: "Md. Rakib Hasan",
      customerName: ["Rahim Uddin", "Salma Begum", undefined, "Abdul Karim", "Nasrin Sultana"][i % 5],
      items,
      totalAmount: +total.toFixed(2),
      vat: 0,
      discount: 0,
      netPayable: +total.toFixed(2),
      paymentMethod: pm,
      prescriptionScanned: i % 3 === 0,
      ddiWarningAcknowledged: false,
      createdAt: day.toISOString(),
    });
  }

  const now = new Date();
  const ymdNow = isoDate(now).replace(/-/g, "");
  const t1 = new Date(now.getTime() - 45 * 60 * 1000).toISOString();
  const t2 = new Date(now.getTime() - 12 * 60 * 1000).toISOString();
  const b1 = batches.find((b) => b.medicineId === "m1" && b.status === "ACTIVE");
  const b12 = batches.find((b) => b.medicineId === "m12" && b.status === "ACTIVE");
  const b5 = batches.find((b) => b.medicineId === "m5" && b.status === "ACTIVE");

  const orders = [
    {
      id: "ord1",
      orderNumber: `${BUSINESS_RULES.orderPrefix}${ymdNow}-001`,
      pickupCode: `${BUSINESS_RULES.pickupCodePrefix}${BUSINESS_RULES.pickupCodeStart}`,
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
      orderNumber: `${BUSINESS_RULES.orderPrefix}${ymdNow}-002`,
      pickupCode: `${BUSINESS_RULES.pickupCodePrefix}${BUSINESS_RULES.pickupCodeStart + 1}`,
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

  await Promise.all([
    User.insertMany(users),
    Supplier.insertMany(SEED_SUPPLIERS),
    Medicine.insertMany(medicines),
    Batch.insertMany(batches),
    Sale.insertMany(sales),
    OnlineOrder.insertMany(orders),
    Interaction.insertMany(SEED_INTERACTIONS),
    Settings.create({ key: "default", ...DEFAULT_PHARMACY }),
  ]);

  return true;
}
