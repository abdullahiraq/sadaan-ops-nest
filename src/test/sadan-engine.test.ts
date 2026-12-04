import { describe, expect, it } from "vitest";
import { createOrder, processPayment, seed, settlement } from "@/features/sadan/engine";
describe("SADAN accounting", () => {
  it("takes commission on product sales and rounds merchant payable up to 250", () => {
    expect(settlement(100000, 4, 250)).toMatchObject({ commission: 4000, payable: 96000, rounding: 0 });
    expect(settlement(10100, 4, 250)).toMatchObject({ commission: 404, payable: 9750, rounding: 54 });
  });
  it("splits baskets into merchant invoices and keeps delivery out of platform revenue", () => {
    const s = seed();
    const items = [s.products[0]!, s.products[1]!].map((p) => ({ productId: p.id, merchantId: p.merchantId, name: p.name, price: p.price, quantity: 1, available: true }));
    const o = createOrder(s, "C-1", items, "محفظة سدن");
    expect(new Set(o.subs.map((x) => x.invoice)).size).toBe(2);
    o.driverId = "D-1"; s.orders.push(o);
    const next = processPayment(s, o.id);
    const revenue = next.entries.filter((e) => e.orderId === o.id && e.account === "إيراد سدن");
    expect(revenue.some((e) => e.type.includes("توصيل"))).toBe(false);
    expect(revenue.find((e) => e.type === "رسوم الخدمة")?.amount).toBe(500);
  });
});
