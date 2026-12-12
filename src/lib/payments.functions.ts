import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { startRazorpayPayment, verifyRazorpayPayment, razorpayConfigured, razorpayMode, type OnlinePaymentStart } from "./payments.server";

const token = z.string().regex(/^[a-f0-9]{32}$/);

export const startOnlinePayment = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ billToken: token }).parse(d))
  .handler(async ({ data }): Promise<OnlinePaymentStart> => startRazorpayPayment(data.billToken));

export const confirmOnlinePayment = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ billToken: token }).parse(d))
  .handler(async ({ data }) => verifyRazorpayPayment(data));

export const getPaymentGatewayStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => ({ keys: razorpayConfigured(), mode: razorpayMode() }));
