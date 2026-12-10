const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Mirrors the totals the backend calculates when an order is placed (the backend's figures are final). */
export function computeTotals(subtotal: number, taxPercent: number, serviceChargePercent: number) {
  const tax = round2((subtotal * taxPercent) / 100);
  const serviceCharge = round2((subtotal * serviceChargePercent) / 100);
  return { subtotal: round2(subtotal), tax, serviceCharge, total: round2(subtotal + tax + serviceCharge) };
}
