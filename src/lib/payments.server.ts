import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { billAmountPaise, isPaidOrder, matchesPayment, type RazorpayOrder, type RazorpayPayment } from "./payment-rules";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/razorpay";

export function razorpayConfigured() {
  return Boolean(process.env["LOVABLE_API_KEY"] && process.env["RAZORPAY_CONNECTION_KEY"] && process.env["RAZORPAY_CONNECTION_KEY_ID"]);
}

export function razorpayMode() {
  return process.env["RAZORPAY_CONNECTION_KEY_ID"]?.startsWith("rzp_live_") ? "live" : "test";
}

async function razorpay<T>(path: string, body?: object, signal = AbortSignal.timeout(4000)): Promise<T> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const connectionKey = process.env["RAZORPAY_CONNECTION_KEY"];
  if (!lovableKey || !connectionKey) throw new Error("Razorpay is not connected.");
  const response = await fetch(`${GATEWAY_URL}/${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": connectionKey, "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal,
  });
  if (!response.ok) {
    const errorBody = await response.text();
    console.error(`Razorpay request failed [${response.status}]: ${errorBody}`);
    throw new Error(`Razorpay request failed [${response.status}]: ${errorBody}`);
  }
  return response.json() as Promise<T>;
}

export type OnlinePaymentStart =
  | { configured: false }
  | { configured: true; alreadyPaid: true }
  | { configured: true; alreadyPaid: false; keyId: string; orderId: string; amount: number; currency: string };

async function findBill(billToken: string) {
  const { data, error } = await supabaseAdmin.from("bills").select("id, bill_number, total, payment_status").eq("public_token", billToken).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Bill not found.");
  return data;
}

async function markPaid(billId: string, orderId: string, paymentId: string) {
  const { error } = await supabaseAdmin.rpc("_mark_bill_paid", {
    _bill_id: billId, _method: "online", _provider: "razorpay", _provider_order_id: orderId,
    _provider_payment_id: paymentId, _actor: "Online payment",
  });
  if (error) throw new Error("Payment received, but we couldn't update the bill. Please show this screen to our staff.");
  // The paid bill queues the guest's feedback message; a WhatsApp problem must not affect the payment.
  try {
    const { dispatchWhatsApp } = await import("./whatsapp.server");
    await dispatchWhatsApp(3);
  } catch (e) {
    console.error("WhatsApp feedback message could not be sent", e);
  }
}

// The event/Checkout response is only a hint. Razorpay's stored order is the proof.
async function confirmStoredOrder(bill: Awaited<ReturnType<typeof findBill>>, orderId: string) {
  if (bill.payment_status === "paid") return { ok: true };
  if (bill.payment_status === "refunded") return { ok: false };
  const amount = billAmountPaise(Number(bill.total));
  const signal = AbortSignal.timeout(3500);
  const order = await razorpay<RazorpayOrder>(`orders/${encodeURIComponent(orderId)}`, undefined, signal);
  const payments = await razorpay<{ items: RazorpayPayment[] }>(`orders/${encodeURIComponent(orderId)}/payments`, undefined, signal);
  if (isPaidOrder(order, orderId, amount)) {
    const captured = payments.items.find((p) => matchesPayment(p, orderId, amount, "captured"));
    if (!captured) return { ok: false };
    await markPaid(bill.id, orderId, captured.id);
    return { ok: true };
  }
  if (order.id === orderId && order.status === "attempted" && order.amount === amount && order.currency === "INR") {
    const authorized = payments.items.find((p) => matchesPayment(p, orderId, amount, "authorized"));
    if (authorized) {
      const captured = await razorpay<RazorpayPayment>(`payments/${encodeURIComponent(authorized.id)}/capture`, { amount, currency: "INR" }, signal);
      if (matchesPayment(captured, orderId, amount, "captured")) {
        await markPaid(bill.id, orderId, captured.id);
        return { ok: true };
      }
    }
  }
  return { ok: false };
}

export async function startRazorpayPayment(billToken: string): Promise<OnlinePaymentStart> {
  if (!razorpayConfigured()) return { configured: false };
  const bill = await findBill(billToken);
  if (bill.payment_status === "paid" || bill.payment_status === "refunded") return { configured: true, alreadyPaid: true };
  const { data: settings, error: settingsError } = await supabaseAdmin.from("restaurant_settings").select("online_payment_enabled").eq("id", 1).single();
  if (settingsError) throw new Error(settingsError.message);
  if (!settings?.online_payment_enabled) throw new Error("Online payment is not available right now.");
  const amount = billAmountPaise(Number(bill.total));
  const { data: open, error: lookupError } = await supabaseAdmin.from("payment_transactions").select("provider_order_id, amount").eq("bill_id", bill.id).eq("provider", "razorpay").eq("status", "created").order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (lookupError) throw new Error(lookupError.message);
  let orderId = open && Number(open.amount) === Number(bill.total) ? open.provider_order_id : null;
  if (orderId && (await confirmStoredOrder(bill, orderId)).ok) return { configured: true, alreadyPaid: true };
  if (!orderId) {
    const order = await razorpay<RazorpayOrder>("orders", { amount, currency: "INR", receipt: `bill_${bill.bill_number}`, notes: { bill_id: bill.id } });
    if (!order.id || order.amount !== amount || order.currency !== "INR") throw new Error("Razorpay returned an invalid payment order.");
    orderId = order.id;
    const { error } = await supabaseAdmin.from("payment_transactions").insert({ bill_id: bill.id, provider: "razorpay", provider_order_id: orderId, amount: bill.total });
    if (error) throw new Error("We couldn't save the payment order. Please try again.");
  }
  const { error } = await supabaseAdmin.from("bills").update({ payment_method: "online", payment_status: "pending" }).eq("id", bill.id).in("payment_status", ["unpaid", "pending", "failed"]);
  if (error) throw new Error(error.message);
  const keyId = process.env["RAZORPAY_CONNECTION_KEY_ID"];
  if (!keyId) throw new Error("Razorpay is not connected.");
  return { configured: true, alreadyPaid: false, keyId, orderId, amount, currency: "INR" };
}

export async function verifyRazorpayPayment(input: { billToken: string }) {
  if (!razorpayConfigured()) throw new Error("Online payment is not set up.");
  const bill = await findBill(input.billToken);
  if (bill.payment_status === "paid") return { ok: true };
  if (bill.payment_status === "refunded") return { ok: false };
  const { data: txn, error } = await supabaseAdmin.from("payment_transactions").select("provider_order_id").eq("bill_id", bill.id).eq("provider", "razorpay").eq("status", "created").order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error(error.message);
  if (!txn?.provider_order_id) return { ok: false };
  return confirmStoredOrder(bill, txn.provider_order_id);
}

export async function handleRazorpayWebhook(event: unknown) {
  const { razorpayEventSchema } = await import("./payments.schemas");
  const parsed = razorpayEventSchema.safeParse(event);
  if (!parsed.success) throw new Error("Invalid Razorpay event.");
  const orderId = parsed.data.payload?.payment?.entity?.order_id ?? parsed.data.payload?.order?.entity?.id;
  if (!orderId) return;
  const { data: txn, error } = await supabaseAdmin.from("payment_transactions").select("bill_id").eq("provider", "razorpay").eq("provider_order_id", orderId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!txn) return;
  const { data: bill, error: billError } = await supabaseAdmin.from("bills").select("id, bill_number, total, payment_status").eq("id", txn.bill_id).single();
  if (billError || !bill) throw new Error("Bill lookup failed.");
  await confirmStoredOrder(bill, orderId);
}
