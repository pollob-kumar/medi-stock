# MediStock — Backend API Specification (v2)

Every endpoint the frontend calls is listed here. The frontend calls them through
`src/lib/api/index.ts` → `src/lib/api/client.ts`.

- **Base URL:** `${VITE_API_BASE_URL}/api/v1` — set `VITE_API_BASE_URL` (e.g. `http://localhost:5000`) to switch the app from the built-in demo server to your backend. No other frontend change is needed.
- **Database target:** Local MongoDB (`MONGO_URI=mongodb://127.0.0.1:27017/mediStock`).
- **Auth header:** `Authorization: Bearer <JWT>` on protected routes. Public storefront/auth routes (`POST /auth/login`, `POST /auth/signup`, `GET /store/*`, `POST /orders`, `GET /orders/track`, `GET /orders/:id`, `POST /clinical/check-ddi`, `GET /clinical/substitutes`) work without a token (if a Bearer token is passed to `POST /orders`, `customerId` is linked to the signed-in user).
- **Content-Type:** `application/json` (except OCR: `multipart/form-data`).
- **Errors:** non-2xx with `{ "success": false, "message": "Human readable reason" }`. The UI shows `message` in a toast. `401` signs the user out.
- **Dates:** ISO 8601. Batch dates (`expiryDate`, `mfgDate`) may be `YYYY-MM-DD`.
- **Money:** BDT numbers, 2 decimals.
- **Reference implementation:** `src/lib/mock/server.ts` implements every route below with the exact response shapes — use it as a living contract.

Roles: `ADMIN`, `PHARMACIST`, `CUSTOMER`. "Admin" = ADMIN only. "Staff" = ADMIN or PHARMACIST.

---

## Endpoint index

| # | Method | Path | Access | Used by |
|---|---|---|---|---|
| 1 | POST | /auth/login | Public | Login (Customer, Pharmacist, Admin) |
| 2 | POST | /auth/signup | Public | Customer self-registration |
| 3 | GET | /auth/me | Logged in | Session |
| 4 | POST | /auth/logout | Logged in | Sidebar / Header |
| 5 | POST | /auth/register | Admin | Settings › Staff |
| 6 | GET | /store/settings | Public | Storefront header, footer, checkout |
| 7 | GET | /store/medicines | Public | Storefront Home catalog & filters |
| 8 | GET | /store/medicines/:id | Public | Storefront product quick-view |
| 9 | POST | /orders | Public / Customer | Express pickup order & payment |
| 10 | GET | /orders/my | Logged in | Customer "My Orders" |
| 11 | GET | /orders/track | Public | Track by pickup token, order #, or phone |
| 12 | GET | /orders | Staff | Online orders packing queue |
| 13 | GET | /orders/:id | Public / Owner / Staff | Order detail & pickup slip |
| 14 | PATCH | /orders/:id/status | Staff | Update packing/pickup/cancel status |
| 15 | GET | /dashboard/summary | Staff | Overview (`/dashboard`) |
| 16 | GET | /medicines | Staff | Medicines inventory, POS search |
| 17 | GET | /medicines/:id | Staff | Medicine detail |
| 18 | POST | /medicines | Admin | Add medicine |
| 19 | PUT | /medicines/:id | Admin | Edit medicine |
| 20 | DELETE | /medicines/:id | Admin | Remove (soft delete) |
| 21 | GET | /medicines/:id/batches | Staff | Batch drill-down |
| 22 | POST | /medicines/:id/batches | Staff | Restock this medicine |
| 23 | GET | /batches | Staff | Batches page, POS batch picker |
| 24 | POST | /batches/stock-in | Staff | Receive batch |
| 25 | GET | /batches/near-expiry | Staff | Overview |
| 26 | PATCH | /batches/:id/status | Staff | Return to supplier |
| 27 | GET | /inventory/expiry-alerts | Staff | Expiry alerts (by tier) |
| 28 | GET | /alerts | Staff | Expiry watch, sidebar badge |
| 29 | PATCH | /alerts/:id/resolve | Staff | Mark handled |
| 30 | POST | /pos/allocate-batches | Staff | POS live FEFO preview |
| 31 | POST | /sales/checkout | Staff | Complete counter sale |
| 32 | GET | /sales | Staff | Invoices |
| 33 | GET | /sales/invoices/:id | Staff | Invoice / receipt print |
| 34 | GET | /sales/:id | Staff | Alias of #33 |
| 35 | POST | /clinical/check-ddi | Public / Staff | Cart & POS interaction warning |
| 36 | POST | /interactions/check | Public / Staff | Alias of #35 (SRS name) |
| 37 | GET | /clinical/interactions | Staff | Settings › rules |
| 38 | GET | /clinical/substitutes | Public / Staff | Storefront & POS generic substitutes |
| 39 | POST | /ocr/scan-prescription | Staff | POS scan prescription |
| 40 | GET | /suppliers | Staff | Stock-in, Settings |
| 41 | POST | /suppliers | Admin | Add supplier |
| 42 | PUT | /suppliers/:id | Admin | Edit supplier |
| 43 | GET | /analytics/abc-xyz | Staff | ABC–XYZ matrix |
| 44 | GET | /analytics/forecast/:medicineId | Staff | Demand chart |
| 45 | GET | /forecasts/reorder-suggestions | Staff | Reorder list |
| 46 | GET | /forecasts/evaluation-metrics | Admin | Model metrics |
| 47 | GET | /purchase-orders | Staff | PO list |
| 48 | POST | /purchase-orders | Staff | Generate PO draft |
| 49 | PATCH | /purchase-orders/:id | Admin | Mark sent |
| 50 | GET | /reports/expiry | Staff | Export expiry report (CSV) |
| 51 | GET | /settings | Staff | Sidebar, receipt, Settings |
| 52 | PUT | /settings | Admin | Save settings |
| 53 | POST | /dev/reset | — | Demo only, do not implement |

