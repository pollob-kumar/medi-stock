import { Router } from "express";
import bcrypt from "bcryptjs";
import { APP_CONFIG } from "../config/app.config.js";
import { RevokedToken, User } from "../models/index.js";
import { requireAuth, requireRole, sanitizeUser, signToken } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../utils/httpError.js";
import { makeId } from "../utils/inventory.js";

const router = Router();

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const email = String(req.body?.email ?? "").trim().toLowerCase();
    const password = String(req.body?.password ?? "");
    const user = await User.findOne({ email }).lean();
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new HttpError(401, "Invalid email or password");
    }
    const token = signToken(user);
    res.json({ success: true, token, user: sanitizeUser(user) });
  }),
);

router.post(
  "/signup",
  asyncHandler(async (req, res) => {
    const name = String(req.body?.name ?? "").trim();
    const email = String(req.body?.email ?? "").trim().toLowerCase();
    const phone = String(req.body?.phone ?? "").trim();
    const password = String(req.body?.password ?? "");
    if (!name || !email || !phone || !password) {
      throw new HttpError(422, "Name, email, phone and password are required");
    }
    if (password.length < 6) {
      throw new HttpError(422, "Password must be at least 6 characters");
    }
    if (await User.exists({ email })) {
      throw new HttpError(409, "An account with this email already exists");
    }
    const passwordHash = await bcrypt.hash(password, APP_CONFIG.bcryptRounds);
    const created = await User.create({
      id: makeId("u"),
      name,
      email,
      phone,
      role: "CUSTOMER",
      passwordHash,
    });
    const user = sanitizeUser(created);
    const token = signToken(user);
    res.status(201).json({ success: true, token, user });
  }),
);

router.get("/me", requireAuth, (req, res) => {
  res.json({ success: true, user: req.user });
});

router.post(
  "/logout",
  requireAuth,
  asyncHandler(async (req, res) => {
    if (req.token) {
      await RevokedToken.updateOne(
        { token: req.token },
        { $setOnInsert: { token: req.token, expiresAt: req.tokenExp || new Date(Date.now() + 7 * 86_400_000) } },
        { upsert: true },
      );
    }
    res.json({ success: true });
  }),
);

router.post(
  "/register",
  requireAuth,
  requireRole("ADMIN"),
  asyncHandler(async (req, res) => {
    const name = String(req.body?.name ?? "").trim();
    const email = String(req.body?.email ?? "").trim().toLowerCase();
    const password = String(req.body?.password ?? "Password123!");
    const role = ["ADMIN", "PHARMACIST"].includes(req.body?.role) ? req.body.role : "PHARMACIST";
    const phone = String(req.body?.phone ?? "").trim();

    if (!name || !email) throw new HttpError(422, "name and email are required");
    if (await User.exists({ email })) throw new HttpError(409, "Email already registered");

    const passwordHash = await bcrypt.hash(password, APP_CONFIG.bcryptRounds);
    const created = await User.create({ id: makeId("u"), name, email, phone, role, passwordHash });
    res.status(201).json({ success: true, user: sanitizeUser(created) });
  }),
);

export default router;
