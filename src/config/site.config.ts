import { CreditCard, Smartphone, Wallet } from "lucide-react";
import type { Category, PaymentMethod } from "@/lib/types";

/**
 * Global Route Paths — Change paths in one place to track links across the app.
 * Note: TanStack Router routes are defined by filenames in `src/routes/`.
 */
export const SITE_ROUTES = {
  home: "/",
  login: "/login",
  signup: "/signup",
  checkout: "/checkout",
  orders: "/orders",
  dashboard: "/dashboard",
  ordersQueue: "/orders-queue",
  pos: "/pos",
  inventory: "/inventory",
  batches: "/batches",
  alerts: "/alerts",
  matrix: "/matrix",
  forecast: "/forecast",
  sales: "/sales",
  settings: "/settings",
} as const;

/**
 * Global Brand & Text Config — Edit brand name, tagline, currency, and labels here.
 */
export const SITE_BRAND = {
  name: "MediStock",
  storeSubtitle: "Express Pharmacy Pickup",
  adminSubtitle: "Staff & Admin",
  currencySymbol: "৳",
  currencyCode: "BDT",
  defaultPharmacyName: "Shifa Community Pharmacy",
  defaultBranch: "Dhaka",
} as const;

/**
 * Storefront Header, Hero Banner, Filters & Footer Copy
 */
export const STORE_CONFIG = {
  searchPlaceholder: "Search medicines, generics, brands...",
  loginLabel: "Login",
  signupLabel: "Sign up",
  cartLabel: "Cart",
  myOrdersLabel: "My Orders",
  staffPanelLabel: "Staff Panel",
  howPickupLabel: "How Pickup Works",
  trackOrderLabel: "Track Order",
  hero: {
    title: "Skip the pharmacy line — order & pay online, pick up packed",
    subtitle:
      "Order your medicines right here and pay via bKash, Nagad or Card. MediStock packs your FEFO-verified packet before you arrive.",
    ctaLabel: "Track Pickup Token",
    ctaTo: SITE_ROUTES.orders,
  },
  filters: {
    title: "Filters",
    categoryLabel: "Category",
    allCategoriesLabel: "All categories",
    brandLabel: "Brand",
    allBrandsLabel: "All brands",
    priceLabel: "Price (৳)",
    inStockLabel: "In stock only",
    discountedLabel: "Discounted only",
    rxOnlyLabel: "Prescription medicines",
    applyLabel: "Apply Filters",
    clearLabel: "Clear",
  },
  productCategories: [
    "Tablet",
    "Capsule",
    "Syrup",
    "Suspension",
    "Injection",
    "Ointment",
    "Saline",
  ] as Category[],
  howPickupModal: {
    title: "Skip the Queue with Express Pickup",
    subtitle: "Order & pay online — MediStock packs your medicines before you arrive.",
    steps: [
      {
        step: 1,
        title: "Browse & Order Online",
        description:
          "Add your required medicines to cart and pay instantly with bKash, Nagad, Card, or choose Pay at Pickup.",
      },
      {
        step: 2,
        title: "MediStock Packs Your Packet (FEFO Verified)",
        description:
          "Our pharmacist immediately reserves and packs your medicines from the freshest verified batches and marks your order Ready for Pickup.",
      },
      {
        step: 3,
        title: "Show Pickup Token & Collect",
        description:
          "Walk straight to the Express Pickup desk, show your token (e.g. PK-401), and collect your sealed packet with zero waiting.",
      },
    ],
    rxNotice: "Prescription medicines require showing your prescription at pickup.",
  },
} as const;

/**
 * Auth Pages Copy & Demo Accounts (Login / Signup)
 */
export const AUTH_CONFIG = {
  login: {
    heroTitleLine1: "Order online.",
    heroTitleLine2: "Skip the counter line.",
    heroSubtitle:
      "Customers order and pay directly while MediStock pharmacists pack FEFO-verified batches ready for express pickup — and staff manage inventory, billing, and expiry control in one system.",
    stats: [
      { label: "Pickup", value: "Express Token" },
      { label: "Rotation", value: "FEFO Verified" },
      { label: "Currency", value: "BDT ৳" },
    ],
    eyebrow: "Account sign-in",
    title: "Welcome back",
    subtitle: "Sign in as Customer, Pharmacist, or Admin.",
    demoAccounts: [
      { email: "customer@medistock.com", role: "CUSTOMER" },
      { email: "pharmacist@medistock.com", role: "PHARMACIST" },
      { email: "admin@medistock.com", role: "ADMIN" },
    ],
    demoPasswordHint: "password: Password123!",
  },
  signup: {
    heroTitleLine1: "Your medicines packed",
    heroTitleLine2: "before you step in.",
    heroSubtitle:
      "Register once to save your phone number, pay online in seconds, and track live packing status with your Express Pickup Token.",
    stats: [
      { label: "Wait time", value: "0 min queue" },
      { label: "Payments", value: "bKash · Nagad · Card" },
      { label: "Tracking", value: "Live status" },
    ],
    eyebrow: "Customer registration",
    title: "Create account",
    subtitle: "Order medicines online & track your pickup packets.",
  },
} as const;

/**
 * Payment Methods used across Checkout
 */
export const PAYMENT_OPTIONS: {
  id: PaymentMethod;
  label: string;
  sub: string;
  icon: typeof Smartphone;
}[] = [
  { id: "BKASH", label: "bKash", sub: "Instant mobile wallet payment", icon: Smartphone },
  { id: "NAGAD", label: "Nagad", sub: "Instant mobile wallet payment", icon: Smartphone },
  { id: "CARD", label: "Card", sub: "Visa / Mastercard / Nexus", icon: CreditCard },
  { id: "CASH", label: "Pay at Pickup", sub: "Reserve packet & pay at counter", icon: Wallet },
];