---

## Shared objects

```ts
Role          = "ADMIN" | "PHARMACIST" | "CUSTOMER"
OrderStatus   = "PENDING" | "PACKING" | "READY_FOR_PICKUP" | "PICKED_UP" | "CANCELLED"
PaymentStatus = "PAID" | "PAY_AT_PICKUP" | "REFUNDED"
PaymentMethod = "CASH" | "BKASH" | "NAGAD" | "CARD"

User      { id, name, email, role: Role, phone }
Medicine  { id, brandName, genericName, category: "Tablet"|"Capsule"|"Syrup"|"Suspension"|"Injection"|"Ointment"|"Saline",
            strength, manufacturer, reorderLevel, unitPrice /*selling MRP*/, purchasePrice, barcode, shelfLocation, isActive,
            packSize?, discountPercent?, requiresPrescription? }
MedicineWithStock = Medicine & { totalStock /*sellable units*/, batchCount, nearestExpiry: string|null }
StoreProduct {
  id, brandName, genericName, category, strength, manufacturer,
  unitPrice /*current selling price*/, mrpPrice /*original price before discount*/, discountPercent,
  packSize, requiresPrescription, totalStock, nearestExpiry: string|null
}
Batch     { id, medicineId, batchNumber, mfgDate, expiryDate, purchaseDate, supplierId, initialQuantity, currentQuantity,
            purchaseUnitPrice, sellingPrice, shelfLocation, status: "ACTIVE"|"EXHAUSTED"|"EXPIRED"|"RETURNED" }
Supplier  { id, name, contactPerson, phone, email?, address, leadTimeDays }
SaleItem  { medicineId, brandName, batchId, batchNumber, expiryDate, quantity, unitPrice, subtotal }
Sale      { id, invoiceNumber /*INV-YYYYMMDD-NNN*/, pharmacistId, pharmacistName, customerName?, customerPhone?, items: SaleItem[],
            totalAmount, vat, discount, netPayable, paymentMethod: PaymentMethod,
            prescriptionScanned, ddiWarningAcknowledged, createdAt }
OrderItem { medicineId, brandName, genericName, strength, batchId, batchNumber, expiryDate, shelfLocation,
            quantity, unitPrice, subtotal }
OnlineOrder {
  id, orderNumber /*ORD-YYYYMMDD-NNN*/, pickupCode /*PK-401*/, customerId?, customerName, customerPhone, customerEmail?,
  items: OrderItem[], totalAmount, vat, discount, netPayable,
  paymentMethod: PaymentMethod, paymentStatus: PaymentStatus, transactionId?,
  orderStatus: OrderStatus, prescriptionNote?, pickupNote?, saleId?, packedBy?,
  createdAt, updatedAt, readyAt?, pickedUpAt?
}
Alert     { id, batchId, medicineId, brandName, batchNumber, supplierId, supplierName,
            alertType: "EXPIRED"|"EXPIRY_30_DAYS"|"EXPIRY_60_DAYS"|"EXPIRY_90_DAYS"|"LOW_STOCK",
            daysRemaining, quantity, valueAtRisk, isResolved, createdAt }
Interaction { id, drugA, drugB, severity: "LOW"|"MODERATE"|"SEVERE", mechanism, clinicalRisk, recommendation }
Settings  { pharmacyName, branch, address, phone, dlNumber, vatRate /*%*/, lowStockMultiplier }
PurchaseOrder { id, poNumber, supplierId, supplierName, status: "DRAFT"|"SENT",
                items: { medicineId, brandName, quantity, unitCost }[], total, createdAt }
Paginated<T> { data: T[], total, page, limit }
```

