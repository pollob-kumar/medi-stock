import {
  Boxes,
  CalendarClock,
  Droplets,
  FlaskConical,
  Grid3x3,
  LayoutGrid,
  LineChart,
  PackageCheck,
  PackagePlus,
  Pill,
  Receipt,
  ScanLine,
  Settings,
  Sparkles,
  Syringe,
  type LucideIcon,
} from "lucide-react";
import type { Category } from "@/lib/types";
import { SITE_ROUTES } from "./site.config";

/**
 * Storefront Category Tabs — Edit labels, values, or icons here.
 */
export const STORE_CATEGORY_NAV: { label: string; value: Category | ""; icon: LucideIcon }[] = [
  { label: "All Medicines", value: "", icon: LayoutGrid },
  { label: "Tablets", value: "Tablet", icon: Pill },
  { label: "Capsules", value: "Capsule", icon: Pill },
  { label: "Syrups & Liquids", value: "Syrup", icon: FlaskConical },
  { label: "Suspensions", value: "Suspension", icon: FlaskConical },
  { label: "Injections", value: "Injection", icon: Syringe },
  { label: "Ointments", value: "Ointment", icon: Sparkles },
  { label: "Saline & IV", value: "Saline", icon: Droplets },
];

/**
 * Storefront Footer Links — Add, remove, or rename links here.
 */
export const STORE_FOOTER_LINKS = [
  { label: "Track Pickup Token", to: SITE_ROUTES.orders, type: "link" as const },
  { label: "Express Pickup Guide", to: "#how-pickup", type: "howPickup" as const },
  { label: "Admin & Pharmacist Login", to: SITE_ROUTES.login, type: "link" as const },
];

/**
 * Admin & Pharmacist Sidebar Navigation — Edit labels, routes, or icons here.
 */
export const ADMIN_NAV_ITEMS: {
  to: (typeof SITE_ROUTES)[keyof typeof SITE_ROUTES];
  label: string;
  icon: LucideIcon;
  k: string;
}[] = [
  { to: SITE_ROUTES.dashboard, label: "Overview", icon: LayoutGrid, k: "01" },
  { to: SITE_ROUTES.ordersQueue, label: "Online orders", icon: PackageCheck, k: "02" },
  { to: SITE_ROUTES.pos, label: "Billing counter", icon: ScanLine, k: "03" },
  { to: SITE_ROUTES.inventory, label: "Medicines", icon: Boxes, k: "04" },
  { to: SITE_ROUTES.batches, label: "Batches & stock-in", icon: PackagePlus, k: "05" },
  { to: SITE_ROUTES.alerts, label: "Expiry watch", icon: CalendarClock, k: "06" },
  { to: SITE_ROUTES.matrix, label: "ABC–XYZ matrix", icon: Grid3x3, k: "07" },
  { to: SITE_ROUTES.forecast, label: "Demand & reorder", icon: LineChart, k: "08" },
  { to: SITE_ROUTES.sales, label: "Invoices", icon: Receipt, k: "09" },
  { to: SITE_ROUTES.settings, label: "Settings", icon: Settings, k: "10" },
];
