import { beforeEach, describe, expect, it } from "vitest";
import { mockHandle } from "@/lib/mock/server";
import { resetDb } from "@/lib/mock/db";

describe("Storefront, Customer Auth & Express Pickup Orders", () => {
  beforeEach(() => {
    resetDb();
  });

  it("lists public storefront medicines without authentication and supports filters", async () => {
    const all = await mockHandle("GET", "/api/v1/store/medicines", undefined, null);
    expect(all.status).toBe(200);
    const body = all.body as { data: { brandName: string; discountPercent: number; category: string }[]; total: number };
    expect(body.total).toBeGreaterThan(20);

    const disc = await mockHandle("GET", "/api/v1/store/medicines?discounted=true", undefined, null);
    const discBody = disc.body as { data: { discountPercent: number }[] };
    expect(discBody.data.length).toBeGreaterThan(0);
    expect(discBody.data.every((m) => m.discountPercent > 0)).toBe(true);
  });

  it("allows customer signup, direct paid order with FEFO reservation, and staff packing to pickup", async () => {
    // 1. Customer signs up
    const signup = await mockHandle(
      "POST",
      "/api/v1/auth/signup",
      { name: "Arif Ahmed", email: "arif@example.com", phone: "01799887766", password: "Secret123!" },
      null,
    );
    expect(signup.status).toBe(201);
    const { token: custToken, user: custUser } = signup.body as { token: string; user: { role: string } };
    expect(custUser.role).toBe("CUSTOMER");

    // 2. Customer places paid bKash order for m1 (10 units)
    const beforeMed = await mockHandle("GET", "/api/v1/store/medicines/m1", undefined, null);
    const beforeStock = (beforeMed.body as { totalStock: number }).totalStock;

    const orderRes = await mockHandle(
      "POST",
      "/api/v1/orders",
      {
        customerName: "Arif Ahmed",
        customerPhone: "01799887766",
        items: [{ medicineId: "m1", requestedQuantity: 10 }],
        paymentMethod: "BKASH",
        ddiWarningAcknowledged: true,
      },
      custToken,
    );
    expect(orderRes.status).toBe(201);
    const { order } = orderRes.body as {
      order: { id: string; pickupCode: string; orderStatus: string; paymentStatus: string; items: { batchId: string }[] };
    };
    expect(order.orderStatus).toBe("PENDING");
    expect(order.paymentStatus).toBe("PAID");
    expect(order.pickupCode).toMatch(/^PK-/);

    // Stock reserved immediately
    const afterMed = await mockHandle("GET", "/api/v1/store/medicines/m1", undefined, null);
    expect((afterMed.body as { totalStock: number }).totalStock).toBe(beforeStock - 10);

    // 3. Customer can see their order via /orders/my
    const myRes = await mockHandle("GET", "/api/v1/orders/my", undefined, custToken);
    expect(myRes.status).toBe(200);
    expect((myRes.body as { id: string }[]).some((o) => o.id === order.id)).toBe(true);

    // 4. Customer cannot access staff /orders queue
    const forbidden = await mockHandle("GET", "/api/v1/orders", undefined, custToken);
    expect(forbidden.status).toBe(403);

    // 5. Pharmacist logs in, packs, marks ready, and completes pickup -> creates Sale invoice
    const staffLogin = await mockHandle(
      "POST",
      "/api/v1/auth/login",
      { email: "pharmacist@medistock.com", password: "Password123!" },
      null,
    );
    const staffToken = (staffLogin.body as { token: string }).token;

    const pack = await mockHandle("PATCH", `/api/v1/orders/${order.id}/status`, { orderStatus: "PACKING" }, staffToken);
    expect(pack.status).toBe(200);
    const ready = await mockHandle("PATCH", `/api/v1/orders/${order.id}/status`, { orderStatus: "READY_FOR_PICKUP" }, staffToken);
    expect(ready.status).toBe(200);
    const picked = await mockHandle("PATCH", `/api/v1/orders/${order.id}/status`, { orderStatus: "PICKED_UP" }, staffToken);
    expect(picked.status).toBe(200);
    const finalOrder = (picked.body as { order: { orderStatus: string; saleId?: string } }).order;
    expect(finalOrder.orderStatus).toBe("PICKED_UP");
    expect(finalOrder.saleId).toBeTruthy();
  });

  it("restores reserved batch stock when a pending order is cancelled", async () => {
    const before = (await mockHandle("GET", "/api/v1/store/medicines/m5", undefined, null)).body as { totalStock: number };
    const created = await mockHandle(
      "POST",
      "/api/v1/orders",
      { customerName: "Test", customerPhone: "01700000000", items: [{ medicineId: "m5", requestedQuantity: 5 }], paymentMethod: "CASH" },
      null,
    );
    const orderId = (created.body as { order: { id: string } }).order.id;
    const staffToken = ((await mockHandle("POST", "/api/v1/auth/login", { email: "admin@medistock.com", password: "Password123!" }, null)).body as { token: string }).token;

    await mockHandle("PATCH", `/api/v1/orders/${orderId}/status`, { orderStatus: "CANCELLED" }, staffToken);
    const after = (await mockHandle("GET", "/api/v1/store/medicines/m5", undefined, null)).body as { totalStock: number };
    expect(after.totalStock).toBe(before.totalStock);
  });
});