## Business rules the backend must enforce

1. **FEFO:** sellable batches = `medicineId = X AND status = ACTIVE AND currentQuantity > 0 AND expiryDate >= today`, sorted `expiryDate ASC`. Fill the quantity from the first batch, spill the rest into the next (multi-batch split). A batch reaching 0 becomes `EXHAUSTED`. Expired batches are never sold. Run checkout and online order placement in a MongoDB transaction / atomic update.
2. **Online Order & Express Pickup Reservation:**
   - When `POST /orders` succeeds, FEFO batches are immediately decremented so online buyers never get oversold stock, and staff receive exact shelf + batch numbers to pack.
   - `paymentMethod !== "CASH"` sets `paymentStatus: "PAID"` (with `transactionId`); `"CASH"` sets `paymentStatus: "PAY_AT_PICKUP"`.
   - When staff updates status to `PICKED_UP`, set `paymentStatus: "PAID"`, `pickedUpAt`, and automatically create a linked `Sale` invoice (`INV-...`) if `saleId` is empty.
   - When staff updates status to `CANCELLED` (from `PENDING` or `PACKING`), restore each item's `quantity` back to its `Batch` (`status = "ACTIVE"` if not expired) and set `paymentStatus: "REFUNDED"` if previously `"PAID"`.
3. **Manual batch override:** if a POS line has `preferredBatchId`, take from that batch first, then FEFO for the remainder.
4. **Expiry tiers:** `< 0` EXPIRED · `0–30` EXPIRY_30_DAYS · `31–60` EXPIRY_60_DAYS · `61–90` EXPIRY_90_DAYS · `> 90` healthy.
5. **Low stock:** `totalStock <= reorderLevel × lowStockMultiplier`.
6. **DDI:** split each medicine's `genericName` on `+` into components; match each pair against interaction rules (either order). POS checkout & online order creation return `409` if interactions exist and `ddiWarningAcknowledged` is not `true`.
7. **Stock-in:** reject `expiryDate` in the past (`422`), `quantity <= 0` (`422`).
8. **ABC:** sort by annual revenue desc; cumulative share before item `< 70%` → A, `< 90%` → B, else C. **XYZ:** coefficient of variation of weekly units: `≤ 0.25` X, `≤ 0.5` Y, else Z.
9. **Reorder:** `safetyStock = ceil(1.65 × σ_daily × √leadTime)`, `reorderPoint = ceil(avgDaily × leadTime + safetyStock)`, `recommendedQty = max(0, demand30 + safetyStock − onHand)`.

