import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json, Tables } from "@/integrations/supabase/types";
import { TEMPLATES, approvedTemplateKind, buildTemplateMessage, extractStatuses, shouldRetrySend } from "./whatsapp-rules";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/whatsapp";
type Message = Tables<"whatsapp_messages">;
type InboxRow = Pick<Tables<"whatsapp_webhook_events">, "id" | "event" | "payload" | "attempts" | "processed_at">;

function keys() {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const connectionKey = process.env["WHATSAPP_API_KEY"];
  return lovableKey && connectionKey ? { lovableKey, connectionKey } : null;
}

export const whatsappConfigured = () => keys() !== null;

async function gateway(path: string, body?: object) {
  const k = keys();
  if (!k) throw new Error("WhatsApp is not connected.");
  return fetch(`${GATEWAY_URL}${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${k.lovableKey}`, "X-Connection-Api-Key": k.connectionKey, "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(4000),
  });
}

async function setMessage(id: string, patch: Partial<Message>) {
  const { error } = await supabaseAdmin.from("whatsapp_messages").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) throw new Error(`Could not save WhatsApp message state: ${error.message}`);
}

async function buildFor(m: Message) {
  if (m.kind === "order_received" && m.order_id) {
    const { data, error } = await supabaseAdmin.from("orders").select("order_number, table_number, total, public_token").eq("id", m.order_id).maybeSingle();
    if (error) throw new Error(error.message);
    if (data) return buildTemplateMessage({ kind: "order_received", to: m.to_phone, orderNumber: data.order_number, tableNumber: data.table_number, total: Number(data.total), token: data.public_token });
  }
  if (m.kind === "review_request" && m.bill_id) {
    const { data, error } = await supabaseAdmin.from("bills").select("bill_number, public_token").eq("id", m.bill_id).maybeSingle();
    if (error) throw new Error(error.message);
    if (data) return buildTemplateMessage({ kind: "review_request", to: m.to_phone, billNumber: data.bill_number, token: data.public_token });
  }
  return null;
}

async function sendOne(m: Message) {
  const body = await buildFor(m);
  if (!body) return setMessage(m.id, { status: "failed", failed_at: new Date().toISOString(), error: "The order or bill for this message no longer exists." });

  let response: Response;
  try {
    response = await gateway("/messages", body);
  } catch (e) {
    // No answer: WhatsApp may or may not have taken it. Never resend blindly.
    console.error("WhatsApp send had no answer", e);
    return setMessage(m.id, { status: "unresolved", error: "No answer from WhatsApp; delivery is unknown." });
  }
  const text = await response.text();
  if (!response.ok) {
    console.error(`WhatsApp send failed [${response.status}]: ${text}`);
    if (shouldRetrySend(response.status, m.attempts)) {
      return setMessage(m.id, { status: "queued", next_attempt_at: new Date(Date.now() + 60_000).toISOString(), error: `WhatsApp was busy (${response.status}); trying again.` });
    }
    let reason = text.slice(0, 300);
    try {
      const parsed = JSON.parse(text) as { error?: { message?: string; code?: number } };
      if (parsed.error?.message) reason = `${parsed.error.code ?? response.status}: ${parsed.error.message}`.slice(0, 300);
    } catch { /* keep raw text */ }
    return setMessage(m.id, { status: "failed", failed_at: new Date().toISOString(), error: reason });
  }
  let providerId: string | undefined;
  try { providerId = (JSON.parse(text) as { messages?: { id?: string }[] }).messages?.[0]?.id; } catch { /* handled below */ }
  if (!providerId) return setMessage(m.id, { status: "unresolved", error: "WhatsApp accepted the request but returned no message id." });
  await setMessage(m.id, { status: "accepted", provider_message_id: providerId, error: null });

  // Delivery updates can arrive before the id is saved: apply every stored one now.
  const { data: early, error } = await supabaseAdmin.from("whatsapp_webhook_events").select("id, event, payload, attempts, processed_at").contains("status_message_ids", [providerId]);
  if (error) throw new Error(error.message);
  for (const row of early ?? []) await processEvent(row);
}

/** Sends messages waiting in the queue. Safe to call from anywhere, any number of times. */
export async function dispatchWhatsApp(limit = 5) {
  if (!whatsappConfigured()) return;
  const { data, error } = await supabaseAdmin.rpc("_whatsapp_claim", { _limit: limit });
  if (error) throw new Error(error.message);
  for (const m of data ?? []) {
    try { await sendOne(m); } catch (e) { console.error("WhatsApp message could not be completed", e); }
  }
}

const RETRY_MINUTES = [1, 5, 15, 60];

async function finishEvent(id: string, patch: Partial<Tables<"whatsapp_webhook_events">>) {
  const { error } = await supabaseAdmin.from("whatsapp_webhook_events").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
}

