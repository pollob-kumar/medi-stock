/**
 * Global Backend Configuration — Change server defaults, pharmacy metadata,
 * token lifetimes, and business rule thresholds in this single file.
 */
export const APP_CONFIG = {
  port: Number(process.env.PORT || 5000),
  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/mediStock",
  apiPrefix: "/api/v1",
  jwtExpiresIn: "7d",
  bcryptRounds: 10,
  jsonBodyLimit: "2mb",
  corsLocalOriginRegex: /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/,
};

export const DEFAULT_PHARMACY = {
  pharmacyName: "Shifa Community Pharmacy",
  branch: "Dhanmondi 27",
  address: "House 41, Road 16 (old 27), Dhanmondi, Dhaka 1209",
  phone: "01911-224466",
  vatRate: 0,
  lowStockMultiplier: 1,
  dlNumber: "DL-DHK-04812",
};

export const BUSINESS_RULES = {
  pickupCodePrefix: "PK-",
  pickupCodeStart: 401,
  orderPrefix: "ORD-",
  invoicePrefix: "INV-",
  poPrefix: "PO-",
  expiryTiers: {
    d30: 30,
    d60: 60,
    d90: 90,
  },
  abcThresholds: {
    a: 0.7,
    b: 0.9,
  },
  xyzThresholds: {
    x: 0.25,
    y: 0.5,
  },
  safetyStockZ: 1.65,
  ocrMaxBytes: 5 * 1024 * 1024,
  ocrAllowedMimeTypes: ["image/jpeg", "image/png", "image/jpg"],
};
