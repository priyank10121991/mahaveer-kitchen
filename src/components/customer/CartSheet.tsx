import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Banknote, CreditCard, HandCoins, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Empty, Stepper } from "@/components/app/bits";
import { inr, errorMessage, tableLabel } from "@/lib/format";
import { computeTotals } from "@/lib/pricing";
import { attachOrderPhone, placeOrder, type TableContext } from "@/lib/customer-api";
import { normalizePhone } from "@/lib/whatsapp-rules";
import { sendPendingWhatsApp } from "@/lib/whatsapp.functions";
import type { useCart } from "@/lib/cart";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cart: ReturnType<typeof useCart>;
  ctx: TableContext;
  tableToken: string;
  onOrderFailed: () => void;
};

const METHODS = [
  { id: "online", label: "Pay online", hint: "UPI, cards and wallets", icon: CreditCard },
  { id: "cash_counter", label: "Cash at counter", hint: "Pay at the billing counter", icon: Banknote },
  { id: "cash_waiter", label: "Cash to waiter", hint: "Your waiter collects at the table", icon: HandCoins },
] as const;

export function CartSheet({ open, onOpenChange, cart, ctx, tableToken, onOrderFailed }: Props) {
  const navigate = useNavigate();
  const methods = METHODS.filter((m) => (m.id === "online" ? ctx.online_payment_enabled : ctx.cash_enabled));
  const [method, setMethod] = useState<string>(methods.find((m) => m.id === "cash_counter")?.id ?? methods[0]?.id ?? "");
  const [notes, setNotes] = useState("");
  const [phone, setPhone] = useState("");
  const sendWhatsApp = useServerFn(sendPendingWhatsApp);
  const totals = computeTotals(cart.subtotal, ctx.tax_percent, ctx.service_charge_percent);

  const order = useMutation({
    mutationFn: async () => {
      // An empty number is fine; a number that was typed must be usable before the order goes in.
      const digits = ctx.whatsapp_updates && phone.trim() ? normalizePhone(phone) : null;
      if (ctx.whatsapp_updates && phone.trim() && !digits) throw new Error("Please enter a valid 10-digit mobile number, or leave it empty.");
      const res = await placeOrder(tableToken, cart.lines, method, notes.trim());
      if (digits) {
        // The order is already placed; a WhatsApp problem must never undo or block it.
        void attachOrderPhone(res.order_token, digits).then(() => sendWhatsApp()).catch(() => undefined);
      }
      return res;
    },
    onSuccess: (res) => {
      cart.clear();
      setNotes("");
      onOpenChange(false);
      toast.success(`Order #${res.order_number} sent to the restaurant`);
      void navigate({ to: "/order/$orderToken", params: { orderToken: res.order_token } });
    },
    onError: (e) => {
      toast.error(errorMessage(e));
      if (errorMessage(e).includes("mobile number")) return;
      onOrderFailed();
    },
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 border-border bg-surface p-0 sm:max-w-md">
        <SheetHeader className="border-b border-border p-5 text-left">
          <SheetTitle>Your order</SheetTitle>
          <SheetDescription>{tableLabel(ctx.table_number)} · {cart.count} {cart.count === 1 ? "item" : "items"}</SheetDescription>
        </SheetHeader>

        {cart.lines.length === 0 ? (
          <div className="p-5">
            <Empty icon={<ShoppingBag className="size-6" />} title="Your cart is empty" hint="Add dishes from the menu to place an order." />
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-6 overflow-y-auto p-5">
              <ul className="space-y-4">
                {cart.lines.map((l) => (
                  <li key={l.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{l.name}</p>
                      {(l.variantName || l.addonNames.length > 0) && (
                        <p className="text-xs text-muted-foreground">{[l.variantName, ...l.addonNames].filter(Boolean).join(" · ")}</p>
                      )}
                      {l.notes && <p className="mt-0.5 text-xs italic text-muted-foreground">“{l.notes}”</p>}
                      <p className="mt-1 text-sm tabular-nums text-muted-foreground">{inr(l.unitPrice * l.quantity)}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Stepper value={l.quantity} onChange={(v) => cart.setQuantity(l.key, v)} />
                      <Button variant="ghost" size="icon" aria-label={`Remove ${l.name}`} onClick={() => cart.setQuantity(l.key, 0)}>
                        <Trash2 className="text-muted-foreground" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="space-y-2">
                <Label htmlFor="order-notes">Cooking instructions for the kitchen</Label>
                <Textarea id="order-notes" value={notes} maxLength={500} onChange={(e) => setNotes(e.target.value)} placeholder="Anything we should know?" className="min-h-16 bg-background" />
              </div>

              {ctx.whatsapp_updates && (
                <div className="space-y-2">
                  <Label htmlFor="order-phone">WhatsApp number (optional)</Label>
                  <Input id="order-phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98765 43210" className="bg-background" />
                  <p className="text-xs text-muted-foreground">We'll send your order confirmation and a feedback link on WhatsApp. Nothing else.</p>
                </div>
              )}

              <div className="space-y-2">
                <p className="text-sm font-medium">How would you like to pay?</p>
                <div className="grid gap-2">
                  {methods.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={method === m.id}
                      onClick={() => setMethod(m.id)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors",
                        method === m.id ? "border-primary bg-primary/10" : "border-border hover:bg-card",
                      )}
                    >
                      <m.icon className={cn("size-5", method === m.id ? "text-primary" : "text-muted-foreground")} />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium">{m.label}</span>
                        <span className="block text-xs text-muted-foreground">{m.hint}</span>
                      </span>
                    </button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">You pay after your meal, when you ask for the bill.</p>
              </div>
            </div>

            <div className="space-y-3 border-t border-border p-5">
              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between text-muted-foreground"><dt>Subtotal</dt><dd className="tabular-nums">{inr(totals.subtotal)}</dd></div>
                <div className="flex justify-between text-muted-foreground"><dt>Taxes ({ctx.tax_percent}%)</dt><dd className="tabular-nums">{inr(totals.tax)}</dd></div>
                {ctx.service_charge_percent > 0 && (
                  <div className="flex justify-between text-muted-foreground"><dt>Service charge ({ctx.service_charge_percent}%)</dt><dd className="tabular-nums">{inr(totals.serviceCharge)}</dd></div>
                )}
                <div className="flex justify-between pt-1 text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{inr(totals.total)}</dd></div>
              </dl>
              <Button className="h-12 w-full rounded-full text-base" disabled={order.isPending || !method || !ctx.ordering_enabled} onClick={() => order.mutate()}>
                {order.isPending ? "Placing order…" : `Place order · ${inr(totals.total)}`}
              </Button>
              {!ctx.ordering_enabled && <p className="text-center text-xs text-destructive">Ordering is closed right now.</p>}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
