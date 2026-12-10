import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Check, Clock, ReceiptText, UtensilsCrossed, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/app/Logo";
import { Empty, ORDER_TONE, Pill } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { getOrder, recallTableToken, requestBillByOrder } from "@/lib/customer-api";
import { useBroadcast } from "@/hooks/use-realtime";
import { errorMessage, formatTime, inr, tableLabel } from "@/lib/format";
import { ORDER_STATUS_LABEL, PAYMENT_METHOD_LABEL, TRACK_STEPS, trackIndex } from "@/lib/order-status";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/order/$orderToken")({
  head: () => ({
    meta: [
      { title: "Track your order | Mahaveer Kitchen" },
      { name: "description", content: "Live status of your order at Mahaveer Kitchen." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Track your order | Mahaveer Kitchen" },
      { property: "og:description", content: "Live status of your order at Mahaveer Kitchen." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OrderPage,
});

const STATUS_COPY: Record<string, string> = {
  pending: "We've sent your order to the restaurant. It will be confirmed in a moment.",
  confirmed: "Your order is confirmed and on its way to the kitchen.",
  preparing: "Our chefs are preparing your food.",
  ready: "Your food is ready and will be at your table shortly.",
  served: "Enjoy your meal! Ask for the bill whenever you're ready.",
  completed: "Thank you for dining with us.",
  cancelled: "This order was cancelled by the restaurant.",
};

function OrderPage() {
  const { orderToken } = Route.useParams();
  const navigate = useNavigate();
  const [tableToken, setTableToken] = useState<string | null>(null);
  useEffect(() => setTableToken(recallTableToken()), []);

  const order = useQuery({ queryKey: ["order", orderToken], queryFn: () => getOrder(orderToken), refetchInterval: 45_000 });
  useBroadcast(`order-${orderToken}`, () => void order.refetch());

  const bill = useMutation({
    mutationFn: () => requestBillByOrder(orderToken),
    onSuccess: (res) => void navigate({ to: "/bill/$billToken", params: { billToken: res.bill_token } }),
    onError: (e) => toast.error(errorMessage(e)),
  });

  const o = order.data;
  const menuLink = tableToken ? (
    <Button asChild variant="outline" className="h-11 flex-1 rounded-full"><Link to="/menu/$tableToken" params={{ tableToken }}><UtensilsCrossed /> Order more</Link></Button>
  ) : null;

  return (
    <div className="min-h-screen bg-background pb-16">
      <header className="glass sticky top-0 z-30 border-b border-border">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3">
          <Logo />
          {o && <Pill tone="gold" className="px-3 py-1 text-sm">{tableLabel(o.table_number)}</Pill>}
        </div>
      </header>
      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-6">
        {order.isLoading && <div className="h-64 animate-pulse rounded-3xl bg-card" />}
        {!order.isLoading && !o && <Empty title="We couldn't find this order" hint="Please open the link from your table again or ask our staff." />}
        {o && (
          <>
            <section className="rounded-3xl border border-border bg-card p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm text-muted-foreground">Order #{o.order_number}</p>
                  <h1 className="mt-1 text-2xl font-semibold tracking-tight" aria-live="polite">{ORDER_STATUS_LABEL[o.status]}</h1>
                </div>
                <Pill tone={ORDER_TONE[o.status] ?? "neutral"}>Updated {formatTime(o.updated_at)}</Pill>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{STATUS_COPY[o.status]}</p>

              {o.status === "cancelled" ? (
                <div className="mt-5 flex gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
                  <XCircle className="size-5 shrink-0 text-destructive" />
                  <div>
                    <p className="font-medium text-destructive">Reason from the restaurant</p>
                    <p className="mt-0.5 text-foreground">{o.cancel_reason ?? "No reason was given. Please ask our staff."}</p>
                  </div>
                </div>
              ) : (
                <>
                  {["pending", "confirmed", "preparing"].includes(o.status) && (
                    <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5 text-sm">
                      <Clock className="size-4 text-primary" /> Estimated preparation time: about {o.est_minutes} min
                    </p>
                  )}
                  <ol className="mt-6 space-y-0">
                    {TRACK_STEPS.map((step, i) => {
                      const reached = i <= trackIndex(o.status);
                      const current = i === trackIndex(o.status) && o.status !== "completed" && o.status !== "served";
                      const at = o.history.find((h) => h.status === step.status)?.created_at;
                      return (
                        <li key={step.status} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4">
                          <div className="flex flex-col items-center">
                            <span className={cn("flex size-8 items-center justify-center rounded-full border text-xs font-semibold", reached ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground", current && "pulse-ring")}>
                              {reached ? <Check className="size-4" /> : i + 1}
                            </span>
                            {i < TRACK_STEPS.length - 1 && <span className={cn("my-1 h-8 w-px", i < trackIndex(o.status) ? "bg-primary" : "bg-border")} />}
                          </div>
                          <div className="pt-1">
                            <p className={cn("text-sm font-medium", !reached && "text-muted-foreground")}>{step.label}</p>
                            {at && <p className="text-xs text-muted-foreground">{formatTime(at)}</p>}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </>
              )}
            </section>

            <section className="rounded-3xl border border-border bg-card p-6">
              <h2 className="text-sm font-semibold">Your items</h2>
              <ul className="mt-3 divide-y divide-border">
                {o.items.map((it, i) => (
                  <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-3 py-3 text-sm">
                    <span className="tabular-nums text-muted-foreground">{it.quantity} ×</span>
                    <span className="min-w-0">
                      <span className="block font-medium">{it.name}</span>
                      {(it.variant_name || it.addons.length > 0) && <span className="block text-xs text-muted-foreground">{[it.variant_name, ...it.addons.map((a) => a.name)].filter(Boolean).join(" · ")}</span>}
                      {it.notes && <span className="block text-xs italic text-muted-foreground">“{it.notes}”</span>}
                    </span>
                    <span className="tabular-nums">{inr(it.unit_price * it.quantity)}</span>
                  </li>
                ))}
              </ul>
              {o.notes && <p className="mt-2 rounded-xl bg-background p-3 text-sm text-muted-foreground">Note for the kitchen: {o.notes}</p>}
              <dl className="mt-4 space-y-1.5 border-t border-border pt-4 text-sm">
                <div className="flex justify-between text-muted-foreground"><dt>Subtotal</dt><dd className="tabular-nums">{inr(o.subtotal)}</dd></div>
                <div className="flex justify-between text-muted-foreground"><dt>Taxes</dt><dd className="tabular-nums">{inr(o.tax_amount)}</dd></div>
                {o.service_charge > 0 && <div className="flex justify-between text-muted-foreground"><dt>Service charge</dt><dd className="tabular-nums">{inr(o.service_charge)}</dd></div>}
                <div className="flex justify-between pt-1 text-base font-semibold"><dt>Order total</dt><dd className="tabular-nums">{inr(o.total)}</dd></div>
                <div className="flex justify-between text-muted-foreground"><dt>Payment preference</dt><dd>{PAYMENT_METHOD_LABEL[o.payment_preference]}</dd></div>
              </dl>
            </section>

            <div className="flex flex-wrap gap-3">
              {menuLink}
              {o.bill_token ? (
                <Button asChild className="h-11 flex-1 rounded-full"><Link to="/bill/$billToken" params={{ billToken: o.bill_token }}><ReceiptText /> {o.bill_status === "paid" ? "View receipt" : "View bill"}</Link></Button>
              ) : (
                !["pending", "cancelled"].includes(o.status) && (
                  <Button className="h-11 flex-1 rounded-full" disabled={bill.isPending} onClick={() => bill.mutate()}><ReceiptText /> {bill.isPending ? "Preparing bill…" : "Request bill"}</Button>
                )
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
