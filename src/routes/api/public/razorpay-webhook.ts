import { createFileRoute } from "@tanstack/react-router";
import { razorpayEventSchema } from "@/lib/payments.schemas";

export const Route = createFileRoute("/api/public/razorpay-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = await request.text();
        if (body.length > 100_000) return new Response("Event too large", { status: 413 });
        let event: unknown;
        try { event = JSON.parse(body); } catch { return new Response("Invalid event", { status: 400 }); }
        const parsed = razorpayEventSchema.safeParse(event);
        if (!parsed.success) return new Response("Invalid event", { status: 400 });
        try {
          // No payload is trusted: known orders are verified with Razorpay before any write.
          const { handleRazorpayWebhook } = await import("@/lib/payments.server");
          await handleRazorpayWebhook(parsed.data);
          return new Response("ok");
        } catch (error) {
          console.error("Razorpay webhook verification failed", error);
          return new Response("Payment verification unavailable", { status: 503 });
        }
      },
    },
  },
});
