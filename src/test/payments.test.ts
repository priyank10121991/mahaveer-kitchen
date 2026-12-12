import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { billAmountPaise, isPaidOrder, matchesPayment } from "@/lib/payment-rules";
import { razorpayEventSchema } from "@/lib/payments.schemas";

const state = vi.hoisted(() => ({ status: "pending", rpc: vi.fn(), from: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: state.from, rpc: state.rpc } }));
import { handleRazorpayWebhook, startRazorpayPayment, verifyRazorpayPayment } from "@/lib/payments.server";

beforeEach(() => {
  vi.stubEnv("LOVABLE_API_KEY", "test-internal-key");
  vi.stubEnv("RAZORPAY_CONNECTION_KEY", "test-connection");
  vi.stubEnv("RAZORPAY_CONNECTION_KEY_ID", "rzp_test_example");
  state.status = "pending";
  state.rpc.mockReset().mockResolvedValue({ error: null });
  state.from.mockImplementation((table: string) => {
    const data = table === "bills" ? { id: "bill-id", bill_number: 123, total: 304.5, payment_status: state.status }
      : table === "restaurant_settings" ? { online_payment_enabled: true }
      : { bill_id: "bill-id", provider_order_id: "order_example", amount: 304.5 };
    const chain: Record<string, unknown> = {};
    for (const method of ["select", "eq", "order", "limit", "update", "in"]) chain[method] = vi.fn(() => chain);
    chain["single"] = vi.fn(async () => ({ data, error: null }));
    chain["maybeSingle"] = vi.fn(async () => ({ data, error: null }));
    chain["then"] = (resolve: (v: unknown) => unknown) => Promise.resolve({ data, error: null }).then(resolve);
    return chain;
  });
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

function provider(status: string, amount = 30450, amountPaid = 30450, paymentStatus = "captured") {
  const fetchMock = vi.fn(async (url: string) => Response.json(url.endsWith("/payments")
    ? { items: [{ id: "pay_example", order_id: "order_example", status: paymentStatus, amount, currency: "INR" }] }
    : { id: "order_example", status, amount, amount_paid: amountPaid, currency: "INR" }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("Razorpay bill rules", () => {
  it("charges the stored ₹304.50 total as 30450 paise", () => { expect(billAmountPaise(304.5)).toBe(30450); });
  it("rejects payments below ₹1", () => { expect(() => billAmountPaise(0.99)).toThrow(); });
  it("requires the exact order, full paid amount and INR", () => {
    const order = { id: "order_example", status: "paid", amount: 30450, amount_paid: 30450, currency: "INR" };
    expect(isPaidOrder(order, "order_example", 30450)).toBe(true);
    expect(isPaidOrder({ ...order, amount_paid: 30000 }, "order_example", 30450)).toBe(false);
    expect(isPaidOrder({ ...order, currency: "USD" }, "order_example", 30450)).toBe(false);
    expect(isPaidOrder(order, "order_other", 30450)).toBe(false);
  });
  it("never settles an unpaid provider order", async () => {
    provider("created", 30450, 0, "created");
    expect(await verifyRazorpayPayment({ billToken: "a".repeat(32) })).toEqual({ ok: false });
    expect(state.rpc).not.toHaveBeenCalled();
  });
  it("settles only after Razorpay confirms the stored order", async () => {
    provider("paid");
    expect(await verifyRazorpayPayment({ billToken: "a".repeat(32) })).toEqual({ ok: true });
    expect(state.rpc).toHaveBeenCalledWith("_mark_bill_paid", expect.objectContaining({ _bill_id: "bill-id", _provider_order_id: "order_example", _provider_payment_id: "pay_example" }));
  });
  it("rejects a provider amount that differs from the bill", async () => {
    provider("paid", 30000, 30000);
    expect(await verifyRazorpayPayment({ billToken: "a".repeat(32) })).toEqual({ ok: false });
    expect(state.rpc).not.toHaveBeenCalled();
  });
  it("does not settle an already-paid bill twice", async () => {
    state.status = "paid";
    const fetchMock = provider("paid");
    expect(await verifyRazorpayPayment({ billToken: "a".repeat(32) })).toEqual({ ok: true });
    expect(state.rpc).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("never moves a refunded bill back to paid", async () => {
    state.status = "refunded";
    const fetchMock = provider("paid");
    expect(await verifyRazorpayPayment({ billToken: "a".repeat(32) })).toEqual({ ok: false });
    expect(state.rpc).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("reuses an unpaid Razorpay order on checkout retry", async () => {
    const fetchMock = provider("created", 30450, 0, "created");
    expect(await startRazorpayPayment("a".repeat(32))).toEqual({ configured: true, alreadyPaid: false, keyId: "rzp_test_example", orderId: "order_example", amount: 30450, currency: "INR" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
  it("captures authorized payments only for the stored order and total", async () => {
    const fetchMock = provider("attempted", 30450, 0, "authorized");
    fetchMock.mockImplementation(async (url: string) => Response.json(url.endsWith("/capture")
      ? { id: "pay_example", order_id: "order_example", status: "captured", amount: 30450, currency: "INR" }
      : url.endsWith("/payments") ? { items: [{ id: "pay_example", order_id: "order_example", status: "authorized", amount: 30450, currency: "INR" }] }
      : { id: "order_example", status: "attempted", amount: 30450, amount_paid: 0, currency: "INR" }));
    expect(await verifyRazorpayPayment({ billToken: "a".repeat(32) })).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenLastCalledWith(expect.stringContaining("/payments/pay_example/capture"), expect.objectContaining({ body: JSON.stringify({ amount: 30450, currency: "INR" }) }));
  });
  it("does not trust a captured webhook when Razorpay says unpaid", async () => {
    provider("created", 30450, 0, "created");
    await handleRazorpayWebhook({ event: "payment.captured", payload: { payment: { entity: { order_id: "order_example" } } } });
    expect(state.rpc).not.toHaveBeenCalled();
  });
  it("propagates verification failures so webhooks can retry", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("Unavailable", { status: 503 })));
    await expect(handleRazorpayWebhook({ payload: { order: { entity: { id: "order_example" } } } })).rejects.toThrow("503");
  });
  it("validates webhook order identifiers", () => {
    expect(razorpayEventSchema.safeParse({ payload: { order: { entity: { id: "../../payments" } } } }).success).toBe(false);
  });
  it("acknowledges unknown webhook orders without calling Razorpay", async () => {
    state.from.mockReturnValue({ select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) }) });
    const fetchMock = provider("paid");
    await handleRazorpayWebhook({ payload: { order: { entity: { id: "order_unknown" } } } });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.rpc).not.toHaveBeenCalled();
  });
  it("rejects authorized payments from another order", () => {
    expect(matchesPayment({ id: "pay_example", order_id: "order_other", amount: 30450, currency: "INR", status: "authorized" }, "order_example", 30450, "authorized")).toBe(false);
  });
});
