import { describe, expect, it } from "vitest";
import { assignOrderDriver, createOrder, estimateRouteMinutes, orderTimeline, processPayment, recordOrderStatus, seed, setLocation, settlement } from "@/features/sadan/engine";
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
  it("records all six requested order stages with their exact timestamps", () => {
    const s = seed();
    const p = s.products[0]!;
    const o = createOrder(s, "C-1", [{ productId: p.id, merchantId: p.merchantId, name: p.name, price: p.price, quantity: 1, available: true }], "نقدي");
    o.date = "2026-12-08T08:00:00.000Z";
    recordOrderStatus(o, "مقبول", "2026-12-08T08:02:00.000Z");
    assignOrderDriver(o, "D-1", "2026-12-08T08:05:00.000Z");
    recordOrderStatus(o, "جاهز للاستلام", "2026-12-08T08:12:00.000Z");
    recordOrderStatus(o, "مع المندوب", "2026-12-08T08:18:00.000Z");
    recordOrderStatus(o, "تم التسليم", "2026-12-08T08:30:00.000Z");
    expect(orderTimeline(o).map((event) => [event.label, event.at])).toEqual([
      ["إنشاء الطلب", "2026-12-08T08:00:00.000Z"],
      ["قبول التاجر للطلب", "2026-12-08T08:02:00.000Z"],
      ["استلام المندوب للطلب", "2026-12-08T08:05:00.000Z"],
      ["تحديد المتجر كجاهز للاستلام", "2026-12-08T08:12:00.000Z"],
      ["استلام المندوب من المتجر", "2026-12-08T08:18:00.000Z"],
      ["تسليم الطلب للزبون", "2026-12-08T08:30:00.000Z"],
    ]);
  });
  it("estimates market-to-home travel time from their coordinates", () => {
    expect(estimateRouteMinutes({ lat: 33.425, lng: 43.298 }, { lat: 33.425, lng: 43.348 })).toBe(14);
    expect(estimateRouteMinutes({ lat: 33.425, lng: 43.298 }, { lat: 33.425, lng: 43.298 })).toBe(5);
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
