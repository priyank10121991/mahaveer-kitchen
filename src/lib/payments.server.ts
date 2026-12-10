import { supabaseAdmin } from "@/integrations/supabase/client.server";

// Razorpay integration. Keys live in project secrets (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET,
// RAZORPAY_WEBHOOK_SECRET). A bill is only marked paid after a signature is verified here.

export async function hmacHex(secret: string, message: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export type OnlinePaymentStart =
  | { configured: false }
  | { configured: true; alreadyPaid: true }
  | { configured: true; alreadyPaid: false; keyId: string; orderId: string; amount: number; currency: string };

export async function startRazorpayPayment(billToken: string, keyId: string, keySecret: string): Promise<OnlinePaymentStart> {
  const { data: bill } = await supabaseAdmin.from("bills").select("id, bill_number, total, payment_status").eq("public_token", billToken).maybeSingle();
  if (!bill) throw new Error("Bill not found.");
  if (bill.payment_status === "paid" || bill.payment_status === "refunded") return { configured: true, alreadyPaid: true };
  const { data: settings } = await supabaseAdmin.from("restaurant_settings").select("online_payment_enabled").eq("id", 1).single();
  if (!settings?.online_payment_enabled) throw new Error("Online payment is not available right now.");

  const amount = Math.round(Number(bill.total) * 100);
  if (amount < 100) throw new Error("This bill is too small to pay online.");

  const { data: open } = await supabaseAdmin
    .from("payment_transactions")
    .select("provider_order_id, amount")
    .eq("bill_id", bill.id)
    .eq("provider", "razorpay")
    .eq("status", "created")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let orderId = open && Number(open.amount) === Number(bill.total) ? open.provider_order_id : null;
  if (!orderId) {
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { Authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}`, "Content-Type": "application/json" },
      body: JSON.stringify({ amount, currency: "INR", receipt: `bill_${bill.bill_number}`, notes: { bill_id: bill.id } }),
    });
    if (!res.ok) {
      console.error("Razorpay order creation failed", res.status, await res.text());
      throw new Error("We couldn't start the online payment. Please try again or pay by cash.");
    }
    const order = (await res.json()) as { id: string };
    orderId = order.id;
    const { error } = await supabaseAdmin.from("payment_transactions").insert({ bill_id: bill.id, provider: "razorpay", provider_order_id: orderId, amount: bill.total });
    if (error) throw new Error("We couldn't start the online payment. Please try again.");
  }
  await supabaseAdmin.from("bills").update({ payment_method: "online", payment_status: "pending" }).eq("id", bill.id).in("payment_status", ["unpaid", "pending", "failed"]);
  return { configured: true, alreadyPaid: false, keyId, orderId, amount, currency: "INR" };
}

async function markPaid(billId: string, orderId: string, paymentId: string) {
  const { error } = await supabaseAdmin.rpc("_mark_bill_paid", {
    _bill_id: billId,
    _method: "online",
    _provider: "razorpay",
    _provider_order_id: orderId,
    _provider_payment_id: paymentId,
    _actor: "Online payment",
  });
  if (error) {
    console.error("mark paid failed", error.message);
    throw new Error("Payment received, but we couldn't update the bill. Please show this screen to our staff.");
  }
}

export async function verifyRazorpayPayment(input: { billToken: string; orderId: string; paymentId: string; signature: string }, keySecret: string) {
  const expected = await hmacHex(keySecret, `${input.orderId}|${input.paymentId}`);
  if (!safeEqual(expected, input.signature)) throw new Error("This payment could not be verified.");
  const { data: bill } = await supabaseAdmin.from("bills").select("id").eq("public_token", input.billToken).maybeSingle();
  if (!bill) throw new Error("Bill not found.");
  const { data: txn } = await supabaseAdmin.from("payment_transactions").select("id").eq("bill_id", bill.id).eq("provider_order_id", input.orderId).maybeSingle();
  if (!txn) throw new Error("This payment does not belong to this bill.");
  await markPaid(bill.id, input.orderId, input.paymentId);
  return { ok: true };
}

type RazorpayEvent = { event?: string; payload?: { payment?: { entity?: { id?: string; order_id?: string } } } };

export async function handleRazorpayWebhook(event: RazorpayEvent) {
  const payment = event.payload?.payment?.entity;
  if (!payment?.order_id || !payment.id) return;
  const { data: txn } = await supabaseAdmin.from("payment_transactions").select("id, bill_id, status").eq("provider", "razorpay").eq("provider_order_id", payment.order_id).maybeSingle();
  if (!txn) return;
  if (event.event === "payment.captured" || event.event === "order.paid") {
    await markPaid(txn.bill_id, payment.order_id, payment.id);
  } else if (event.event === "payment.failed" && txn.status === "created") {
    await supabaseAdmin.from("payment_transactions").update({ status: "failed", note: `Failed payment ${payment.id}` }).eq("id", txn.id);
    await supabaseAdmin.from("bills").update({ payment_status: "failed" }).eq("id", txn.bill_id).eq("payment_status", "pending");
  }
}