/** Works through one stored delivery. Statuses are applied by a database function that is safe to repeat. */
export async function processEvent(row: InboxRow) {
  const now = () => new Date().toISOString();
  try {
    if (row.event === "whatsapp.status") {
      let unmatched = 0;
      for (const s of extractStatuses(row.payload)) {
        const { data, error } = await supabaseAdmin.rpc("_whatsapp_apply_status", { _message_id: s.id, _status: s.status, _at: s.at ?? now(), _error: s.error ?? "" });
        if (error) throw new Error(error.message);
        if (data === false) unmatched += 1;
      }
      if (unmatched > 0) {
        if (row.processed_at) return; // already given up on; a later saved id re-applies it through sendOne
        const attempts = row.attempts + 1;
        const wait = RETRY_MINUTES[attempts - 1];
        if (wait === undefined) return finishEvent(row.id, { attempts, processed_at: now(), processing_error: "No matching message from this app (for example a reply sent from the phone)." });
        return finishEvent(row.id, { attempts, next_attempt_at: new Date(Date.now() + wait * 60_000).toISOString(), processing_error: "Waiting for the sent message to be saved." });
      }
    } else if (row.event === "whatsapp.template_status") {
      const kind = approvedTemplateKind(row.payload);
      if (kind && !row.processed_at) {
        const patch = kind === "order_received" ? { whatsapp_order_updates: true } : { whatsapp_review_requests: true };
        const { error } = await supabaseAdmin.from("restaurant_settings").update(patch).eq("id", 1);
        if (error) throw new Error(error.message);
      }
    }
    // Everything else (customer replies, account notices, unknown shapes) is kept in the inbox as received.
    await finishEvent(row.id, { processed_at: row.processed_at ?? now(), processing_error: null });
  } catch (e) {
    const attempts = row.attempts + 1;
    const message = e instanceof Error ? e.message : "Processing failed";
    console.error("WhatsApp delivery processing failed", e);
    await supabaseAdmin.from("whatsapp_webhook_events").update({ attempts, processing_error: message.slice(0, 300), next_attempt_at: new Date(Date.now() + Math.min(attempts, 30) * 120_000).toISOString() }).eq("id", row.id);
  }
}

/** Stores a verified delivery first; only a failed store reports failure. Then processes it and catches up on older work. */
export async function receiveWhatsAppDelivery(input: { deliveryId: string; event: string; payload: unknown }) {
  const started = Date.now();
  const columns = "id, event, payload, attempts, processed_at";
  const insert = await supabaseAdmin.from("whatsapp_webhook_events").insert({
    delivery_id: input.deliveryId, event: input.event, payload: (input.payload ?? {}) as NonNullable<Json>,
    status_message_ids: extractStatuses(input.payload).map((s) => s.id),
  }).select(columns).single();
  let row = insert.data;
  if (insert.error) {
    if (insert.error.code !== "23505") return { stored: false };
    const existing = await supabaseAdmin.from("whatsapp_webhook_events").select(columns).eq("delivery_id", input.deliveryId).single();
    if (existing.error || !existing.data) return { stored: false };
    row = existing.data;
  }
  if (!row) return { stored: false };
  try {
    if (!row.processed_at) await processEvent(row);
    // Recovery: older unfinished deliveries that are due, oldest due first (deferred ones move back in line).
    const { data: due } = await supabaseAdmin.from("whatsapp_webhook_events").select(columns).is("processed_at", null).neq("id", row.id).lte("next_attempt_at", new Date().toISOString()).order("next_attempt_at").limit(10);
    for (const older of due ?? []) {
      if (Date.now() - started > 2500) break;
      await processEvent(older);
    }
    if (Date.now() - started < 2500) await dispatchWhatsApp(1);
  } catch (e) {
    console.error("WhatsApp recovery pass failed", e); // the row is stored; it will be retried on the next delivery
  }
  return { stored: true };
}

export type WhatsAppStatus = {
  connected: boolean;
  number: string | null;
  templates: Record<"order_received" | "review_request", string | null>;
  error: string | null;
};

export async function readWhatsAppStatus(): Promise<WhatsAppStatus> {
  const empty = { order_received: null, review_request: null };
  if (!whatsappConfigured()) return { connected: false, number: null, templates: empty, error: null };
  try {
    const [phoneRes, templateRes] = await Promise.all([gateway("/phone_number?fields=display_phone_number"), gateway("/message_templates?fields=name,status&limit=100")]);
    if (!phoneRes.ok || !templateRes.ok) {
      console.error(`WhatsApp status failed [${phoneRes.status}/${templateRes.status}]: ${await phoneRes.text()} ${await templateRes.text()}`);
      return { connected: true, number: null, templates: empty, error: "WhatsApp could not be reached just now." };
    }
    const phone = (await phoneRes.json()) as { display_phone_number?: string };
    const list = (await templateRes.json()) as { data?: { name?: string; status?: string }[] };
    const statusOf = (name: string) => list.data?.find((t) => t.name === name)?.status ?? null;
    return {
      connected: true, number: phone.display_phone_number ?? null, error: null,
      templates: { order_received: statusOf(TEMPLATES.order_received), review_request: statusOf(TEMPLATES.review_request) },
    };
  } catch (e) {
    console.error("WhatsApp status failed", e);
    return { connected: true, number: null, templates: empty, error: "WhatsApp could not be reached just now." };
  }
}
