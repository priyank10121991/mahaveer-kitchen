import { createFileRoute } from "@tanstack/react-router";
import { verifyWebhookRequest, WebhookError } from "@lovable.dev/webhooks-js";

// Lovable forwards WhatsApp delivery updates and incoming messages here. The path is fixed.
export const Route = createFileRoute("/api/public/whatsapp/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["WHATSAPP_API_KEY"];
        if (!secret) return new Response("WhatsApp is not connected", { status: 500 });
        let payload: unknown;
        try {
          ({ payload } = await verifyWebhookRequest({ req: request, secret, maxBodyBytes: 4 * 1024 * 1024 }));
        } catch (error) {
          if (error instanceof WebhookError) return new Response("Invalid signature", { status: 401 });
          throw error;
        }
        const deliveryId = request.headers.get("x-lovable-delivery")?.trim();
        const event = request.headers.get("x-lovable-event")?.trim();
        if (!deliveryId || !event) return new Response("Missing delivery headers", { status: 400 });
        const { receiveWhatsAppDelivery } = await import("@/lib/whatsapp.server");
        const result = await receiveWhatsAppDelivery({ deliveryId, event, payload });
        return result.stored ? new Response("ok") : new Response("Could not store delivery", { status: 500 });
      },
    },
  },
});
