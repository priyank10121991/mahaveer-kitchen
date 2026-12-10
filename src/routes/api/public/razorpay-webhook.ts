import { createFileRoute } from "@tanstack/react-router";
import { handleRazorpayWebhook, hmacHex, safeEqual } from "@/lib/payments.server";

export const Route = createFileRoute("/api/public/razorpay-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["RAZORPAY_WEBHOOK_SECRET"];
        if (!secret) return new Response("Webhook not configured", { status: 503 });
        const body = await request.text();
        const signature = request.headers.get("x-razorpay-signature") ?? "";
        if (!safeEqual(await hmacHex(secret, body), signature)) return new Response("Invalid signature", { status: 401 });
        try {
          await handleRazorpayWebhook(JSON.parse(body));
        } catch (e) {
          console.error("razorpay webhook failed", e);
          return new Response("Error", { status: 500 });
        }
        return new Response("ok");
      },
    },
  },
});