---

## MongoDB Collections (`mediStock`)

Recommended collections in `mongodb://127.0.0.1:27017/mediStock`:
- `users` (`email` unique index, `passwordHash`, `role`, `phone`)
- `medicines` (`brandName`, `genericName`, `barcode`, `isActive`)
- `batches` (`medicineId`, `expiryDate`, `status`, `currentQuantity`)
- `suppliers`
- `orders` (`orderNumber` unique index, `pickupCode` unique index, `customerId`, `customerPhone`, `orderStatus`)
- `sales` (`invoiceNumber` unique index, `createdAt`)
- `interactions`
- `purchase_orders`
- `settings` (singleton pharmacy document)
- `resolved_alerts` (or `alerts` collection)

---

## 1. Authentication

### POST /auth/login
Body `{ "email": "customer@medistock.com", "password": "Password123!" }`
```json
200 { "success": true, "token": "eyJhbGciOi...", "user": { "id": "u3", "name": "Sadia Rahman", "email": "customer@medistock.com", "role": "CUSTOMER", "phone": "01711223344" } }
401 { "success": false, "message": "Invalid email or password" }
```
Frontend redirects `ADMIN` → `/dashboard`, `PHARMACIST` → `/pos`, `CUSTOMER` → `/` (or `redirect` param).

### POST /auth/signup *(Public — Customer Registration)*
Body `{ "name", "email", "phone", "password" }`
```json
201 { "success": true, "token": "eyJhbGciOi...", "user": { "id": "u1001", "name": "...", "email": "...", "role": "CUSTOMER", "phone": "..." } }
409 { "success": false, "message": "An account with this email already exists" }
422 { "success": false, "message": "Name, email, phone and password are required" }
```

### GET /auth/me
`200 { "success": true, "user": User }`

### POST /auth/logout
`200 { "success": true }` (invalidate the token server-side if you keep a denylist).

### POST /auth/register *(Admin)*
Body `{ "name", "email", "password", "role": "PHARMACIST"|"ADMIN", "phone"? }` → `201 { "success": true, "user": User }` · `403` non-admin · `409` duplicate email · `422` missing fields.

## 2. Public Storefront

### GET /store/settings *(Public)*
```json
200 { "pharmacyName": "Shifa Community Pharmacy", "branch": "Dhanmondi 27", "address": "House 41, Road 16 (old 27), Dhanmondi, Dhaka 1209", "phone": "01911-224466", "vatRate": 0 }
```

### GET /store/medicines *(Public)*
Query: `q` (brand / generic / manufacturer, case-insensitive), `category`, `manufacturer`, `minPrice`, `maxPrice`, `inStock` (`true`), `discounted` (`true`), `rx` (`true`|`false`), `sort` (`featured`|`price_asc`|`price_desc`|`name_asc`), `page` (1), `limit` (100).
`200 Paginated<StoreProduct>` (never exposes `purchasePrice`).

### GET /store/medicines/:id *(Public)*
`200 StoreProduct` · `404`

## 3. Online Orders & Express Pickup

### POST /orders *(Public or Customer)*
```json
Body {
  "customerName": "Sadia Rahman",
  "customerPhone": "01711223344",
  "customerEmail": "customer@medistock.com",
  "items": [ { "medicineId": "m1", "requestedQuantity": 10 } ],
  "paymentMethod": "BKASH",
  "transactionId": "BKS-982341",
  "prescriptionNote": "Dr. Karim Rx",
  "pickupNote": "Arriving at 5:30 PM",
  "ddiWarningAcknowledged": true
}
201 { "success": true, "order": OnlineOrder }
```
Errors: `422` missing name/phone or empty cart, `404` unknown medicine, `409` insufficient stock or unacknowledged DDI.

