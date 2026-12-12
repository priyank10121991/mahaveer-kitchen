export type RazorpayOrder = { id: string; status: string; amount: number; amount_paid: number; currency: string };
export type RazorpayPayment = { id: string; order_id: string; status: string; amount: number; currency: string };

export function billAmountPaise(total: number) {
  const amount = Math.round(total * 100);
  if (!Number.isSafeInteger(amount) || amount < 100) throw new Error("This bill is too small to pay online.");
  return amount;
}

export function isPaidOrder(order: RazorpayOrder, orderId: string, amount: number) {
  return order.id === orderId && order.status === "paid" && order.currency === "INR" && order.amount === amount && order.amount_paid === amount;
}

export function matchesPayment(payment: RazorpayPayment, orderId: string, amount: number, status: string) {
  return payment.order_id === orderId && payment.currency === "INR" && payment.amount === amount && payment.status === status;
}