import { Router } from "express";
import { Batch, Medicine } from "../models/index.js";
import { asyncHandler, HttpError } from "../utils/httpError.js";
import { getSettingsDoc, refreshExpiredBatches, toStoreProduct } from "../utils/inventory.js";

const router = Router();

router.get(
  "/settings",
  asyncHandler(async (_req, res) => {
    const s = await getSettingsDoc();
    res.json({
      pharmacyName: s.pharmacyName,
      branch: s.branch,
      address: s.address,
      phone: s.phone,
      vatRate: s.vatRate,
    });
  }),
);

router.get(
  "/medicines",
  asyncHandler(async (req, res) => {
    await refreshExpiredBatches();
    const q = String(req.query.q ?? "").toLowerCase().trim();
    const cat = req.query.category ? String(req.query.category) : "";
    const mf = req.query.manufacturer ? String(req.query.manufacturer) : "";
    const minPrice = req.query.minPrice !== undefined ? Number(req.query.minPrice) : null;
    const maxPrice = req.query.maxPrice !== undefined ? Number(req.query.maxPrice) : null;
    const inStock = req.query.inStock === "true";
    const discounted = req.query.discounted === "true";
    const rx = req.query.rx ? String(req.query.rx) : "";
    const sort = String(req.query.sort ?? "featured");
    const page = Math.max(1, Number(req.query.page ?? 1));
    const limit = Math.max(1, Number(req.query.limit ?? 100));

    const [medicines, batches] = await Promise.all([
      Medicine.find({ isActive: true }).lean(),
      Batch.find({ status: "ACTIVE" }).lean(),
    ]);

    let rows = medicines.map((m) => toStoreProduct(m, batches));
    if (q) {
      rows = rows.filter(
        (m) =>
          m.brandName.toLowerCase().includes(q) ||
          m.genericName.toLowerCase().includes(q) ||
          m.manufacturer.toLowerCase().includes(q),
      );
    }
    if (cat) rows = rows.filter((m) => m.category === cat);
    if (mf) rows = rows.filter((m) => m.manufacturer === mf);
    if (minPrice !== null && !Number.isNaN(minPrice)) rows = rows.filter((m) => m.unitPrice >= minPrice);
    if (maxPrice !== null && !Number.isNaN(maxPrice)) rows = rows.filter((m) => m.unitPrice <= maxPrice);
    if (inStock) rows = rows.filter((m) => m.totalStock > 0);
    if (discounted) rows = rows.filter((m) => m.discountPercent > 0);
    if (rx === "true") rows = rows.filter((m) => m.requiresPrescription);
    if (rx === "false") rows = rows.filter((m) => !m.requiresPrescription);

    if (sort === "price_asc") rows.sort((a, b) => a.unitPrice - b.unitPrice);
    else if (sort === "price_desc") rows.sort((a, b) => b.unitPrice - a.unitPrice);
    else if (sort === "name_asc") rows.sort((a, b) => a.brandName.localeCompare(b.brandName));

    res.json({
      data: rows.slice((page - 1) * limit, page * limit),
      total: rows.length,
      page,
      limit,
    });
  }),
);

router.get(
  "/medicines/:id",
  asyncHandler(async (req, res) => {
    await refreshExpiredBatches();
    const med = await Medicine.findOne({ id: req.params.id, isActive: true }).lean();
    if (!med) throw new HttpError(404, "Product not found");
    const batches = await Batch.find({ medicineId: med.id, status: "ACTIVE" }).lean();
    res.json(toStoreProduct(med, batches));
  }),
);

export default router;