### GET /orders/my *(Logged in)*
Returns `200 OnlineOrder[]` matching `customerId`, `customerEmail`, or `customerPhone`, newest first.

### GET /orders/track *(Public)*
Query: `q` (exact match on `orderNumber`, `pickupCode`, or normalized `customerPhone`, case-insensitive).
`200 OnlineOrder[]`

### GET /orders *(Staff: Admin, Pharmacist)*
Query: `status` (`OrderStatus`), `q` (orderNumber / pickupCode / customerName / phone).
`200 OnlineOrder[]` newest first · `403` if Customer.

### GET /orders/:id *(Public / Owner / Staff)*
`:id` = `id`, `orderNumber`, or `pickupCode`.
`200 { "order": OnlineOrder, "pharmacy": Settings }` · `404`

### PATCH /orders/:id/status *(Staff: Admin, Pharmacist)*
Body `{ "orderStatus": "PACKING" | "READY_FOR_PICKUP" | "PICKED_UP" | "CANCELLED" }`
`200 { "success": true, "order": OnlineOrder }` · `403` if Customer · `404` · `422` invalid status.

## 4. Dashboard *(Staff)*

### GET /dashboard/summary
```json
{
  "inventoryValue": 27691.40, "valueAtRisk": 6881.20, "lowStockCount": 5, "totalMedicines": 24,
  "todaySales": 630.00, "todayInvoices": 3,
  "expiryRadar": { "EXPIRED": { "count": 2, "value": 273 }, "D30": { "count": 5, "value": 1934 }, "D60": { "count": 4, "value": 1486 }, "D90": { "count": 4, "value": 3461 } },
  "salesTrend": [ { "date": "2026-11-18", "revenue": 820.5, "invoices": 2 } ],
  "topSelling": [ { "brandName": "Ace Plus", "units": 64 } ]
}
```
`inventoryValue` / `valueAtRisk` use purchase cost; `valueAtRisk` = active batches expiring in 0–90 days; `salesTrend` = last 7 days incl. today.

## 5. Medicines *(Staff)*

### GET /medicines
Query: `q` (brand / generic / barcode, contains, case-insensitive), `category`, `manufacturer`, `stock` = `low` | `out`, `page` (1), `limit` (100).
`200 Paginated<MedicineWithStock>`

### GET /medicines/:id
`200 MedicineWithStock & { batches: Batch[] }` · `404`

### POST /medicines *(Admin)*
Body: `Partial<Medicine>` (required `brandName`, `genericName`) → `201 MedicineWithStock` · `422`

### PUT /medicines/:id *(Admin)*
Body: any Medicine fields → `200 MedicineWithStock`

### DELETE /medicines/:id *(Admin)*
Soft delete (`isActive=false`) → `200 { "success": true }`

### GET /medicines/:id/batches
`200 Batch[]` sorted by `expiryDate ASC`.

### POST /medicines/:id/batches
Same body as `/batches/stock-in` without `medicineId`. → `201 Batch`

## 6. Batches *(Staff)*

### GET /batches
Query: `expiry` = `EXPIRED|D30|D60|D90|HEALTHY`, `status`, `medicineId`. → `200 Batch[]` sorted `expiryDate ASC`.

### POST /batches/stock-in
```json
{ "medicineId": "m1", "batchNumber": "BX-2026-90", "mfgDate": "2026-05-01", "expiryDate": "2028-04-30",
  "supplierId": "s2", "quantity": 100, "purchaseUnitPrice": 2.0, "sellingPrice": 2.5, "shelfLocation": "R1-S1" }
```
`201 Batch` (status `ACTIVE`, `initialQuantity = currentQuantity = quantity`). `purchaseUnitPrice` / `sellingPrice` / `shelfLocation` default to the medicine's values. `404` unknown medicine, `422` validation.

