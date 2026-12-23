import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { APP_CONFIG } from "../config/app.config.js";
import { RevokedToken, User } from "../models/index.js";
import { HttpError } from "../utils/httpError.js";

const getSecret = () => process.env.JWT_SECRET || "medistock-local-dev-jwt-secret";

export function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role, jti: crypto.randomUUID() }, getSecret(), {
    expiresIn: APP_CONFIG.jwtExpiresIn,
  });
}

export function sanitizeUser(u) {
  return { id: u.id, name: u.name, email: u.email, role: u.role, phone: u.phone ?? "" };
}

async function resolveUser(req) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  if (!token) return null;

  const revoked = await RevokedToken.exists({ token });
  if (revoked) return null;

  let payload;
  try {
    payload = jwt.verify(token, getSecret());
  } catch {
    return null;
  }

  const user = await User.findOne({ id: payload.sub }).lean();
  if (!user) return null;
  req.token = token;
  req.tokenExp = payload.exp ? new Date(payload.exp * 1000) : new Date(Date.now() + 7 * 86_400_000);
  return sanitizeUser(user);
}

export async function optionalAuth(req, _res, next) {
  try {
    req.user = await resolveUser(req);
    next();
  } catch (err) {
    next(err);
  }
}

export async function requireAuth(req, _res, next) {
  try {
    const user = await resolveUser(req);
    if (!user) throw new HttpError(401, "Unauthorized");
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(new HttpError(401, "Unauthorized"));
    if (!roles.includes(req.user.role)) return next(new HttpError(403, "Forbidden: insufficient permissions"));
    next();
  };
}
