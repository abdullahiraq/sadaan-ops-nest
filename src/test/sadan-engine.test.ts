import { describe, expect, it } from "vitest";
import { createOrder, processPayment, seed, setLocation, settlement } from "@/features/sadan/engine";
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
  it("moves a merchant to a clicked map position and rejects impossible coordinates", () => {
    const s = seed();
    const moved = setLocation(s, "merchants", "M-1", 33.4215, 43.3082);
    expect(moved.merchants.find((m) => m.id === "M-1")).toMatchObject({ lat: 33.4215, lng: 43.3082 });
    expect(s.merchants.find((m) => m.id === "M-1")).not.toMatchObject({ lat: 33.4215, lng: 43.3082 });
    expect(() => setLocation(s, "merchants", "M-1", 95, 43.3)).toThrow("خط العرض غير صالح");
    expect(() => setLocation(s, "merchants", "M-1", 33.4, 190)).toThrow("خط الطول غير صالح");
    expect(() => setLocation(s, "merchants", "M-99", 33.4, 43.3)).toThrow("السجل غير موجود على الخريطة");
  });
});
