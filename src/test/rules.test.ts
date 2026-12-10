import { describe, expect, it } from "vitest";
import { canTransition, isInKitchenQueue, trackIndex } from "@/lib/order-status";
import { computeTotals } from "@/lib/pricing";
import { cartSubtotal, lineKey } from "@/lib/cart";

describe("order rules", () => {
  it("only confirmed orders enter the kitchen queue", () => {
    expect(isInKitchenQueue("pending")).toBe(false);
    expect(isInKitchenQueue("cancelled")).toBe(false);
    expect(isInKitchenQueue("confirmed")).toBe(true);
  });

  it("follows placed, confirmed, preparing, ready, served", () => {
    expect(canTransition("pending", "confirmed")).toBe(true);
    expect(canTransition("pending", "preparing")).toBe(false);
    expect(canTransition("confirmed", "preparing")).toBe(true);
    expect(canTransition("preparing", "ready")).toBe(true);
    expect(canTransition("ready", "served")).toBe(true);
    expect(canTransition("served", "completed")).toBe(true);
    expect(canTransition("completed", "cancelled")).toBe(false);
    expect(trackIndex("ready")).toBe(3);
  });
});

describe("bill totals", () => {
  it("adds tax and service charge to the subtotal", () => {
    // Paneer Butter Masala 240 + Butter Naan 50, 5% tax, no service charge
    expect(computeTotals(290, 5, 0)).toEqual({ subtotal: 290, tax: 14.5, serviceCharge: 0, total: 304.5 });
    expect(computeTotals(1000, 5, 10).total).toBe(1150);
  });
});

describe("cart", () => {
  it("keeps differently customised dishes on separate lines and totals them", () => {
    expect(lineKey("a", null, [])).not.toBe(lineKey("a", null, ["x"]));
    expect(lineKey("a", "v", ["y", "x"])).toBe(lineKey("a", "v", ["x", "y"]));
    expect(cartSubtotal([{ unitPrice: 240, quantity: 2 }, { unitPrice: 50, quantity: 3 }])).toBe(630);
  });
});
