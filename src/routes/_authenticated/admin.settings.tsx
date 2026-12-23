import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Field, PageHeader, Panel, SelectBox } from "@/components/app/bits";
import { ConfirmButton } from "@/components/staff/ConfirmButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { restaurantQuery, settingsQuery, useAction } from "@/lib/staff-data";
import { useStaffSession } from "@/hooks/use-auth";
import { getPaymentGatewayStatus } from "@/lib/payments.functions";
import { getWhatsAppStatus } from "@/lib/whatsapp.functions";
import { maskPhone } from "@/lib/whatsapp-rules";

export const Route = createFileRoute("/_authenticated/admin/settings")({
  head: () => ({ meta: [
    { title: "Restaurant Settings | Mahaveer Kitchen" },
    { name: "description", content: "Manage Mahaveer Kitchen restaurant details, payment options and ordering settings." },
    { property: "og:title", content: "Restaurant Settings | Mahaveer Kitchen" },
    { property: "og:description", content: "Manage Mahaveer Kitchen restaurant details, payment options and ordering settings." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: SettingsPage,
});

const WHATSAPP_STATE: Record<string, string> = { queued: "Waiting to send", sending: "Sending", accepted: "Accepted by WhatsApp", sent: "Sent", delivered: "Delivered", read: "Read", failed: "Failed", unresolved: "Delivery unknown" };

type R = Tables<"restaurants">;
type S = Tables<"restaurant_settings">;

function SettingsPage() {
  const { isOwner } = useStaffSession();
  const restaurant = useQuery(restaurantQuery);
  const settings = useQuery(settingsQuery);
  const gatewayFn = useServerFn(getPaymentGatewayStatus);
  const gateway = useQuery({ queryKey: ["gateway-status"], queryFn: () => gatewayFn() });
  const whatsappFn = useServerFn(getWhatsAppStatus);
  const whatsapp = useQuery({ queryKey: ["whatsapp-status"], queryFn: () => whatsappFn() });
  const sentMessages = useQuery({
    queryKey: ["whatsapp-messages"],
    queryFn: async () => {
      const { data, error } = await supabase.from("whatsapp_messages").select("id, kind, to_phone, status, error, created_at").order("created_at", { ascending: false }).limit(8);
      if (error) throw new Error(error.message);
      return data;
    },
  });
  const [r, setR] = useState<R | null>(null);
  const [s, setS] = useState<S | null>(null);
  useEffect(() => { if (restaurant.data && !r) setR(restaurant.data); }, [restaurant.data, r]);
  useEffect(() => { if (settings.data && !s) setS(settings.data); }, [settings.data, s]);

  const saveR = useAction(() => {
    const { id: _id, updated_at: _u, ...patch } = r as R;
    return supabase.from("restaurants").update(patch).eq("id", 1);
  }, { success: "Restaurant details saved", invalidate: [["restaurant"]] });
  const saveS = useAction(() => {
    const { id: _id, updated_at: _u, ...patch } = s as S;
    return supabase.from("restaurant_settings").update(patch).eq("id", 1);
  }, { success: "Settings saved", invalidate: [["settings"]] });
  const clear = useAction(() => supabase.rpc("clear_sample_data"), { success: "Sample data cleared", invalidate: [["orders"], ["bills"], ["feedback"], ["staff"], ["tables"], ["waiter-requests"], ["report"]] });

  if (!isOwner) return <p className="text-sm text-muted-foreground">Only the owner can change restaurant settings.</p>;
  if (!r || !s) return <p className="text-sm text-muted-foreground">Loading settings…</p>;

  const text = (k: keyof R & ("name" | "address" | "phone" | "email" | "gstin" | "business_hours" | "tagline"), label: string, cls = "") => (
    <Field label={label} className={cls}><Input value={r[k]} onChange={(e) => setR({ ...r, [k]: e.target.value })} className="bg-background" /></Field>
  );
  const sw = (k: keyof S, label: string, hint?: string) => (
    <label className="flex items-start justify-between gap-4 text-sm">
      <span><span className="font-medium">{label}</span>{hint && <span className="block text-xs text-muted-foreground">{hint}</span>}</span>
      <Switch checked={Boolean(s[k])} onCheckedChange={(v) => setS({ ...s, [k]: v })} />
    </label>
  );
  const saveBar = (onClick: () => void, pending: boolean) => <div className="mt-5 flex justify-end"><Button className="rounded-full" disabled={pending} onClick={onClick}>{pending ? "Saving…" : "Save changes"}</Button></div>;

  return (
    <>
      <PageHeader title="Restaurant Settings" description="Details customers see, ordering rules, payments, Wi-Fi and alerts." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Restaurant">
          <div className="grid gap-4 sm:grid-cols-2">
            {text("name", "Restaurant name")}{text("tagline", "Tagline")}{text("address", "Address", "sm:col-span-2")}{text("phone", "Phone number")}{text("email", "Email")}{text("gstin", "GSTIN")}{text("business_hours", "Business hours (shown to guests)")}
            <Field label="Opening time"><Input type="time" value={r.opening_time.slice(0, 5)} onChange={(e) => setR({ ...r, opening_time: e.target.value })} className="bg-background" /></Field>
            <Field label="Closing time"><Input type="time" value={r.closing_time.slice(0, 5)} onChange={(e) => setR({ ...r, closing_time: e.target.value })} className="bg-background" /></Field>
            <label className="flex items-center justify-between gap-4 text-sm sm:col-span-2"><span><span className="font-medium">Restaurant is open</span><span className="block text-xs text-muted-foreground">Switch off to stop new orders and show “Closed” on the menu.</span></span><Switch checked={r.is_open} onCheckedChange={(v) => setR({ ...r, is_open: v })} /></label>
          </div>
          {saveBar(() => saveR.mutate(undefined), saveR.isPending)}
        </Panel>

        <Panel title="Ordering">
          <div className="space-y-4">
            {sw("qr_ordering_enabled", "QR ordering from tables", "Guests can place orders after scanning the table QR code.")}
            {sw("online_ordering_enabled", "Show the menu online", "Reserved for takeaway and delivery ordering later.")}
            {sw("auto_confirm_orders", "Confirm orders automatically", "Off: the owner or a manager confirms each order before it reaches the kitchen.")}
            <Field label="Default preparation time (minutes)"><Input type="number" min={1} value={s.default_prep_minutes} onChange={(e) => setS({ ...s, default_prep_minutes: Number(e.target.value) || 1 })} className="bg-background" /></Field>
            <Field label="Deduct ingredients from stock when an order is" hint="Stock is only ever deducted once per order.">
              <SelectBox value={s.stock_deduct_on} onChange={(e) => setS({ ...s, stock_deduct_on: e.target.value })}><option value="confirmed">Confirmed</option><option value="completed">Completed</option></SelectBox>
            </Field>
          </div>
          {saveBar(() => saveS.mutate(undefined), saveS.isPending)}
        </Panel>

        <Panel title="Payments">
          <div className="space-y-4">
            <div className={`flex gap-3 rounded-xl border p-4 text-sm ${gateway.data?.keys ? "border-veg/40 bg-veg/10" : "border-warning/40 bg-warning/10"}`}>
              {gateway.data?.keys ? <CheckCircle2 className="size-5 shrink-0 text-veg" /> : <AlertTriangle className="size-5 shrink-0 text-warning" />}
              <div>
                <p className="font-medium">{gateway.data?.keys ? "Razorpay is connected" : "Razorpay setup required"}</p>
                <p className="mt-1 text-muted-foreground">
                  {gateway.data?.keys
                    ? gateway.data.mode === "test" ? "Test mode — no real money is collected. Payments are checked with Razorpay before a receipt is issued." : "Live mode — real payments are collected and checked with Razorpay before a receipt is issued."
                    : "Connect your Razorpay account in Lovable to enable online payments."}
                </p>
                <p className="mt-1 break-all text-xs text-muted-foreground">Webhook address: https://mahaveer-kitchen.lovable.app/api/public/razorpay-webhook</p>
                <p className="mt-1 text-xs text-muted-foreground">In Razorpay: Accounts &amp; Settings → Webhooks → Add New Webhook. Select payment.captured, payment.authorized and order.paid. Leave Secret empty. Add it separately in test and live mode after publishing.</p>
              </div>
            </div>
            {sw("online_payment_enabled", "Offer online payment")}
            {sw("cash_enabled", "Offer cash payment", "Cash at counter and cash to waiter. Staff confirm when they collect it.")}
            <div className="grid grid-cols-2 gap-4">
              <Field label="Tax (%)"><Input type="number" min={0} max={100} step="0.01" value={s.tax_percent} onChange={(e) => setS({ ...s, tax_percent: Number(e.target.value) || 0 })} className="bg-background" /></Field>
              <Field label="Service charge (%)"><Input type="number" min={0} max={100} step="0.01" value={s.service_charge_percent} onChange={(e) => setS({ ...s, service_charge_percent: Number(e.target.value) || 0 })} className="bg-background" /></Field>
            </div>
          </div>
          {saveBar(() => saveS.mutate(undefined), saveS.isPending)}
        </Panel>

        <Panel title="Wi-Fi, reviews and notifications">
          <div className="space-y-4">
            {sw("wifi_enabled", "Show free Wi-Fi to guests", "When off, the Wi-Fi name and password are not sent to guests at all.")}
            <div className="grid grid-cols-2 gap-4">
              <Field label="Wi-Fi name (SSID)"><Input value={s.wifi_ssid} onChange={(e) => setS({ ...s, wifi_ssid: e.target.value })} className="bg-background" /></Field>
              <Field label="Wi-Fi password"><Input value={s.wifi_password} onChange={(e) => setS({ ...s, wifi_password: e.target.value })} className="bg-background" /></Field>
            </div>
            <Field label="Google review link" hint="Shown to every guest after they submit feedback. Leave empty to hide the button."><Input type="url" placeholder="https://g.page/r/…/review" value={s.google_review_url} onChange={(e) => setS({ ...s, google_review_url: e.target.value })} className="bg-background" /></Field>
            <div className="space-y-3 border-t border-border pt-4">
              {sw("notify_new_order", "New order alerts")}{sw("notify_waiter_request", "Waiter request alerts")}{sw("notify_payment", "Payment alerts")}{sw("notify_low_stock", "Low stock alerts")}
            </div>
          </div>
          {saveBar(() => saveS.mutate(undefined), saveS.isPending)}
        </Panel>

        <Panel title="WhatsApp messages to guests" className="xl:col-span-2">
          <div className="space-y-4">
            <div className={`flex gap-3 rounded-xl border p-4 text-sm ${whatsapp.data?.connected ? "border-veg/40 bg-veg/10" : "border-warning/40 bg-warning/10"}`}>
              {whatsapp.data?.connected ? <CheckCircle2 className="size-5 shrink-0 text-veg" /> : <AlertTriangle className="size-5 shrink-0 text-warning" />}
              <div>
                <p className="font-medium">{whatsapp.isLoading ? "Checking WhatsApp…" : whatsapp.data?.connected ? `WhatsApp Business is connected${whatsapp.data.number ? ` (${whatsapp.data.number})` : ""}` : "WhatsApp setup required"}</p>
                <p className="mt-1 text-muted-foreground">
                  {whatsapp.data?.connected
                    ? whatsapp.data.error ?? "Guests who add their number at checkout get these messages. Each message must be approved by Meta before it can be switched on."
                    : "Connect your WhatsApp Business account in Lovable to send messages to guests."}
                </p>
              </div>
            </div>
            {([
              ["whatsapp_order_updates", "order_received", "Order confirmation", "Sent when a guest places an order, with a link to track it."],
              ["whatsapp_review_requests", "review_request", "Feedback link after the meal", "Sent once the bill is paid, with a link to the feedback page."],
            ] as const).map(([key, kind, label, hint]) => {
              const state = whatsapp.data?.templates[kind] ?? null;
              const approved = state === "APPROVED";
              return (
                <label key={key} className="flex items-start justify-between gap-4 text-sm">
                  <span>
                    <span className="font-medium">{label}</span>
                    <span className="block text-xs text-muted-foreground">{hint}</span>
                    <span className={`block text-xs ${approved ? "text-veg" : "text-warning"}`}>
                      {approved ? "Approved by Meta" : state === "REJECTED" ? "Rejected by Meta — the wording needs to change" : state ? "Waiting for Meta's approval (can take up to 48 hours)" : "Message not found in your WhatsApp account"}
                    </span>
                  </span>
                  <Switch checked={Boolean(s[key])} disabled={!approved && !s[key]} onCheckedChange={(v) => setS({ ...s, [key]: v })} />
                </label>
              );
            })}
            {sentMessages.data && sentMessages.data.length > 0 && (
              <ul className="divide-y divide-border rounded-xl border border-border text-sm">
                {sentMessages.data.map((m) => (
                  <li key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 px-4 py-2.5">
                    <span className="min-w-0">
                      <span className="block truncate">{m.kind === "order_received" ? "Order confirmation" : "Feedback link"} · {maskPhone(m.to_phone)}</span>
                      {m.error && <span className="block truncate text-xs text-muted-foreground">{m.error}</span>}
                    </span>
                    <span className="text-xs text-muted-foreground">{WHATSAPP_STATE[m.status] ?? m.status} · {new Date(m.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {saveBar(() => saveS.mutate(undefined), saveS.isPending)}
        </Panel>

        <Panel title="Sample data" className="xl:col-span-2">
          <p className="text-sm text-muted-foreground">The app starts with sample staff, past and active orders, bills and feedback, each marked “Sample”. Clearing them keeps your menu, tables, inventory and settings.</p>
          <div className="mt-4"><ConfirmButton size="default" onConfirm={() => clear.mutate(undefined)} confirmLabel="Yes, remove all sample data">Clear sample data</ConfirmButton></div>
        </Panel>
      </div>
    </>
  );
}
