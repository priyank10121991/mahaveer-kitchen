import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { dispatchWhatsApp, readWhatsAppStatus, type WhatsAppStatus } from "./whatsapp.server";

// Takes no input and returns nothing: it only sends messages the database has already queued.
export const sendPendingWhatsApp = createServerFn({ method: "POST" }).handler(async () => {
  try { await dispatchWhatsApp(5); } catch (e) { console.error("WhatsApp queue could not be sent", e); }
  return { ok: true };
});

export const getWhatsAppStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<WhatsAppStatus> => {
    const { data, error } = await context.supabase.rpc("has_any_role", { _roles: ["owner", "manager"] });
    if (error || !data) throw new Error("You are not allowed to do this.");
    return readWhatsAppStatus();
  });
