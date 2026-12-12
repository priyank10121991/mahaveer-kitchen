import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Empty, Field, PageHeader, PAYMENT_TONE, Pill, SampleTag, Segmented } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAction, useConfirmCash } from "@/lib/staff-data";
import { useLiveTables } from "@/hooks/use-realtime";
import { formatDateTime, inr, tableLabel } from "@/lib/format";
import { PAYMENT_METHOD_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/order-status";

export const Route = createFileRoute("/_authenticated/admin/payments")({
  head: () => ({ meta: [
    { title: "Payments & Bills | Mahaveer Kitchen" },
    { name: "description", content: "Manage Mahaveer Kitchen bills and payment history." },
    { property: "og:title", content: "Payments & Bills | Mahaveer Kitchen" },
    { property: "og:description", content: "Manage Mahaveer Kitchen bills and payment history." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: PaymentsPage });

type Bill = Tables<"bills">;
const PAGE = 25;

function PaymentsPage() {
  const [tab, setTab] = useState<"open" | "all" | "transactions">("open");
  const [page, setPage] = useState(0);
  const [discountFor, setDiscountFor] = useState<Bill | null>(null);
  const confirmCash = useConfirmCash();
  useLiveTables(["bills"], [["bills"]]);

  const bills = useQuery({
    queryKey: ["bills", "list", tab, page],
    enabled: tab !== "transactions",
    queryFn: async () => {
      let q = supabase.from("bills").select("*").order("created_at", { ascending: false }).range(page * PAGE, page * PAGE + PAGE - 1);
      if (tab === "open") q = q.in("payment_status", ["unpaid", "pending", "failed"]);
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      return data;
    },
  });
  const txns = useQuery({
    queryKey: ["bills", "transactions"],
    enabled: tab === "transactions",
    queryFn: async () => (await supabase.from("payment_transactions").select("*, bills(bill_number, table_number)").order("created_at", { ascending: false }).limit(60)).data ?? [],
  });

  return (
    <>
      <PageHeader title="Payments & Bills" description="Bills, cash to collect and the payment history." />
      <div className="mb-4 max-w-md"><Segmented value={tab} onChange={(t) => { setTab(t); setPage(0); }} options={[{ id: "open", label: "To collect" }, { id: "all", label: "All bills" }, { id: "transactions", label: "Transactions" }]} /></div>

      {tab !== "transactions" && ((bills.data ?? []).length === 0 ? <Empty title={bills.isLoading ? "Loading…" : tab === "open" ? "Nothing to collect" : "No bills yet"} /> : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="text-left text-xs text-muted-foreground"><tr className="border-b border-border">
              <th className="px-4 py-3 font-normal">Bill</th><th className="px-4 py-3 font-normal">Table</th><th className="px-4 py-3 font-normal">Date</th><th className="px-4 py-3 font-normal">Method</th><th className="px-4 py-3 font-normal">Status</th><th className="px-4 py-3 text-right font-normal">Total</th><th className="px-4 py-3" />
            </tr></thead>
            <tbody>
              {(bills.data ?? []).map((b) => (
                <tr key={b.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-medium"><span className="flex items-center gap-2">#{b.bill_number}{b.is_sample && <SampleTag />}</span></td>
                  <td className="px-4 py-3">{tableLabel(b.table_number)}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{formatDateTime(b.created_at)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{b.payment_method ? PAYMENT_METHOD_LABEL[b.payment_method] : "Not chosen"}</td>
                  <td className="px-4 py-3"><Pill tone={PAYMENT_TONE[b.payment_status] ?? "neutral"}>{PAYMENT_STATUS_LABEL[b.payment_status]}</Pill></td>
                  <td className="px-4 py-3 text-right tabular-nums">{inr(b.total)}{Number(b.discount) > 0 && <span className="block text-xs text-veg">− {inr(b.discount)} discount</span>}</td>
                  <td className="px-4 py-3"><span className="flex justify-end gap-1">
                    {b.payment_status !== "paid" && b.payment_status !== "refunded" && (
                      <>
                        <Button size="sm" className="rounded-full" disabled={confirmCash.isPending} onClick={() => confirmCash.mutate(b.id)}>Confirm cash received</Button>
                        <Button size="sm" variant="outline" className="rounded-full" onClick={() => setDiscountFor(b)}>Discount</Button>
                      </>
                    )}
                    <Button asChild size="icon" variant="ghost" aria-label={`Open bill ${b.bill_number}`}><Link to="/bill/$billToken" params={{ billToken: b.public_token }} target="_blank"><ExternalLink /></Link></Button>
                  </span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      {tab !== "transactions" && (
        <div className="mt-5 flex items-center justify-center gap-3">
          <Button variant="outline" size="sm" className="rounded-full" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Newer</Button>
          <span className="text-sm text-muted-foreground">Page {page + 1}</span>
          <Button variant="outline" size="sm" className="rounded-full" disabled={(bills.data ?? []).length < PAGE} onClick={() => setPage((p) => p + 1)}>Older</Button>
        </div>
      )}

      {tab === "transactions" && (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {(txns.data ?? []).map((t) => (
            <li key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 px-5 py-3 text-sm">
              <span className="min-w-0"><span className="font-mono text-xs">{t.reference}</span><span className="block text-xs text-muted-foreground">Bill #{t.bills?.bill_number} · {t.bills ? tableLabel(t.bills.table_number) : ""} · {t.provider === "cash" ? "Cash" : "Razorpay"} · {formatDateTime(t.created_at)}{t.note ? ` · ${t.note}` : ""}</span></span>
              <span className="text-right"><span className="tabular-nums">{inr(t.amount)}</span><span className="block"><Pill tone={t.status === "paid" ? "green" : t.status === "failed" ? "red" : "amber"}>{t.status === "created" ? "Started" : PAYMENT_STATUS_LABEL[t.status]}</Pill></span></span>
            </li>
          ))}
          {txns.data?.length === 0 && <li className="px-5 py-8 text-center text-sm text-muted-foreground">No payments recorded yet. Sample bills don't carry transactions.</li>}
        </ul>
      )}
      {discountFor && <DiscountDialog bill={discountFor} onClose={() => setDiscountFor(null)} />}
    </>
  );
}

function DiscountDialog({ bill, onClose }: { bill: Bill; onClose: () => void }) {
  const [amount, setAmount] = useState(String(bill.discount));
  const save = useAction(() => supabase.rpc("staff_apply_discount", { _bill_id: bill.id, _amount: Number(amount) || 0 }), { success: "Discount applied", invalidate: [["bills"]] });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="border-border bg-surface sm:max-w-sm">
        <DialogHeader><DialogTitle>Discount on bill #{bill.bill_number}</DialogTitle><DialogDescription>Subtotal {inr(bill.subtotal)}. The customer's bill updates straight away.</DialogDescription></DialogHeader>
        <Field label="Discount amount (₹)"><Input type="number" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} className="bg-background" /></Field>
        <DialogFooter><Button variant="ghost" onClick={onClose}>Cancel</Button><Button disabled={save.isPending || Number(amount) < 0} onClick={() => save.mutate(undefined, { onSuccess: onClose })}>Apply</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