### GET /batches/near-expiry
Query `days` (default 90). → `200 Batch[]` active, qty > 0, expiring within `days`.

### PATCH /batches/:id/status
Body `{ "status": "RETURNED" }` → `200 Batch`. Returned batches drop out of stock and alerts.

### GET /inventory/expiry-alerts
Query `tier` = an expiry `alertType`. → `200 Alert[]` (no LOW_STOCK).

## 7. Alerts *(Staff)*

### GET /alerts
Query: `type` (alertType), `resolved` (`true|false`). → `200 Alert[]` sorted by `daysRemaining ASC`. Alert ids are stable: `al-<batchId>` for expiry, `al-low-<medicineId>` for low stock. Generate them with a daily cron or compute on read.

### PATCH /alerts/:id/resolve
`200 { "success": true, "id": "al-b12" }`

## 8. POS & sales *(Staff)*

### POST /pos/allocate-batches
Preview only, no stock change. Called on every cart change.
```json
Body { "items": [ { "medicineId": "m1", "requestedQuantity": 150 }, { "medicineId": "m5", "requestedQuantity": 10, "preferredBatchId": "b11" } ] }
200  { "allocations": [ { "medicineId": "m1", "requestedQuantity": 150, "shortfall": 0,
         "allocated": [ { "batchId": "b1", "batchNumber": "BX-2024A10", "expiryDate": "2026-12-16", "daysToExpiry": 22, "quantity": 140 },
                        { "batchId": "b2", "batchNumber": "BX-2025B17", "expiryDate": "2027-04-18", "daysToExpiry": 145, "quantity": 10 } ] } ] }
```

### POST /sales/checkout
```json
{ "customerName": "Rahim Uddin", "customerPhone": "01711223344",
  "items": [ { "medicineId": "m11", "requestedQuantity": 10 }, { "medicineId": "m12", "requestedQuantity": 1, "preferredBatchId": "b21" } ],
  "discount": 5, "paymentMethod": "BKASH", "prescriptionScanned": true, "ddiWarningAcknowledged": true }
```
`201 { "success": true, "sale": Sale }` — one SaleItem per batch slice. `vat = totalAmount × vatRate/100`; `netPayable = totalAmount + vat − discount`. Errors: `422` empty cart, `404` unknown medicine, `409` insufficient stock (`"Insufficient stock for Seclo 20 (short by 3)"`), `409` unacknowledged interaction.

### GET /sales
Query: `q` (invoice no., customer name, phone), `paymentMethod`, `from`, `to` (YYYY-MM-DD). → `200 Paginated<Sale>` newest first.

### GET /sales/invoices/:id  (alias GET /sales/:id)
`:id` = sale id or invoice number. → `200 { "sale": Sale, "pharmacy": Settings }` (pharmacy prints in the receipt header).

## 9. Clinical safety

### POST /clinical/check-ddi  (alias POST /interactions/check, Public / Staff)
```json
Body { "medicineIds": ["m11", "m12"] }
200  { "hasInteractions": true, "alerts": [ { "id": "i2", "drugA": "Ciprofloxacin", "drugB": "Aluminium Hydroxide", "severity": "MODERATE",
        "mechanism": "Polyvalent cations chelate ciprofloxacin...", "clinicalRisk": "Antibiotic treatment failure.",
        "recommendation": "Take ciprofloxacin 2 h before or 6 h after the antacid.", "medicineA": "Ciprocin 500", "medicineB": "Entacyd Plus" } ] }
```

### GET /clinical/interactions *(Staff)*
`200 Interaction[]`

### GET /clinical/substitutes *(Public / Staff)*
Query: `medicineId` **or** `genericName` + `strength`.
```json
200 { "source": MedicineWithStock, "genericName": "Paracetamol + Caffeine", "strength": "500mg+65mg",
      "substitutes": [ { ...MedicineWithStock, "priceDiff": -0.10 } ] }
```
Same generic and strength, in stock, excluding the source, sorted by price asc.

