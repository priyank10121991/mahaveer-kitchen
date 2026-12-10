import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, History } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ORDER_TONE, PAYMENT_TONE, Pill, SampleTag } from "@/components/app/bits";
import { ReasonDialog } from "@/components/staff/ReasonDialog";
import { useOrderStatus, type OrderRow } from "@/lib/staff-data";
import { useStaffSession } from "@/hooks/use-auth";
import { formatDateTime, formatTime, inr, tableLabel, timeAgo } from "@/lib/format";
import { ORDER_STATUS_LABEL, PAYMENT_METHOD_LABEL, PAYMENT_STATUS_LABEL, type OrderStatus } from "@/lib/order-status";

const NEXT_ACTION: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  pending: { to: "confirmed", label: "Confirm order" },
  confirmed: { to: "preparing", label: "Start cooking" },
  preparing: { to: "ready", label: "Mark ready" },
  ready: { to: "served", label: "Mark served" },
  served: { to: "completed", label: "Complete" },
};

export function OrderCard({ order }: { order: OrderRow }) {
  const { isAdmin } = useStaffSession();
  const setStatus = useOrderStatus();
  const [reasonOpen, setReasonOpen] = useState(false);
  const [open, setOpen] = useState(false);
  const status = order.status as OrderStatus;
  const next = NEXT_ACTION[status];
  const canCancel = isAdmin && ["pending", "confirmed", "preparing", "ready"].includes(status);
  const history = useQuery({
    queryKey: ["order-history", order.id, order.updated_at],
    enabled: open,
    queryFn: async () => (await supabase.from("order_status_history").select("*").eq("order_id", order.id).order("created_at")).data ?? [],
  });
  const payStatus = order.bills?.payment_status ?? "unpaid";

  return (
    <article className="rounded-2xl border border-border bg-card p-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold">#{order.order_number}</h3>
            <Pill tone="gold">{tableLabel(order.table_number)}</Pill>
            {order.is_sample && <SampleTag />}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{formatTime(order.created_at)} · {timeAgo(order.created_at)}</p>
        </div>
        <Pill tone={ORDER_TONE[status] ?? "neutral"}>{ORDER_STATUS_LABEL[status]}</Pill>
      </div>

      <ul className="mt-4 space-y-1.5 text-sm">
        {order.order_items.map((it) => (
          <li key={it.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
            <span className="tabular-nums text-muted-foreground">{it.quantity} ×</span>
            <span className="min-w-0">
              {it.name}
              {it.variant_name && <span className="text-muted-foreground"> ({it.variant_name})</span>}
              {it.notes && <span className="block text-xs italic text-warning">“{it.notes}”</span>}
            </span>
          </li>
        ))}
      </ul>
      {order.notes && <p className="mt-2 rounded-lg bg-background px-3 py-2 text-xs text-warning">Note: {order.notes}</p>}
      {order.cancel_reason && <p className="mt-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">Cancelled: {order.cancel_reason}</p>}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-sm">
        <span className="font-semibold tabular-nums">{inr(order.total)}</span>
        <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {PAYMENT_METHOD_LABEL[order.bills?.payment_method ?? order.payment_preference]}
          <Pill tone={PAYMENT_TONE[payStatus] ?? "neutral"}>{PAYMENT_STATUS_LABEL[payStatus]}</Pill>
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {next && (
          <Button size="sm" className="rounded-full" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: order.id, status: next.to })}>
            {next.label}
          </Button>
        )}
        {canCancel && (
          <Button size="sm" variant="outline" className="rounded-full text-destructive hover:text-destructive" onClick={() => setReasonOpen(true)}>
            {status === "pending" ? "Reject" : "Cancel"}
          </Button>
        )}
        <Button size="sm" variant="ghost" className="ml-auto rounded-full" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          <History /> History <ChevronDown className={open ? "rotate-180 transition-transform" : "transition-transform"} />
        </Button>
      </div>

      {open && (
        <ol className="mt-3 space-y-1.5 rounded-xl bg-background p-3 text-xs">
          {(history.data ?? []).map((h) => (
            <li key={h.id} className="flex flex-wrap justify-between gap-x-3">
              <span><span className="font-medium text-foreground">{ORDER_STATUS_LABEL[h.status as OrderStatus] ?? h.status}</span> <span className="text-muted-foreground">by {h.actor_name ?? "system"}{h.note ? ` · ${h.note}` : ""}</span></span>
              <span className="text-muted-foreground">{formatDateTime(h.created_at)}</span>
            </li>
          ))}
          {history.data?.length === 0 && <li className="text-muted-foreground">No history recorded.</li>}
        </ol>
      )}

      <ReasonDialog
        open={reasonOpen}
        title={status === "pending" ? "Reject this order?" : "Cancel this order?"}
        description={`Order #${order.order_number} for ${tableLabel(order.table_number)}. The reason is shown to the customer and saved in the order history.`}
        confirmLabel={status === "pending" ? "Reject order" : "Cancel order"}
        onCancel={() => setReasonOpen(false)}
        onConfirm={(reason) => { setReasonOpen(false); setStatus.mutate({ id: order.id, status: "cancelled", reason }); }}
      />
    </article>
  );
}
