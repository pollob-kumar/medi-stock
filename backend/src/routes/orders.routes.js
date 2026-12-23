import { Router } from "express";
import { BUSINESS_RULES } from "../config/app.config.js";
import { Batch, Interaction, Medicine, OnlineOrder, Sale } from "../models/index.js";
import { optionalAuth, requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../utils/httpError.js";
import { findDdi } from "../utils/clinical.js";
import { daysUntil, isoDate } from "../utils/dates.js";
import { allocateFefo } from "../utils/fefo.js";
import { getSettingsDoc, makeId, refreshExpiredBatches } from "../utils/inventory.js";

const router = Router();

router.post(
  "/",
  optionalAuth,
  asyncHandler(async (req, res) => {
    await refreshExpiredBatches();
    const reqItems = Array.isArray(req.body?.items) ? req.body.items : [];
    if (!reqItems.length) throw new HttpError(422, "Cart is empty");

    const customerName = String(req.body?.customerName ?? "").trim();
    const customerPhone = String(req.body?.customerPhone ?? "").trim();
    if (!customerName || !customerPhone) {
      throw new HttpError(422, "Customer name and phone number are required for pickup");
    }

    const [medicines, batches, interactions, settings] = await Promise.all([
      Medicine.find({ isActive: true }).lean(),
      Batch.find({ status: "ACTIVE" }).lean(),
      Interaction.find().lean(),
      getSettingsDoc(),
    ]);

    const medMap = Object.fromEntries(medicines.map((m) => [m.id, m]));
    const batchMap = Object.fromEntries(batches.map((b) => [b.id, b]));
    const orderItems = [];
    const batchUpdates = [];

    for (const it of reqItems) {
      const qty = Math.floor(Number(it.requestedQuantity));
      if (qty <= 0) throw new HttpError(422, "Invalid item quantity");
      const med = medMap[it.medicineId];
      if (!med) throw new HttpError(404, `Medicine ${it.medicineId} not found`);

      const alloc = allocateFefo(batches, med.id, qty);
      if (alloc.shortfall > 0) {
        throw new HttpError(409, `Insufficient stock for ${med.brandName} (short by ${alloc.shortfall})`);
      }
      for (const a of alloc.allocated) {
        const b = batchMap[a.batchId];
        b.currentQuantity -= a.quantity;
        if (b.currentQuantity <= 0) b.status = "EXHAUSTED";
        batchUpdates.push({ id: b.id, currentQuantity: b.currentQuantity, status: b.status });
        orderItems.push({
          medicineId: med.id,
          brandName: med.brandName,
          genericName: med.genericName,
          strength: med.strength,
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

    const orderedMeds = reqItems.map((i) => medMap[i.medicineId]).filter(Boolean);
    const hits = findDdi(orderedMeds, interactions);
    if (hits.length && !req.body?.ddiWarningAcknowledged) {
      throw new HttpError(409, "Please review and acknowledge the drug interaction notice before placing your order");
    }

    await Promise.all(
      batchUpdates.map((u) =>
        Batch.updateOne({ id: u.id }, { $set: { currentQuantity: u.currentQuantity, status: u.status } }),
      ),
    );

    const total = +orderItems.reduce((s, x) => s + x.subtotal, 0).toFixed(2);
    const vat = +(total * ((settings.vatRate ?? 0) / 100)).toFixed(2);
    const discount = Number(req.body?.discount ?? 0);
    const paymentMethod = ["CASH", "BKASH", "NAGAD", "CARD"].includes(req.body?.paymentMethod)
      ? req.body.paymentMethod
      : "BKASH";
    const isPaidOnline = paymentMethod !== "CASH";

    const now = new Date();
    const ymd = isoDate(now).replace(/-/g, "");
    const todayPrefix = `${BUSINESS_RULES.orderPrefix}${ymd}-`;
    const todayCount = await OnlineOrder.countDocuments({ orderNumber: { $regex: `^${todayPrefix}` } });
    const totalCount = await OnlineOrder.countDocuments();
    const txPrefix = paymentMethod === "BKASH" ? "BKS" : paymentMethod === "NAGAD" ? "NGD" : "CRD";

    const order = await OnlineOrder.create({
      id: makeId("ord"),
      orderNumber: `${todayPrefix}${String(todayCount + 1).padStart(3, "0")}`,
      pickupCode: `${BUSINESS_RULES.pickupCodePrefix}${BUSINESS_RULES.pickupCodeStart + totalCount}`,
      customerId: req.user?.id,
      customerName,
      customerPhone,
      customerEmail: req.body?.customerEmail || req.user?.email,
      items: orderItems,
      totalAmount: total,
      vat,
      discount,
      netPayable: +Math.max(0, total + vat - discount).toFixed(2),
      paymentMethod,
      paymentStatus: isPaidOnline ? "PAID" : "PAY_AT_PICKUP",
      transactionId: isPaidOnline ? req.body?.transactionId || `${txPrefix}-${String(Date.now()).slice(-6)}` : undefined,
      orderStatus: "PENDING",
      prescriptionNote: req.body?.prescriptionNote || undefined,
      pickupNote: req.body?.pickupNote || undefined,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });

    res.status(201).json({ success: true, order: order.toJSON() });
  }),
);

router.get(
  "/my",
  requireAuth,
  asyncHandler(async (req, res) => {
    const conds = [{ customerId: req.user.id }];
    if (req.user.email) conds.push({ customerEmail: new RegExp(`^${req.user.email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") });
    if (req.user.phone) conds.push({ customerPhone: req.user.phone });
    const orders = await OnlineOrder.find({ $or: conds }).sort({ createdAt: -1 }).lean();
    res.json(orders.map(({ _id, ...rest }) => rest));
  }),
);

router.get(
  "/track",
  asyncHandler(async (req, res) => {
    const q = String(req.query.q ?? "").trim();
    if (!q) return res.json([]);
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const digits = q.replace(/\D/g, "");
    const orders = await OnlineOrder.find({
      $or: [
        { orderNumber: new RegExp(`^${escaped}$`, "i") },
        { pickupCode: new RegExp(`^${escaped}$`, "i") },
        ...(digits ? [{ customerPhone: digits }, { customerPhone: q }] : []),
      ],
    })
      .sort({ createdAt: -1 })
      .lean();
    res.json(orders.map(({ _id, ...rest }) => rest));
  }),
);

router.get(
  "/",
  requireAuth,
  requireRole("ADMIN", "PHARMACIST"),
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.status) filter.orderStatus = String(req.query.status);
    const q = String(req.query.q ?? "").trim();
    if (q) {
      const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ orderNumber: re }, { pickupCode: re }, { customerName: re }, { customerPhone: re }];
    }
    const rows = await OnlineOrder.find(filter).sort({ createdAt: -1 }).lean();
    res.json(rows.map(({ _id, ...rest }) => rest));
  }),
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const key = req.params.id;
    const order = await OnlineOrder.findOne({
      $or: [{ id: key }, { orderNumber: key }, { pickupCode: key }],
    }).lean();
    if (!order) throw new HttpError(404, "Order not found");
    delete order._id;
    const pharmacy = await getSettingsDoc();
    res.json({ order, pharmacy });
  }),
);

router.patch(
  "/:id/status",
  requireAuth,
  requireRole("ADMIN", "PHARMACIST"),
  asyncHandler(async (req, res) => {
    const order = await OnlineOrder.findOne({ id: req.params.id });
    if (!order) throw new HttpError(404, "Order not found");

    const nextStatus = req.body?.orderStatus;
    if (!["PENDING", "PACKING", "READY_FOR_PICKUP", "PICKED_UP", "CANCELLED"].includes(nextStatus)) {
      throw new HttpError(422, "Invalid orderStatus");
    }
    const now = new Date().toISOString();

    if (nextStatus === "CANCELLED" && order.orderStatus !== "CANCELLED" && order.orderStatus !== "PICKED_UP") {
      for (const it of order.items) {
        const b = await Batch.findOne({ id: it.batchId });
        if (b) {
          b.currentQuantity += it.quantity;
          if (b.status === "EXHAUSTED" && daysUntil(b.expiryDate) >= 0) b.status = "ACTIVE";
          await b.save();
        }
      }
      if (order.paymentStatus === "PAID") order.paymentStatus = "REFUNDED";
    }

    if (nextStatus === "PACKING" || nextStatus === "READY_FOR_PICKUP") {
      order.packedBy = req.user.name;
    }
    if (nextStatus === "READY_FOR_PICKUP" && !order.readyAt) {
      order.readyAt = now;
    }
    if (nextStatus === "PICKED_UP" && order.orderStatus !== "PICKED_UP") {
      order.pickedUpAt = now;
      order.paymentStatus = "PAID";
      if (!order.saleId) {
        const ymd = isoDate(new Date()).replace(/-/g, "");
        const invPrefix = `${BUSINESS_RULES.invoicePrefix}${ymd}-`;
        const invCount = await Sale.countDocuments({ invoiceNumber: { $regex: `^${invPrefix}` } });
        const sale = await Sale.create({
          id: makeId("sale"),
          invoiceNumber: `${invPrefix}${String(invCount + 1).padStart(3, "0")}`,
          pharmacistId: req.user.id,
          pharmacistName: req.user.name,
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          items: order.items.map((it) => ({
            medicineId: it.medicineId,
            brandName: it.brandName,
            batchId: it.batchId,
            batchNumber: it.batchNumber,
            expiryDate: it.expiryDate,
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            subtotal: it.subtotal,
          })),
          totalAmount: order.totalAmount,
          vat: order.vat,
          discount: order.discount,
          netPayable: order.netPayable,
          paymentMethod: order.paymentMethod,
          prescriptionScanned: !!order.prescriptionNote,
          ddiWarningAcknowledged: true,
          createdAt: now,
        });
        order.saleId = sale.id;
      }
    }

    order.orderStatus = nextStatus;
    order.updatedAt = now;
    await order.save();
    res.json({ success: true, order: order.toJSON() });
  }),
);

export default router;
