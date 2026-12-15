import mongoose from "mongoose";

const stripMongo = {
  virtuals: false,
  versionKey: false,
  transform: (_doc, ret) => {
    delete ret._id;
    return ret;
  },
};

const userSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["ADMIN", "PHARMACIST", "CUSTOMER"], default: "CUSTOMER" },
    phone: { type: String, default: "" },
  },
  { timestamps: true, toJSON: stripMongo },
);

const supplierSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    contactPerson: { type: String, default: "" },
    phone: { type: String, default: "" },
    email: { type: String },
    address: { type: String, default: "" },
    leadTimeDays: { type: Number, default: 5 },
  },
  { toJSON: stripMongo },
);

const medicineSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    brandName: { type: String, required: true, trim: true },
    genericName: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ["Tablet", "Syrup", "Injection", "Capsule", "Suspension", "Ointment", "Saline"],
      default: "Tablet",
    },
    strength: { type: String, default: "" },
    manufacturer: { type: String, default: "" },
    reorderLevel: { type: Number, default: 50 },
    unitPrice: { type: Number, default: 0 },
    purchasePrice: { type: Number, default: 0 },
    barcode: { type: String, default: "" },
    shelfLocation: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
    packSize: { type: String },
    discountPercent: { type: Number, default: 0 },
    requiresPrescription: { type: Boolean, default: false },
  },
  { toJSON: stripMongo },
);

const batchSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    medicineId: { type: String, required: true, index: true },
    batchNumber: { type: String, required: true },
    mfgDate: { type: String, required: true },
    expiryDate: { type: String, required: true, index: true },
    purchaseDate: { type: String, required: true },
    supplierId: { type: String, default: "" },
    initialQuantity: { type: Number, required: true },
    currentQuantity: { type: Number, required: true },
    purchaseUnitPrice: { type: Number, required: true },
    sellingPrice: { type: Number, required: true },
    shelfLocation: { type: String, default: "" },
    status: { type: String, enum: ["ACTIVE", "EXHAUSTED", "EXPIRED", "RETURNED"], default: "ACTIVE" },
  },
  { toJSON: stripMongo },
);

const saleItemSchema = new mongoose.Schema(
  {
    medicineId: String,
    brandName: String,
    batchId: String,
    batchNumber: String,
    expiryDate: String,
    quantity: Number,
    unitPrice: Number,
    subtotal: Number,
  },
  { _id: false },
);

const saleSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    invoiceNumber: { type: String, required: true, unique: true, index: true },
    pharmacistId: { type: String, default: "" },
    pharmacistName: { type: String, default: "" },
    customerName: { type: String },
    customerPhone: { type: String },
    items: [saleItemSchema],
    totalAmount: { type: Number, required: true },
    vat: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    netPayable: { type: Number, required: true },
    paymentMethod: { type: String, enum: ["CASH", "BKASH", "NAGAD", "CARD"], default: "CASH" },
    prescriptionScanned: { type: Boolean, default: false },
    ddiWarningAcknowledged: { type: Boolean, default: false },
    createdAt: { type: String, required: true },
  },
  { toJSON: stripMongo },
);

const orderItemSchema = new mongoose.Schema(
  {
    medicineId: String,
    brandName: String,
    genericName: String,
    strength: String,
    batchId: String,
    batchNumber: String,
    expiryDate: String,
    shelfLocation: String,
    quantity: Number,
    unitPrice: Number,
    subtotal: Number,
  },
  { _id: false },
);

const onlineOrderSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    orderNumber: { type: String, required: true, unique: true, index: true },
    pickupCode: { type: String, required: true, unique: true, index: true },
    customerId: { type: String, index: true },
    customerName: { type: String, required: true },
    customerPhone: { type: String, required: true, index: true },
    customerEmail: { type: String },
    items: [orderItemSchema],
    totalAmount: { type: Number, required: true },
    vat: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    netPayable: { type: Number, required: true },
    paymentMethod: { type: String, enum: ["CASH", "BKASH", "NAGAD", "CARD"], default: "BKASH" },
    paymentStatus: { type: String, enum: ["PAID", "PAY_AT_PICKUP", "REFUNDED"], default: "PAID" },
    transactionId: { type: String },
    orderStatus: {
      type: String,
      enum: ["PENDING", "PACKING", "READY_FOR_PICKUP", "PICKED_UP", "CANCELLED"],
      default: "PENDING",
      index: true,
    },
    prescriptionNote: { type: String },
    pickupNote: { type: String },
    saleId: { type: String },
    packedBy: { type: String },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
    readyAt: { type: String },
    pickedUpAt: { type: String },
  },
  { toJSON: stripMongo },
);

const interactionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    drugA: String,
    drugB: String,
    severity: { type: String, enum: ["LOW", "MODERATE", "SEVERE"] },
    mechanism: String,
    clinicalRisk: String,
    recommendation: String,
  },
  { toJSON: stripMongo },
);

const purchaseOrderSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    poNumber: { type: String, required: true, unique: true },
    supplierId: String,
    supplierName: String,
    status: { type: String, enum: ["DRAFT", "SENT"], default: "DRAFT" },
    items: [{ medicineId: String, brandName: String, quantity: Number, unitCost: Number }],
    total: Number,
    createdAt: String,
  },
  { toJSON: stripMongo },
);

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "default", unique: true },
    pharmacyName: String,
    branch: String,
    address: String,
    phone: String,
    vatRate: Number,
    lowStockMultiplier: Number,
    dlNumber: String,
  },
  {
    toJSON: {
      virtuals: false,
      versionKey: false,
      transform: (_doc, ret) => {
        delete ret._id;
        delete ret.key;
        return ret;
      },
    },
  },
);

const resolvedAlertSchema = new mongoose.Schema({
  alertId: { type: String, required: true, unique: true },
  resolvedAt: { type: Date, default: Date.now },
});

const revokedTokenSchema = new mongoose.Schema({
  token: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

export const User = mongoose.model("User", userSchema);
export const Supplier = mongoose.model("Supplier", supplierSchema);
export const Medicine = mongoose.model("Medicine", medicineSchema);
export const Batch = mongoose.model("Batch", batchSchema);
export const Sale = mongoose.model("Sale", saleSchema);
export const OnlineOrder = mongoose.model("OnlineOrder", onlineOrderSchema);
export const Interaction = mongoose.model("Interaction", interactionSchema);
export const PurchaseOrder = mongoose.model("PurchaseOrder", purchaseOrderSchema);
export const Settings = mongoose.model("Settings", settingsSchema);
export const ResolvedAlert = mongoose.model("ResolvedAlert", resolvedAlertSchema);
export const RevokedToken = mongoose.model("RevokedToken", revokedTokenSchema);
