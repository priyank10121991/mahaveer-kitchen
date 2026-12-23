import { describe, expect, it } from "vitest";
import { approvedTemplateKind, buildTemplateMessage, extractStatuses, normalizePhone, shouldRetrySend } from "@/lib/whatsapp-rules";

const wrap = (value: object) => ({ entry: [{ changes: [{ value }] }] });

describe("WhatsApp customer messages", () => {
  it("accepts Indian mobile numbers and rejects unusable ones", () => {
    expect(normalizePhone("98765 43210")).toBe("919876543210");
    expect(normalizePhone("+91 98765-43210")).toBe("919876543210");
    expect(normalizePhone("09876543210")).toBe("919876543210");
    expect(normalizePhone("+1 555 916 6708")).toBe("15559166708");
    expect(normalizePhone("12345")).toBeNull();
    expect(normalizePhone("1234567890")).toBeNull();
  });

  it("order placed: sends the order number, table, total and tracking link", () => {
    const m = buildTemplateMessage({ kind: "order_received", to: "919876543210", orderNumber: 1301, tableNumber: 1, total: 52.5, token: "abc" });
    expect(m.template.name).toBe("mk_order_received");
    expect(m.template.components[0]?.parameters.map((p) => p.text)).toEqual(["1301", "01", "52.50"]);
    expect(m.template.components[1]?.parameters[0]?.text).toBe("abc");
  });

  it("after the bill is paid: sends the feedback link for that bill", () => {
    const m = buildTemplateMessage({ kind: "review_request", to: "919876543210", billNumber: 1042, token: "billtoken" });
    expect(m.template.name).toBe("mk_feedback_request");
    expect(m.template.components[0]?.parameters.map((p) => p.text)).toEqual(["1042"]);
    expect(m.template.components[1]?.parameters[0]?.text).toBe("billtoken");
  });

  it("retries only when WhatsApp is busy, at most three times", () => {
    expect(shouldRetrySend(503, 1)).toBe(true);
    expect(shouldRetrySend(429, 2)).toBe(true);
    expect(shouldRetrySend(503, 3)).toBe(false);
    expect(shouldRetrySend(400, 1)).toBe(false);
  });

  it("reads delivery updates with WhatsApp's own time and failure reason", () => {
    const got = extractStatuses(wrap({ statuses: [{ id: "wamid.1", status: "failed", timestamp: "1766500000", errors: [{ code: 131026, title: "Message undeliverable" }] }, { status: "sent" }] }));
    expect(got).toEqual([{ id: "wamid.1", status: "failed", at: new Date(1766500000 * 1000).toISOString(), error: "131026: Message undeliverable" }]);
    expect(extractStatuses({ anything: "else" })).toEqual([]);
  });

  it("recognises Meta approving one of our two messages", () => {
    expect(approvedTemplateKind(wrap({ event: "APPROVED", message_template_name: "mk_order_received" }))).toBe("order_received");
    expect(approvedTemplateKind(wrap({ event: "REJECTED", message_template_name: "mk_order_received" }))).toBeNull();
    expect(approvedTemplateKind(wrap({ event: "APPROVED", message_template_name: "other" }))).toBeNull();
  });
});
