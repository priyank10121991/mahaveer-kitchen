// Pure WhatsApp helpers shared by the checkout form, the server sender and the tests.

export const TEMPLATES = { order_received: "mk_order_received", review_request: "mk_feedback_request" } as const;
export type MessageKind = keyof typeof TEMPLATES;
export const TEMPLATE_LANGUAGE = "en";

/** Returns digits only with country code (no "+"), or null when the number is not usable. Bare 10-digit numbers are Indian mobiles. */
export function normalizePhone(input: string): string | null {
  const trimmed = input.trim();
  const digits = trimmed.replace(/\D/g, "").replace(/^0+/, "");
  if (/^[6-9]\d{9}$/.test(digits)) return `91${digits}`;
  if (/^91[6-9]\d{9}$/.test(digits)) return digits;
  if (trimmed.startsWith("+") && /^[1-9]\d{9,14}$/.test(digits)) return digits;
  return null;
}

type TemplateInput =
  | { kind: "order_received"; to: string; orderNumber: number; tableNumber: number; total: number; token: string }
  | { kind: "review_request"; to: string; billNumber: number; token: string };

/** The request body WhatsApp expects. Body values fill {{1}}, {{2}}… in order; the button value is the secret link ending. */
export function buildTemplateMessage(m: TemplateInput) {
  const body =
    m.kind === "order_received"
      ? [String(m.orderNumber), String(m.tableNumber).padStart(2, "0"), m.total.toFixed(2)]
      : [String(m.billNumber)];
  return {
    messaging_product: "whatsapp",
    to: m.to,
    type: "template",
    template: {
      name: TEMPLATES[m.kind],
      language: { code: TEMPLATE_LANGUAGE },
      components: [
        { type: "body", parameters: body.map((text) => ({ type: "text", text })) },
        { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: m.token }] },
      ],
    },
  };
}

/** Only "busy, try later" answers are retried; a rejected message is not sent again. */
export function shouldRetrySend(httpStatus: number, attempts: number) {
  return attempts < 3 && (httpStatus === 429 || httpStatus >= 500);
}

export type StatusUpdate = { id: string; status: string; at: string | null; error: string | null };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** The single change inside a forwarded WhatsApp delivery (or null when the shape is unexpected). */
export function changeValue(payload: unknown): Record<string, unknown> | null {
  if (!isRecord(payload) || !Array.isArray(payload["entry"])) return null;
  const entry: unknown = payload["entry"][0];
  if (!isRecord(entry) || !Array.isArray(entry["changes"])) return null;
  const change: unknown = entry["changes"][0];
  if (!isRecord(change) || !isRecord(change["value"])) return null;
  return change["value"];
}

/** Delivery updates (sent, delivered, read, failed) for messages this number sent. */
export function extractStatuses(payload: unknown): StatusUpdate[] {
  const statuses = changeValue(payload)?.["statuses"];
  if (!Array.isArray(statuses)) return [];
  const out: StatusUpdate[] = [];
  for (const s of statuses as unknown[]) {
    if (!isRecord(s) || typeof s["id"] !== "string" || typeof s["status"] !== "string") continue;
    const seconds = Number(s["timestamp"]);
    const firstError: unknown = Array.isArray(s["errors"]) ? s["errors"][0] : null;
    const error = isRecord(firstError)
      ? [firstError["code"], firstError["title"] ?? firstError["message"]].filter((p) => p !== undefined && p !== null).join(": ") || null
      : null;
    out.push({ id: s["id"], status: s["status"], at: Number.isFinite(seconds) && seconds > 0 ? new Date(seconds * 1000).toISOString() : null, error });
  }
  return out;
}

/** Meta's approval decision for one of our two messages, if this delivery carries one. */
export function approvedTemplateKind(payload: unknown): MessageKind | null {
  const value = changeValue(payload);
  if (!value || value["event"] !== "APPROVED") return null;
  const name = value["message_template_name"];
  return name === TEMPLATES.order_received ? "order_received" : name === TEMPLATES.review_request ? "review_request" : null;
}

export const maskPhone = (phone: string) => `+${phone.slice(0, 2)} ••••• ${phone.slice(-4)}`;
