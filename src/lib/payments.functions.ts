import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { startRazorpayPayment, verifyRazorpayPayment, type OnlinePaymentStart } from "./payments.server";

const token = z.string().regex(/^[a-f0-9]{32}$/);

/** Starts an online payment for a bill. Returns configured:false until the Razorpay keys are added. */
export const startOnlinePayment = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ billToken: token }).parse(d))
  .handler(async ({ data }): Promise<OnlinePaymentStart> => {
    const keyId = process.env["RAZORPAY_KEY_ID"];
    const keySecret = process.env["RAZORPAY_KEY_SECRET"];
    if (!keyId || !keySecret) return { configured: false };
    return startRazorpayPayment(data.billToken, keyId, keySecret);
  });

/** Checks Razorpay's signature on the server before the bill is marked paid. */
export const confirmOnlinePayment = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ billToken: token, orderId: z.string().min(5).max(64), paymentId: z.string().min(5).max(64), signature: z.string().regex(/^[a-f0-9]{64}$/) }).parse(d),
  )
  .handler(async ({ data }) => {
    const keySecret = process.env["RAZORPAY_KEY_SECRET"];
    if (!keySecret) throw new Error("Online payment is not set up.");
    return verifyRazorpayPayment(data, keySecret);
  });

/** For the settings screen: which payment secrets exist (never their values). */
export const getPaymentGatewayStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => ({
    keys: Boolean(process.env["RAZORPAY_KEY_ID"] && process.env["RAZORPAY_KEY_SECRET"]),
    webhook: Boolean(process.env["RAZORPAY_WEBHOOK_SECRET"]),
  }));
