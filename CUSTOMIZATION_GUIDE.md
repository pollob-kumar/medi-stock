# MediStock — Developer Customization & Architecture Guide

This project is organized so **colors, fonts, icons, text, links, page sections, and backend rules/routes** can each be changed in **one central place** without hunting through pages.

---

## 1. Quick Change Cheat Sheet (Where to Edit What)

| What you want to change | File to edit | Notes |
|---|---|---|
| **Primary color, hover color, background, mint tint, hero gradient, status colors** | `src/styles.css` (`:root`) | Change `--primary`, `--primary-hover`, `--background`, `--surface-mint`, `--hero-from` / `--hero-via` / `--hero-to`, `--badge-discount`, `--critical`, `--warning`. Updates Storefront + Admin + Auth everywhere. |
| **Fonts (Sans / Display / Mono)** | `src/routes/__root.tsx` + `src/styles.css` | Update the Google Fonts `<link>` in `__root.tsx` and `--font-sans` / `--font-display` / `--font-mono` in `src/styles.css`. |
| **Brand Logo icon (`+` mark), Brand Name & Tagline** | `src/components/shared/BrandLogo.tsx` & `src/config/site.config.ts` (`SITE_BRAND`) | Updates Storefront header, Admin sidebar, Mobile bar, and Login/Signup pages simultaneously. |
| **Header Search Placeholder, Login / Signup / Cart button text** | `src/config/site.config.ts` (`STORE_CONFIG`) | Or edit layout in `src/components/store/StoreHeader.tsx`. |
| **Category Navigation Tabs & Icons** | `src/config/navigation.config.ts` (`STORE_CATEGORY_NAV`) | Swap any Lucide icon (`Pill`, `FlaskConical`, `Syringe`, etc.) or rename category labels. |
| **Home Page Hero Banner (Title, Subtitle, CTA link)** | `src/config/site.config.ts` (`STORE_CONFIG.hero`) | Component lives in `src/components/store/StoreHeroBanner.tsx`. |
| **Left Filter Panel (Labels, Checkboxes, Categories)** | `src/config/site.config.ts` (`STORE_CONFIG.filters`) & `src/components/store/StoreFilterSidebar.tsx` | Mobile filter toggle + desktop sticky sidebar are both inside `StoreFilterSidebar.tsx`. |
| **Medicine Product Card (Badge, Artwork, Price, Add to Cart)** | `src/components/store/ProductCard.tsx` & `src/components/store/MedicineArtwork.tsx` | `MedicineArtwork.tsx` draws the SVG illustrations per category (`Tablet`, `Capsule`, `Syrup`, `Suspension`, `Injection`, `Ointment`, `Saline`). |
| **Cart Drawer & Express Pickup Guide Modal** | `src/components/store/CartDrawer.tsx` & `src/components/store/HowPickupModal.tsx` | Step texts live in `src/config/site.config.ts` (`STORE_CONFIG.howPickupModal`). |
| **Footer Text & Links** | `src/config/navigation.config.ts` (`STORE_FOOTER_LINKS`) & `src/components/store/StoreFooter.tsx` | Pharmacy address/phone come dynamically from backend Settings (`GET /api/v1/store/settings`). |
| **Payment Options (bKash, Nagad, Card, Cash)** | `src/config/site.config.ts` (`PAYMENT_OPTIONS`) | Used by `src/routes/checkout.tsx`. |
| **Login / Signup Hero Text, Stats & Demo Accounts** | `src/config/site.config.ts` (`AUTH_CONFIG`) | Layout component: `src/components/shared/AuthHeroPanel.tsx`. |
| **Admin / Staff Sidebar Links, Order & Icons** | `src/config/navigation.config.ts` (`ADMIN_NAV_ITEMS`) | Sidebar component: `src/components/app/AdminSidebar.tsx`. |
| **All Frontend Route Paths** | `src/config/site.config.ts` (`SITE_ROUTES`) | Keep filenames in `src/routes/` matching these paths. |
| **Backend Server Port, MongoDB URI, JWT expiry, Business Rules** | `backend/src/config/app.config.js` | Controls `APP_CONFIG`, `DEFAULT_PHARMACY`, `BUSINESS_RULES` (`PK-` prefix, `ORD-` prefix, `INV-` prefix, expiry tiers `30/60/90`, ABC/XYZ thresholds, OCR max size). |
| **Backend API Route Prefixes** | `backend/src/config/routes.config.js` | Controls Express route mounts in `backend/src/app.js` (`/auth`, `/store`, `/orders`, `/medicines`, etc.). |
| **Seed Users, Medicines, Suppliers, Interactions** | `backend/src/seed/seedPresets.js` | Run `npm --prefix backend run seed:reset` after editing to refresh local MongoDB. |

---

## 2. Frontend Component Map (`src/`)

### Global Config (`src/config/`)
- `src/config/site.config.ts` — Route map (`SITE_ROUTES`), brand identity (`SITE_BRAND`), storefront copy (`STORE_CONFIG`), auth copy (`AUTH_CONFIG`), payment methods (`PAYMENT_OPTIONS`).
- `src/config/navigation.config.ts` — Storefront categories (`STORE_CATEGORY_NAV`), footer links (`STORE_FOOTER_LINKS`), admin sidebar menu (`ADMIN_NAV_ITEMS`).

