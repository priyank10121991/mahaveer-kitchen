import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

// Payment endpoint for copies of the app that have no server of their own (the plain React + Vite
// download). It reuses the same server helpers as the in-app payment functions, so the rules are
// identical: a bill becomes paid only after Razorpay's stored order confirms it.
// Bill actions are protected by the unguessable bill token; "status" needs a signed-in staff token.
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const inputSchema = z.union([
  z.object({ action: z.literal("status") }),
  z.object({ action: z.enum(["start", "confirm"]), billToken: z.string().regex(/^[a-f0-9]{32}$/) }),
]);

async function isStaff(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer /i, "");
  if (!token) return false;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.auth.getUser(token);
  if (!data.user) return false;
  const { data: roles } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", data.user.id).limit(1);
  return Boolean(roles?.length);
}

export const Route = createFileRoute("/api/public/payments")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: cors }),
      POST: async ({ request }) => {
        const body = await request.text();
        if (body.length > 2_000) return json({ error: "Invalid request" }, 413);
        let raw: unknown;
        try { raw = JSON.parse(body); } catch { return json({ error: "Invalid request" }, 400); }
        const parsed = inputSchema.safeParse(raw);
        if (!parsed.success) return json({ error: "Invalid request" }, 400);
        try {
          const payments = await import("@/lib/payments.server");
          if (parsed.data.action === "status") {
            if (!(await isStaff(request))) return json({ error: "Unauthorized" }, 401);
            return json({ keys: payments.razorpayConfigured(), mode: payments.razorpayMode() });
          }
          if (parsed.data.action === "start") return json(await payments.startRazorpayPayment(parsed.data.billToken));
          return json(await payments.verifyRazorpayPayment({ billToken: parsed.data.billToken }));
        } catch (error) {
          console.error("Payments endpoint failed", error);
          // Messages thrown by the payment helpers are written for customers; gateway details stay in the log.
          const message = error instanceof Error && !error.message.startsWith("Razorpay request failed") ? error.message : "Payment service is unavailable. Please try again.";
          return json({ error: message });
        }
      },
    },
  },
});
