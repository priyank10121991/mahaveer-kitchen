import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, Banknote, CheckCircle2, CreditCard, ExternalLink, HandCoins, Printer, Star } from "lucide-react";
import { toast } from "sonner";
import { LogoMark } from "@/components/app/Logo";
import { Empty, PAYMENT_TONE, Pill } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { chooseBillPayment, getBill, submitFeedback, type CustomerBill } from "@/lib/customer-api";
import { confirmOnlinePayment, startOnlinePayment } from "@/lib/payments.functions";
import { useBroadcast } from "@/hooks/use-realtime";
import { errorMessage, formatDateTime, inr, tableLabel } from "@/lib/format";
import { PAYMENT_METHOD_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/order-status";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/bill/$billToken")({
  head: () => ({
    meta: [
      { title: "Your bill | Mahaveer Kitchen" },
      { name: "description", content: "View and pay your bill at Mahaveer Kitchen." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Your bill | Mahaveer Kitchen" },
      { property: "og:description", content: "View and pay your bill at Mahaveer Kitchen." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BillPage,
});

type RazorpayCtor = new (options: Record<string, unknown>) => { open: () => void; on: (event: string, cb: (result: { error?: { description?: string } }) => void) => void };

function loadRazorpay() {
  return new Promise<RazorpayCtor>((resolve, reject) => {
    const w = window as unknown as { Razorpay?: RazorpayCtor };
    if (w.Razorpay) return resolve(w.Razorpay);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => (w.Razorpay ? resolve(w.Razorpay) : reject(new Error("Payment window could not be loaded.")));
    s.onerror = () => reject(new Error("Payment window could not be loaded."));
    document.body.appendChild(s);
  });
}

function BillPage() {
  const { billToken } = Route.useParams();
  const bill = useQuery({ queryKey: ["bill", billToken], queryFn: () => getBill(billToken), refetchInterval: 45_000 });
  useBroadcast(`bill-${billToken}`, () => void bill.refetch());
  const start = useServerFn(startOnlinePayment);
  const confirm = useServerFn(confirmOnlinePayment);
  const [setupRequired, setSetupRequired] = useState(false);
  // Recover UPI payments even when the customer never returned to Checkout.
  useEffect(() => {
    if (bill.data?.payment_status !== "pending" || bill.data.payment_method !== "online") return;
    const recover = () => { void confirm({ data: { billToken } }).then((result) => { if (result.ok) void bill.refetch(); }).catch(() => undefined); };
    recover();
    window.addEventListener("focus", recover);
    return () => window.removeEventListener("focus", recover);
  }, [bill.data?.payment_status, bill.data?.payment_method, billToken, confirm]);

  const cash = useMutation({
    mutationFn: (method: string) => chooseBillPayment(billToken, method),
    onSuccess: () => { toast.success("Thank you. Our staff will collect your payment."); void bill.refetch(); },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const online = useMutation({
    mutationFn: async () => {
      const res = await start({ data: { billToken } });
      if (!res.configured) { setSetupRequired(true); return; }
      if (res.alreadyPaid) return;
      const Razorpay = await loadRazorpay();
      await new Promise<void>((resolve, reject) => {
        const rz = new Razorpay({
          key: res.keyId,
          order_id: res.orderId,
          amount: res.amount,
          currency: res.currency,
          name: "Mahaveer Kitchen",
          description: `Bill #${bill.data?.bill_number ?? ""}`,
          theme: { color: "#D6A45B" },
          handler: () => {
            confirm({ data: { billToken } })
              .then((result) => result.ok ? resolve() : reject(new Error("Payment is still pending. Please wait for confirmation.")))
              .catch(reject);
          },
          modal: { ondismiss: () => {
            confirm({ data: { billToken } }).then((result) => result.ok ? resolve() : reject(new Error("Payment was not completed."))).catch(reject);
          } },
        });
        rz.on("payment.failed", (result) => reject(new Error(result.error?.description ?? "Payment failed. Please try again.")));
        rz.open();
      });
    },
    onSuccess: () => void bill.refetch(),
    onError: (e) => { toast.error(errorMessage(e)); void bill.refetch(); },
  });

  const b = bill.data;
  if (bill.isLoading) return <div className="flex min-h-screen items-center justify-center bg-background"><LogoMark className="size-12 animate-pulse" /></div>;
  if (!b) return <div className="flex min-h-screen items-center justify-center bg-background p-6"><Empty title="We couldn't find this bill" hint="Please ask our staff for a new bill link." /></div>;

  const paid = b.payment_status === "paid";
  const lines = b.orders.flatMap((o) => o.items.map((it) => ({ ...it, order: o.order_number })));

  return (
    <div className="min-h-screen bg-background px-4 py-8">
      <main className="mx-auto max-w-xl space-y-4">
        <section className="print-area rounded-3xl border border-border bg-card p-6 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <LogoMark className="size-12" />
            <h1 className="mt-3 text-xl font-semibold tracking-tight">{b.restaurant.name}</h1>
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{b.restaurant.tagline}</p>
            <p className="mt-2 text-xs text-muted-foreground">{b.restaurant.address}</p>
            <p className="text-xs text-muted-foreground">{[b.restaurant.phone, b.restaurant.email].filter(Boolean).join(" · ")}</p>
            {b.restaurant.gstin && <p className="text-xs text-muted-foreground">GSTIN: {b.restaurant.gstin}</p>}
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-2 border-y border-border py-4 text-sm">
            <div><dt className="text-xs text-muted-foreground">{paid ? "Receipt for bill" : "Bill number"}</dt><dd className="font-medium">#{b.bill_number}</dd></div>
            <div className="text-right"><dt className="text-xs text-muted-foreground">Table</dt><dd className="font-medium">{tableLabel(b.table_number)}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Order ID</dt><dd className="font-medium">{b.orders.map((o) => `#${o.order_number}`).join(", ") || "-"}</dd></div>
            <div className="text-right"><dt className="text-xs text-muted-foreground">Date and time</dt><dd className="font-medium">{formatDateTime(paid && b.paid_at ? b.paid_at : b.created_at)}</dd></div>
          </dl>

          <table className="mt-4 w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th className="pb-2 font-normal">Item</th><th className="pb-2 text-center font-normal">Qty</th><th className="pb-2 text-right font-normal">Price</th><th className="pb-2 text-right font-normal">Amount</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((it, i) => (
                <tr key={i} className="border-t border-border align-top">
                  <td className="py-2 pr-2">
                    {it.name}
                    {(it.variant_name || it.addons.length > 0) && <span className="block text-xs text-muted-foreground">{[it.variant_name, ...it.addons.map((a) => a.name)].filter(Boolean).join(" · ")}</span>}
                  </td>
                  <td className="py-2 text-center tabular-nums">{it.quantity}</td>
                  <td className="py-2 text-right tabular-nums">{inr(it.unit_price)}</td>
                  <td className="py-2 text-right tabular-nums">{inr(it.unit_price * it.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <dl className="mt-4 space-y-1.5 border-t border-border pt-4 text-sm">
            <div className="flex justify-between text-muted-foreground"><dt>Subtotal</dt><dd className="tabular-nums">{inr(b.subtotal)}</dd></div>
            <div className="flex justify-between text-muted-foreground"><dt>Taxes ({b.tax_percent}%)</dt><dd className="tabular-nums">{inr(b.tax_amount)}</dd></div>
            {b.service_charge > 0 && <div className="flex justify-between text-muted-foreground"><dt>Service charge</dt><dd className="tabular-nums">{inr(b.service_charge)}</dd></div>}
            {b.discount > 0 && <div className="flex justify-between text-veg"><dt>Discount</dt><dd className="tabular-nums">− {inr(b.discount)}</dd></div>}
            <div className="flex justify-between pt-2 text-lg font-semibold"><dt>Grand total</dt><dd className="tabular-nums">{inr(b.total)}</dd></div>
          </dl>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-background px-4 py-3 text-sm">
            <span className="text-muted-foreground">Payment {b.payment_method ? `· ${PAYMENT_METHOD_LABEL[b.payment_method]}` : ""}</span>
            <Pill tone={PAYMENT_TONE[b.payment_status] ?? "neutral"}>{PAYMENT_STATUS_LABEL[b.payment_status]}</Pill>
            {b.transaction_reference && <span className="w-full text-xs text-muted-foreground">Transaction reference: {b.transaction_reference}</span>}
          </div>
        </section>

        {paid ? (
          <>
            <div className="no-print flex items-center gap-3 rounded-2xl border border-veg/40 bg-veg/10 p-4 text-sm">
              <CheckCircle2 className="size-5 shrink-0 text-veg" />
              <span className="flex-1">Payment received. This is your receipt.</span>
              <Button variant="outline" size="sm" className="rounded-full" onClick={() => window.print()}><Printer /> Print</Button>
            </div>
            <Feedback bill={b} billToken={billToken} onDone={() => void bill.refetch()} />
          </>
        ) : b.payment_status === "refunded" ? null : (
          <section className="no-print space-y-3 rounded-3xl border border-border bg-card p-6">
            <h2 className="font-semibold">Choose how to pay</h2>
            {b.payment_status === "pending" && b.payment_method && b.payment_method !== "online" && (
              <p className="rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm text-warning">
                {b.payment_method === "cash_counter" ? `Please pay ${inr(b.total)} at the counter.` : `Your waiter will collect ${inr(b.total)} at your table.`} This page updates once our staff confirm the payment.
              </p>
            )}
            {b.payment_status === "failed" && <p className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">The last payment did not go through. Please try again or pay by cash.</p>}
            {setupRequired && (
              <p className="flex gap-2 rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm text-warning">
                <AlertTriangle className="size-4 shrink-0" /> Online payment isn't set up at this restaurant yet. Please pay by cash.
              </p>
            )}
            <div className="grid gap-2">
              {b.online_payment_enabled && (
                <PayOption icon={CreditCard} label="Pay Online" hint="UPI, cards, net banking and wallets" active={b.payment_method === "online"} disabled={online.isPending} onClick={() => online.mutate()} />
              )}
              {b.cash_enabled && (
                <>
                  <PayOption icon={Banknote} label="Cash at Counter" hint="Pay at the billing counter" active={b.payment_method === "cash_counter"} disabled={cash.isPending} onClick={() => cash.mutate("cash_counter")} />
                  <PayOption icon={HandCoins} label="Cash to Waiter" hint="Your waiter collects at the table" active={b.payment_method === "cash_waiter"} disabled={cash.isPending} onClick={() => cash.mutate("cash_waiter")} />
                </>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function PayOption({ icon: Icon, label, hint, active, disabled, onClick }: { icon: typeof CreditCard; label: string; hint: string; active: boolean; disabled: boolean; onClick: () => void }) {
  return (
    <Button type="button" variant="outline" disabled={disabled} onClick={onClick} aria-pressed={active} className={cn("h-auto min-h-16 justify-start gap-3 whitespace-normal rounded-2xl border px-4 py-3 text-left transition-colors disabled:opacity-60", active ? "border-primary bg-primary/10" : "border-border hover:bg-secondary")}>
      <Icon className={cn("size-5", active ? "text-primary" : "text-muted-foreground")} />
      <span><span className="block text-sm font-medium">{label}</span><span className="block text-xs text-muted-foreground">{hint}</span></span>
    </Button>
  );
}

function Stars({ label, value, onChange, big = false }: { label: string; value: number; onChange: (v: number) => void; big?: boolean }) {
  return (
    <div className={cn("flex items-center justify-between gap-3", big && "flex-col")}>
      <span className={cn("text-sm", big ? "font-medium" : "text-muted-foreground")}>{label}</span>
      <div className="flex gap-1" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => onChange(n)} className="p-1">
            <Star className={cn(big ? "size-9" : "size-6", n <= value ? "fill-primary text-primary" : "text-border")} />
          </button>
        ))}
      </div>
    </div>
  );
}

function Feedback({ bill, billToken, onDone }: { bill: CustomerBill; billToken: string; onDone: () => void }) {
  const [r, setR] = useState({ overall: 0, food: 0, service: 0, ambience: 0, comment: "" });
  const [reviewUrl, setReviewUrl] = useState<string | null>(null);
  const send = useMutation({
    mutationFn: () => submitFeedback(billToken, r),
    onSuccess: (res) => { setReviewUrl(res.google_review_url); onDone(); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const url = reviewUrl ?? bill.google_review_url;

  if (bill.feedback_submitted || reviewUrl !== null) {
    return (
      <section className="no-print space-y-3 rounded-3xl border border-border bg-card p-6 text-center">
        <h2 className="text-lg font-semibold">Thank you for your feedback!</h2>
        <p className="text-sm text-muted-foreground">It helps us serve you better. If you'd like, you can also share your experience on Google.</p>
        {url && <Button asChild className="h-11 rounded-full"><a href={url} target="_blank" rel="noopener noreferrer"><ExternalLink /> Review us on Google</a></Button>}
      </section>
    );
  }
  return (
    <section className="no-print space-y-5 rounded-3xl border border-border bg-card p-6">
      <div className="text-center">
        <h2 className="text-lg font-semibold">Thank You for Dining at Mahaveer Kitchen!</h2>
        <p className="mt-1 text-sm text-muted-foreground">How was your experience?</p>
      </div>
      <Stars big label="Overall" value={r.overall} onChange={(v) => setR({ ...r, overall: v })} />
      <div className="space-y-2 rounded-2xl border border-border bg-background p-4">
        <Stars label="Food quality" value={r.food} onChange={(v) => setR({ ...r, food: v })} />
        <Stars label="Service" value={r.service} onChange={(v) => setR({ ...r, service: v })} />
        <Stars label="Ambience" value={r.ambience} onChange={(v) => setR({ ...r, ambience: v })} />
      </div>
      <Textarea value={r.comment} maxLength={1000} onChange={(e) => setR({ ...r, comment: e.target.value })} placeholder="Tell us more (optional)" className="bg-background" />
      <Button className="h-11 w-full rounded-full" disabled={r.overall === 0 || send.isPending} onClick={() => send.mutate()}>{send.isPending ? "Sending…" : "Submit feedback"}</Button>
    </section>
  );
}
