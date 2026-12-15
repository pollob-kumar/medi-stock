import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { connectDb } from "../src/config/db.js";
import { seedDatabase } from "../src/seed/seedData.js";
import { createApp } from "../src/app.js";

let server;
let baseUrl;

async function api(method, path, { body, token } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(`${baseUrl}/api/v1${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

before(async () => {
  await connectDb(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/mediStock");
  await seedDatabase({ reset: true });
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  await seedDatabase({ reset: true });
  await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
});

describe("MediStock Express + MongoDB API", () => {
  it("reports healthy MongoDB connection and serves public storefront catalog", async () => {
    const health = await api("GET", "/health");
    assert.equal(health.status, 200);
    assert.equal(health.data.mongoState, "connected");

    const store = await api("GET", "/store/medicines?discounted=true");
    assert.equal(store.status, 200);
    assert.ok(store.data.total > 0);
    assert.ok(store.data.data.every((m) => m.discountPercent > 0));
  });

  it("allows CORS from localhost:8080 and verifies auth/me & logout revocation against MongoDB", async () => {
    const corsRes = await fetch(`${baseUrl}/api/v1/store/medicines`, {
      headers: { Origin: "http://localhost:8080" },
    });
    assert.equal(corsRes.status, 200);
    assert.equal(corsRes.headers.get("access-control-allow-origin"), "http://localhost:8080");
    const corsData = await corsRes.json();
    assert.ok(corsData.data.length >= 24);

    const loginRes = await api("POST", "/auth/login", {
      body: { email: "admin@medistock.com", password: "Password123!" },
    });
    assert.equal(loginRes.status, 200);
    const token = loginRes.data.token;

    const meOk = await api("GET", "/auth/me", { token });
    assert.equal(meOk.status, 200);
    assert.equal(meOk.data.user.email, "admin@medistock.com");

    const logoutRes = await api("POST", "/auth/logout", { token });
    assert.equal(logoutRes.status, 200);

    const meAfterLogout = await api("GET", "/auth/me", { token });
    assert.equal(meAfterLogout.status, 401);
  });

  it("supports customer signup, online paid order with FEFO reservation, tracking, and staff packing -> pickup invoice", async () => {
    const signup = await api("POST", "/auth/signup", {
      body: {
        name: "Nadia Islam",
        email: "nadia@example.com",
        phone: "01755443322",
        password: "Password123!",
      },
    });
    assert.equal(signup.status, 201);
    assert.equal(signup.data.user.role, "CUSTOMER");
    const custToken = signup.data.token;

    const beforeMed = await api("GET", "/store/medicines/m1");
    const stockBefore = beforeMed.data.totalStock;

    const orderRes = await api("POST", "/orders", {
      token: custToken,
      body: {
        customerName: "Nadia Islam",
        customerPhone: "01755443322",
        items: [{ medicineId: "m1", requestedQuantity: 10 }],
        paymentMethod: "BKASH",
        ddiWarningAcknowledged: true,
      },
    });
    assert.equal(orderRes.status, 201);
    const order = orderRes.data.order;
    assert.equal(order.orderStatus, "PENDING");
    assert.equal(order.paymentStatus, "PAID");
    assert.match(order.pickupCode, /^PK-/);

    const afterMed = await api("GET", "/store/medicines/m1");
    assert.equal(afterMed.data.totalStock, stockBefore - 10);

    const myOrders = await api("GET", "/orders/my", { token: custToken });
    assert.equal(myOrders.status, 200);
    assert.ok(myOrders.data.some((o) => o.id === order.id));

    const tracked = await api("GET", `/orders/track?q=${encodeURIComponent(order.pickupCode)}`);
    assert.equal(tracked.status, 200);
    assert.equal(tracked.data.length, 1);

    const forbidden = await api("GET", "/orders", { token: custToken });
    assert.equal(forbidden.status, 403);

    const staffLogin = await api("POST", "/auth/login", {
      body: { email: "pharmacist@medistock.com", password: "Password123!" },
    });
    assert.equal(staffLogin.status, 200);
    const staffToken = staffLogin.data.token;

    const pack = await api("PATCH", `/orders/${order.id}/status`, {
      token: staffToken,
      body: { orderStatus: "PACKING" },
    });
    assert.equal(pack.status, 200);
    assert.equal(pack.data.order.orderStatus, "PACKING");

    const ready = await api("PATCH", `/orders/${order.id}/status`, {
      token: staffToken,
      body: { orderStatus: "READY_FOR_PICKUP" },
    });
    assert.equal(ready.status, 200);
    assert.equal(ready.data.order.orderStatus, "READY_FOR_PICKUP");

    const picked = await api("PATCH", `/orders/${order.id}/status`, {
      token: staffToken,
      body: { orderStatus: "PICKED_UP" },
    });
    assert.equal(picked.status, 200);
    assert.equal(picked.data.order.orderStatus, "PICKED_UP");
    assert.ok(picked.data.order.saleId);

    const inv = await api("GET", `/sales/invoices/${picked.data.order.saleId}`, { token: staffToken });
    assert.equal(inv.status, 200);
    assert.equal(inv.data.sale.customerPhone, "01755443322");
  });

  it("restores batch stock when an online order is cancelled and serves admin analytics/dashboard/POS", async () => {
    const before = await api("GET", "/store/medicines/m5");
    const created = await api("POST", "/orders", {
      body: {
        customerName: "Cancel Test",
        customerPhone: "01711009988",
        items: [{ medicineId: "m5", requestedQuantity: 5 }],
        paymentMethod: "CASH",
      },
    });
    assert.equal(created.status, 201);

    const adminLogin = await api("POST", "/auth/login", {
      body: { email: "admin@medistock.com", password: "Password123!" },
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = adminLogin.data.token;

    const cancelled = await api("PATCH", `/orders/${created.data.order.id}/status`, {
      token: adminToken,
      body: { orderStatus: "CANCELLED" },
    });
    assert.equal(cancelled.status, 200);

    const after = await api("GET", "/store/medicines/m5");
    assert.equal(after.data.totalStock, before.data.totalStock);

    const [dash, alerts, abc, forecast, settings] = await Promise.all([
      api("GET", "/dashboard/summary", { token: adminToken }),
      api("GET", "/alerts", { token: adminToken }),
      api("GET", "/analytics/abc-xyz", { token: adminToken }),
      api("GET", "/analytics/forecast/m1", { token: adminToken }),
      api("GET", "/settings", { token: adminToken }),
    ]);

    assert.equal(dash.status, 200);
    assert.ok(dash.data.totalMedicines >= 24);
    assert.equal(alerts.status, 200);
    assert.ok(alerts.data.length > 0);
    assert.equal(abc.status, 200);
    assert.ok(abc.data.items.length >= 24);
    assert.equal(forecast.status, 200);
    assert.equal(forecast.data.daily.length, 30);
    assert.equal(settings.status, 200);
    assert.equal(settings.data.pharmacyName, "Shifa Community Pharmacy");
  });
});