## 10. Prescription OCR *(Staff)*

### POST /ocr/scan-prescription
`multipart/form-data`, field `prescription_image` (JPG/PNG ≤ 5 MB).
```json
200 { "success": true, "detectedMedicines": [ { "extractedText": "Tab. Napa Extra 1+0+1", "matchedMedicineId": "m1", "brandName": "Napa Extra",
       "genericName": "Paracetamol + Caffeine", "confidence": 0.94, "inStock": true, "availableQuantity": 1640 } ] }
```
`413` file too large, `415` wrong type.

## 11. Suppliers *(Staff)*

- **GET /suppliers** → `200 Supplier[]`
- **POST /suppliers** *(Admin)* body `{ name*, contactPerson, phone, email, address, leadTimeDays }` → `201 Supplier`
- **PUT /suppliers/:id** *(Admin)* → `200 Supplier`

## 12. Analytics & forecasting *(Staff)*

### GET /analytics/abc-xyz
Query `segment` (e.g. `AX`) optional.
```json
200 { "matrix": { "AX": 3, "AY": 2, "CZ": 4 },
      "items": [ { "medicineId": "m4", "brandName": "Napa 500", "genericName": "Paracetamol", "annualUnits": 20500, "annualRevenue": 24600,
                   "cv": 0.18, "abc": "A", "xyz": "X", "segment": "AX", "stock": 1300 } ] }
```
Based on the last 180 days of sales, annualised.

### GET /analytics/forecast/:medicineId
```json
200 { "medicineId": "m1", "brandName": "Napa Extra", "model": "Seasonal-trend baseline (RF-ready)",
      "history": [ { "month": "Jun", "units": 1450 } ],
      "daily": [ { "date": "2026-11-25", "predicted": 52.3, "lower": 44.1, "upper": 60.5 } ],
      "leadTimeDays": 4, "supplierId": "s2", "onHand": 1640, "avgDaily": 52.1,
      "safetyStock": 25, "reorderPoint": 234, "demand30": 1563, "recommendedQty": 0, "daysOfCover": 31 }
```
`history` = 6 monthly buckets; `daily` = next 30 days with 80% band.

### GET /forecasts/reorder-suggestions
`200` array of the forecast object without `history`/`daily`, only items with `recommendedQty > 0`, sorted by `daysOfCover ASC`.

### GET /forecasts/evaluation-metrics *(Admin)*
`200 { "baseline": { "model": "Moving average (28d)", "MAE": 4.82, "RMSE": 6.91, "MAPE": 18.4 }, "candidate": { "model": "Random Forest", ... }, "evaluatedOn": "Last 60 days hold-out" }`

## 13. Purchase orders *(Staff)*

- **GET /purchase-orders** → `200 PurchaseOrder[]` newest first.
- **POST /purchase-orders** body `{ "items": [ { "medicineId": "m5", "quantity": 120 } ], "supplierId"? }` → `201 { "success": true, "purchaseOrders": PurchaseOrder[] }` — items are grouped into one DRAFT per supplier (from the medicine's latest batch supplier) unless `supplierId` is given. `unitCost` = medicine `purchasePrice`.
- **PATCH /purchase-orders/:id** *(Admin)* body `{ "status": "SENT" }` → `200 PurchaseOrder`

## 14. Reports & settings *(Staff)*

- **GET /reports/expiry?days=90** → `200 Alert[]` (expiry alerts with `daysRemaining <= days`, including expired). Frontend exports it as CSV.
- **GET /settings** → `200 Settings`
- **PUT /settings** *(Admin)* body `Partial<Settings>` → `200 Settings`

---

## Adding a new feature
1. Add the call in `src/lib/api/index.ts`.
2. Add the mock route in `src/lib/mock/server.ts` (same method + path).
3. Add a row to the index table and a section above.
