import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Copy, Download, ExternalLink, Plus, Printer, QrCode, RefreshCw, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Empty, Field, ORDER_TONE, PageHeader, Pill, SelectBox, TABLE_TONE } from "@/components/app/bits";
import { ConfirmButton } from "@/components/staff/ConfirmButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { downloadFile, liveOrdersQuery, staffQuery, tablesQuery, useAction } from "@/lib/staff-data";
import { qrDataUrl, tableUrl } from "@/lib/qr";
import { errorMessage, formatDateTime, inr, tableLabel } from "@/lib/format";
import { ORDER_STATUS_LABEL, TABLE_STATUS_LABEL, type OrderStatus } from "@/lib/order-status";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin/tables")({
  head: () => ({ meta: [
    { title: "Tables & QR Codes | Mahaveer Kitchen" },
    { name: "description", content: "Manage Mahaveer Kitchen tables and secure ordering QR codes." },
    { property: "og:title", content: "Tables & QR Codes | Mahaveer Kitchen" },
    { property: "og:description", content: "Manage Mahaveer Kitchen tables and secure ordering QR codes." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: TablesPage });

type TableRow = Tables<"tables">;
const qrTokensQuery = {
  queryKey: ["qr-tokens"],
  queryFn: async () => (await supabase.from("table_qr_tokens").select("*").order("created_at", { ascending: false })).data ?? [],
} as const;

function TablesPage() {
  const tables = useQuery(tablesQuery);
  const tokens = useQuery(qrTokensQuery);
  const staff = useQuery(staffQuery);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zipping, setZipping] = useState(false);

  const addTable = useAction(
    () => {
      const next = Math.max(0, ...(tables.data ?? []).map((t) => t.number)) + 1;
      return supabase.from("tables").insert({ number: next, capacity: 4 });
    },
    { success: "Table added with its own QR code", invalidate: [["tables"], ["qr-tokens"]] },
  );

  const activeToken = (tableId: string) => (tokens.data ?? []).find((t) => t.table_id === tableId && t.is_active)?.token ?? null;
  const waiterName = (id: string | null) => (staff.data ?? []).find((s) => s.id === id)?.name ?? null;
  const selected = (tables.data ?? []).find((t) => t.id === selectedId) ?? null;

  const downloadAll = async () => {
    setZipping(true);
    try {
      const JSZip = (await import("jszip")).default;
      const zip = new JSZip();
      for (const t of tables.data ?? []) {
        const token = activeToken(t.id);
        if (!token) continue;
        const url = await qrDataUrl(tableUrl(token), 800);
        zip.file(`mahaveer-kitchen-table-${String(t.number).padStart(2, "0")}.png`, url.split(",")[1] ?? "", { base64: true });
      }
      downloadFile("mahaveer-kitchen-qr-codes.zip", await zip.generateAsync({ type: "blob" }));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setZipping(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Tables & QR Codes"
        description="Your floor at a glance. Tap a table to manage it and its QR code."
        actions={
          <>
            <Button variant="outline" className="rounded-full" disabled={zipping} onClick={downloadAll}><Download /> {zipping ? "Preparing…" : "Download all QR codes"}</Button>
            <Button asChild variant="outline" className="rounded-full"><Link to="/qr-print" target="_blank"><Printer /> Print table stands</Link></Button>
            <Button className="rounded-full" disabled={addTable.isPending} onClick={() => addTable.mutate(undefined)}><Plus /> Add table</Button>
          </>
        }
      />
      <div className="mb-4 flex flex-wrap gap-2">
        {Object.entries(TABLE_STATUS_LABEL).map(([k, v]) => <Pill key={k} tone={TABLE_TONE[k] ?? "neutral"}>{v}</Pill>)}
      </div>
      {(tables.data ?? []).length === 0 ? <Empty title={tables.isLoading ? "Loading tables…" : "No tables yet"} hint="Add your first table to get its QR code." /> : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {(tables.data ?? []).map((t) => (
            <button key={t.id} type="button" onClick={() => setSelectedId(t.id)} className={cn("flex aspect-[5/4] flex-col justify-between rounded-2xl border bg-card p-4 text-left transition-colors hover:border-primary/60", t.status === "available" ? "border-border" : "border-primary/30")}>
              <span className="flex items-start justify-between gap-2">
                <span className="text-2xl font-semibold tracking-tight tabular-nums">{String(t.number).padStart(2, "0")}</span>
                {!activeToken(t.id) && <Pill tone="red">QR off</Pill>}
              </span>
              <span className="space-y-1.5">
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><Users className="size-3.5" /> {t.capacity} seats{waiterName(t.waiter_id) ? ` · ${waiterName(t.waiter_id)}` : ""}</span>
                <Pill tone={TABLE_TONE[t.status] ?? "neutral"}>{TABLE_STATUS_LABEL[t.status]}</Pill>
              </span>
            </button>
          ))}
        </div>
      )}
      <p className="mt-4 text-xs text-muted-foreground">
        QR codes open this address: <span className="font-mono">{typeof window !== "undefined" ? window.location.origin : ""}</span>. Print them from your published site so they point to your live address.
      </p>
      {selected && <TableDialog table={selected} token={activeToken(selected.id)} staff={staff.data ?? []} onClose={() => setSelectedId(null)} />}
    </>
  );
}

function TableDialog({ table, token, staff, onClose }: { table: TableRow; token: string | null; staff: Tables<"staff_members">[]; onClose: () => void }) {
  const [qr, setQr] = useState<string | null>(null);
  const [capacity, setCapacity] = useState(String(table.capacity));
  const [billToken, setBillToken] = useState<string | null>(null);
  const live = useQuery(liveOrdersQuery);
  const history = useQuery({
    queryKey: ["orders", "table-history", table.id],
    queryFn: async () => (await supabase.from("orders").select("id, order_number, status, total, created_at").eq("table_id", table.id).order("created_at", { ascending: false }).limit(8)).data ?? [],
  });

  useEffect(() => {
    setQr(null);
    if (!token) return;
    let off = false;
    void qrDataUrl(tableUrl(token)).then((u) => { if (!off) setQr(u); });
    return () => { off = true; };
  }, [token]);

  const update = useAction((patch: { status?: string; capacity?: number; waiter_id?: string | null }) => supabase.from("tables").update(patch).eq("id", table.id), { success: "Table updated", invalidate: [["tables"]] });
  const regenerate = useAction(() => supabase.rpc("staff_regenerate_qr", { _table_id: table.id }), { success: "New QR code created. The old one no longer works.", invalidate: [["qr-tokens"]] });
  const deactivate = useAction(() => supabase.from("table_qr_tokens").update({ is_active: false }).eq("table_id", table.id).eq("is_active", true), { success: "QR code switched off", invalidate: [["qr-tokens"]] });
  const remove = useAction(() => supabase.from("tables").delete().eq("id", table.id), { success: "Table deleted", invalidate: [["tables"], ["qr-tokens"]] });
  const bill = useAction(
    async () => {
      const res = await supabase.rpc("staff_generate_bill", { _table_id: table.id });
      if (!res.error) setBillToken(res.data);
      return res;
    },
    { success: "Bill generated", invalidate: [["bills"], ["tables"], ["orders"]] },
  );

  const current = (live.data ?? []).filter((o) => o.table_id === table.id && ["pending", "confirmed", "preparing", "ready", "served"].includes(o.status));

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto border-border bg-surface sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">{tableLabel(table.number)} <Pill tone={TABLE_TONE[table.status] ?? "neutral"}>{TABLE_STATUS_LABEL[table.status]}</Pill></DialogTitle>
          <DialogDescription>Table ID {table.id.slice(0, 8)} · {table.capacity} seats</DialogDescription>
        </DialogHeader>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-4">
            <Field label="Status">
              <SelectBox value={table.status} onChange={(e) => update.mutate({ status: e.target.value })}>
                {Object.entries(TABLE_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </SelectBox>
            </Field>
            <Field label="Assigned waiter">
              <SelectBox value={table.waiter_id ?? ""} onChange={(e) => update.mutate({ waiter_id: e.target.value || null })}>
                <option value="">No one</option>
                {staff.filter((s) => s.role === "waiter" && s.is_active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </SelectBox>
            </Field>
            <Field label="Seating capacity">
              <div className="flex gap-2">
                <Input type="number" min={1} max={30} value={capacity} onChange={(e) => setCapacity(e.target.value)} className="bg-background" />
                <Button variant="outline" disabled={!Number(capacity) || Number(capacity) === table.capacity} onClick={() => update.mutate({ capacity: Number(capacity) })}>Save</Button>
              </div>
            </Field>

            <div>
              <p className="mb-2 text-sm font-medium">Current orders</p>
              {current.length === 0 ? <p className="text-sm text-muted-foreground">No active order.</p> : (
                <ul className="space-y-1.5 text-sm">
                  {current.map((o) => (
                    <li key={o.id} className="flex items-center justify-between gap-2"><span>#{o.order_number} · {inr(o.total)}</span><Pill tone={ORDER_TONE[o.status] ?? "neutral"}>{ORDER_STATUS_LABEL[o.status as OrderStatus]}</Pill></li>
                  ))}
                </ul>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" className="rounded-full" disabled={bill.isPending} onClick={() => bill.mutate(undefined)}>Generate bill</Button>
                {billToken && <Button asChild size="sm" variant="ghost" className="rounded-full"><Link to="/bill/$billToken" params={{ billToken }} target="_blank"><ExternalLink /> Open bill</Link></Button>}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium">Table history</p>
              <ul className="space-y-1 text-xs text-muted-foreground">
                {(history.data ?? []).map((o) => <li key={o.id} className="flex justify-between gap-2"><span>#{o.order_number} · {formatDateTime(o.created_at)}</span><span>{inr(o.total)} · {ORDER_STATUS_LABEL[o.status as OrderStatus]}</span></li>)}
                {history.data?.length === 0 && <li>No orders yet.</li>}
              </ul>
            </div>
          </div>

          <div className="space-y-3">
            <p className="flex items-center gap-2 text-sm font-medium"><QrCode className="size-4 text-primary" /> QR code</p>
            {token ? (
              <>
                <div className="flex justify-center rounded-2xl bg-paper p-4">{qr ? <img src={qr} alt={`QR code for ${tableLabel(table.number)}`} width={220} height={220} /> : <div className="size-[220px]" />}</div>
                <p className="break-all rounded-lg bg-background p-2 font-mono text-[11px] text-muted-foreground">{tableUrl(token)}</p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" className="rounded-full" disabled={!qr} onClick={() => qr && void fetch(qr).then((r) => r.blob()).then((b) => downloadFile(`mahaveer-kitchen-table-${String(table.number).padStart(2, "0")}.png`, b))}><Download /> Download</Button>
                  <Button size="sm" variant="outline" className="rounded-full" onClick={() => void navigator.clipboard.writeText(tableUrl(token)).then(() => toast.success("Link copied"))}><Copy /> Copy link</Button>
                  <Button asChild size="sm" variant="outline" className="rounded-full"><Link to="/qr-print" search={{ table: table.number }} target="_blank"><Printer /> Print stand</Link></Button>
                </div>
                <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                  <ConfirmButton onConfirm={() => regenerate.mutate(undefined)} confirmLabel="Old code will stop working. Confirm"><RefreshCw /> Regenerate</ConfirmButton>
                  <ConfirmButton onConfirm={() => deactivate.mutate(undefined)} confirmLabel="Confirm switch off">Deactivate</ConfirmButton>
                </div>
              </>
            ) : (
              <div className="space-y-3 rounded-2xl border border-dashed border-border p-5 text-sm text-muted-foreground">
                <p>This table's QR code is switched off. Customers can't order from it.</p>
                <Button size="sm" className="rounded-full" disabled={regenerate.isPending} onClick={() => regenerate.mutate(undefined)}><RefreshCw /> Create new QR code</Button>
              </div>
            )}
            <div className="border-t border-border pt-3">
              <ConfirmButton onConfirm={() => { remove.mutate(undefined); onClose(); }} confirmLabel="Delete table for good">Delete table</ConfirmButton>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