### Shared Global Components (`src/components/shared/`)
- `BrandLogo.tsx` — `BrandLogoIcon` & `BrandLogo` used across Storefront, Admin, and Auth.
- `AuthHeroPanel.tsx` — Left emerald gradient panel shared by `/login` and `/signup`.

### Storefront Components (`src/components/store/`)
- `StorefrontShell.tsx` — Main public wrapper combining `StoreHeader`, `<main>`, `StoreFooter`, `CartDrawer`, and `HowPickupModal`.
- `StoreHeader.tsx` — Top navbar, search bar, Login/Sign up/Orders/Staff/Cart actions, and category strip.
- `StoreHeroBanner.tsx` — Home page Express Pickup banner.
- `StoreFilterSidebar.tsx` — Desktop sticky filter panel + mobile filter drawer.
- `ProductGrid.tsx` — Product count, sort dropdown, loading skeletons, API error banner, and grid layout.
- `ProductCard.tsx` — Individual product card with discount badge, Rx badge, stock indicator, artwork, and Add-to-Cart/stepper.
- `ProductDetailDialog.tsx` — Quick-view modal with FEFO earliest expiry and same-generic substitutes.
- `MedicineArtwork.tsx` — Category-specific SVG illustrations.
- `CartDrawer.tsx` — Slide-out cart drawer with DDI safety checks.
- `HowPickupModal.tsx` — 3-step pickup explanation dialog.
- `StoreFooter.tsx` — Global storefront footer.

### Admin & Staff Components (`src/components/app/`)
- `AppShell.tsx` — Verifies JWT against MongoDB (`GET /api/v1/auth/me`) and wraps staff/admin pages.
- `AdminSidebar.tsx` — Left navigation sidebar with live alert & online-order badges.
- `AdminMobileBar.tsx` — Mobile top bar for admin pages.
- `PageHeader.tsx` — Consistent eyebrow + title + action buttons header.
- `Expiry.tsx` — `ExpiryBadge` and `Stat` summary cards.
- `StockInDialog.tsx` — Batch stock-in modal.

### Pages (`src/routes/`)
- Public Storefront: `index.tsx` (`/`), `checkout.tsx` (`/checkout`), `orders.tsx` (`/orders`), `login.tsx` (`/login`), `signup.tsx` (`/signup`)
- Staff / Admin (wrapped in `AppShell`): `dashboard.tsx` (`/dashboard`), `orders-queue.tsx` (`/orders-queue`), `pos.tsx` (`/pos`), `inventory.tsx` (`/inventory`), `batches.tsx` (`/batches`), `alerts.tsx` (`/alerts`), `matrix.tsx` (`/matrix`), `forecast.tsx` (`/forecast`), `sales.tsx` (`/sales`), `sales.$id.tsx` (`/sales/:id`), `settings.tsx` (`/settings`)

---

## 3. Backend Architecture Map (`backend/src/`)

- `config/app.config.js` — `APP_CONFIG`, `DEFAULT_PHARMACY`, `BUSINESS_RULES`
- `config/routes.config.js` — `API_ROUTES` mount table
- `config/db.js` — Mongoose connection to `MONGO_URI`
- `middleware/auth.js` — JWT signing (`jti` per session), `optionalAuth`, `requireAuth`, `requireRole(...)`, `RevokedToken` verification
- `models/index.js` — All MongoDB Mongoose schemas & models
- `routes/*.routes.js` — Modular Express routers (one file per domain)
- `utils/` — Pure business logic (`fefo.js`, `analytics.js`, `clinical.js`, `inventory.js`, `dates.js`, `httpError.js`)
- `seed/seedPresets.js` & `seed/seedData.js` — Initial demo data & idempotent seeder

---

## 4. Common Live-Demo Tasks

1. **Change Theme Color (e.g., Emerald → Blue or Teal):**
   Edit `--primary`, `--primary-hover`, `--hero-from`, `--hero-via`, `--hero-to` in `src/styles.css`.
2. **Change Logo Icon or App Name:**
   Edit `SITE_BRAND.name` in `src/config/site.config.ts` and the `<svg>` inside `BrandLogoIcon` in `src/components/shared/BrandLogo.tsx`.
3. **Change a Sidebar Label or Icon:**
   Edit the corresponding item in `ADMIN_NAV_ITEMS` inside `src/config/navigation.config.ts`.
4. **Change a Category Tab Icon or Name:**
   Edit `STORE_CATEGORY_NAV` inside `src/config/navigation.config.ts`.
5. **Change Pickup Token Prefix (`PK-`) or Expiry Alert Days (`30/60/90`):**
   Edit `BUSINESS_RULES` in `backend/src/config/app.config.js` (and `src/lib/fefo.ts` for frontend preview).
6. **Reset Local MongoDB to Fresh Seed Data:**
   ```powershell
   npm --prefix backend run seed:reset
   ```
