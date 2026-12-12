import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Boxes, PackageX, Pencil, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Empty, Field, PageHeader, Pill, SampleTag, Segmented, SelectBox, Stat } from "@/components/app/bits";
import { ConfirmButton } from "@/components/staff/ConfirmButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { inventoryQuery, stockState, useAction } from "@/lib/staff-data";
import { useLiveTables } from "@/hooks/use-realtime";
import { formatDateTime, inr } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/inventory")({
  head: () => ({ meta: [
    { title: "Inventory & Stock | Mahaveer Kitchen" },
    { name: "description", content: "Manage ingredient stock and purchases at Mahaveer Kitchen." },
    { property: "og:title", content: "Inventory & Stock | Mahaveer Kitchen" },
    { property: "og:description", content: "Manage ingredient stock and purchases at Mahaveer Kitchen." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: InventoryPage });

type Inv = Tables<"inventory_items">;
const KEYS = [["inventory"], ["inventory-history"], ["admin-menu"], ["public-menu"]];
const TYPE_LABEL: Record<string, string> = { purchase: "Purchase", add: "Stock added", reduce: "Stock reduced", adjust: "Adjustment", order_deduction: "Used in order" };

function InventoryPage() {
  const [tab, setTab] = useState<"stock" | "history" | "suppliers">("stock");
  const [stockFor, setStockFor] = useState<Inv | null>(null);
  const [editing, setEditing] = useState<Inv | "new" | null>(null);
  const inventory = useQuery(inventoryQuery);
  const history = useQuery({
    queryKey: ["inventory-history"],
    queryFn: async () => (await supabase.from("inventory_transactions").select("*, inventory_items(name, unit)").order("created_at", { ascending: false }).limit(80)).data ?? [],
  });
  useLiveTables(["inventory_items"], [["inventory"], ["inventory-history"]]);

  const items = inventory.data ?? [];
  const low = items.filter((i) => stockState(i) === "low");
  const out = items.filter((i) => stockState(i) === "out");
  const suppliers = [...new Set(items.map((i) => i.supplier).filter(Boolean))].sort();
  const purchases = (history.data ?? []).filter((h) => h.type === "purchase");

  return (
    <>
      <PageHeader title="Inventory / Stock" description="Ingredients, stock levels and purchases. Dishes linked to an ingredient go out of stock automatically." actions={<Button className="rounded-full" onClick={() => setEditing("new")}><Plus /> Add ingredient</Button>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Ingredients" value={items.length} icon={<Boxes className="size-4" />} />
        <Stat label="Low stock" value={low.length} hint={low.map((i) => i.name).join(", ") || "None"} icon={<AlertTriangle className="size-4 text-warning" />} />
        <Stat label="Out of stock" value={out.length} hint={out.map((i) => i.name).join(", ") || "None"} icon={<PackageX className="size-4 text-destructive" />} />
      </div>
      <div className="mb-4 max-w-md"><Segmented value={tab} onChange={setTab} options={[{ id: "stock", label: "Stock" }, { id: "history", label: "History" }, { id: "suppliers", label: "Suppliers & purchases" }]} /></div>

      {tab === "stock" && (items.length === 0 ? <Empty title={inventory.isLoading ? "Loading…" : "No ingredients yet"} /> : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="text-left text-xs text-muted-foreground"><tr className="border-b border-border">
              <th className="px-4 py-3 font-normal">Ingredient</th><th className="px-4 py-3 font-normal">SKU</th><th className="px-4 py-3 text-right font-normal">Current stock</th><th className="px-4 py-3 text-right font-normal">Minimum</th><th className="px-4 py-3 text-right font-normal">Purchase price</th><th className="px-4 py-3 font-normal">Supplier</th><th className="px-4 py-3 font-normal">Last updated</th><th className="px-4 py-3" />
            </tr></thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-medium"><span className="flex flex-wrap items-center gap-2">{i.name}{stockState(i) === "out" ? <Pill tone="red">Out of stock</Pill> : stockState(i) === "low" ? <Pill tone="amber">Low</Pill> : null}{i.is_sample && <SampleTag />}</span></td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{i.sku}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{Number(i.current_stock)} {i.unit}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">{Number(i.min_stock)} {i.unit}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{inr(i.purchase_price)}/{i.unit}</td>
                  <td className="px-4 py-3 text-muted-foreground">{i.supplier || "-"}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{formatDateTime(i.updated_at)}</td>
                  <td className="px-4 py-3"><span className="flex justify-end gap-1"><Button size="sm" variant="outline" className="rounded-full" onClick={() => setStockFor(i)}>Update stock</Button><Button size="icon" variant="ghost" aria-label={`Edit ${i.name}`} onClick={() => setEditing(i)}><Pencil /></Button></span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}

      {tab === "history" && (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {(history.data ?? []).map((h) => (
            <li key={h.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 px-5 py-3 text-sm">
              <span className="min-w-0"><span className="font-medium">{h.inventory_items?.name}</span> · {TYPE_LABEL[h.type]}<span className="block text-xs text-muted-foreground">{formatDateTime(h.created_at)} · {h.actor_name ?? "system"}{h.note ? ` · ${h.note}` : ""}</span></span>
              <span className="text-right tabular-nums"><span className={Number(h.quantity) < 0 ? "text-destructive" : "text-veg"}>{Number(h.quantity) > 0 ? "+" : ""}{Number(h.quantity)} {h.inventory_items?.unit}</span><span className="block text-xs text-muted-foreground">Balance {Number(h.balance_after)}</span></span>
            </li>
          ))}
          {history.data?.length === 0 && <li className="px-5 py-8 text-center text-sm text-muted-foreground">No stock movements yet.</li>}
        </ul>
      )}

      {tab === "suppliers" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card p-5">
            <h2 className="mb-3 text-sm font-semibold">Suppliers</h2>
            <ul className="space-y-3 text-sm">
              {suppliers.map((s) => <li key={s}><span className="font-medium">{s}</span><span className="block text-xs text-muted-foreground">{items.filter((i) => i.supplier === s).map((i) => i.name).join(", ")}</span></li>)}
              {suppliers.length === 0 && <li className="text-muted-foreground">Add a supplier name on an ingredient or a purchase.</li>}
            </ul>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5">
            <h2 className="mb-3 text-sm font-semibold">Purchase records</h2>
            <ul className="space-y-2 text-sm">
              {purchases.map((p) => <li key={p.id} className="flex justify-between gap-3"><span>{p.inventory_items?.name} · {Number(p.quantity)} {p.inventory_items?.unit}<span className="block text-xs text-muted-foreground">{formatDateTime(p.created_at)} · {p.supplier ?? "-"}</span></span><span className="tabular-nums">{p.unit_cost != null ? inr(Number(p.unit_cost) * Number(p.quantity)) : "-"}</span></li>)}
              {purchases.length === 0 && <li className="text-muted-foreground">No purchases recorded.</li>}
            </ul>
          </div>
        </div>
      )}

      {stockFor && <StockDialog item={stockFor} onClose={() => setStockFor(null)} />}
      {editing && <IngredientDialog item={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function StockDialog({ item, onClose }: { item: Inv; onClose: () => void }) {
  const [type, setType] = useState("purchase");
  const [qty, setQty] = useState("");
  const [cost, setCost] = useState(String(item.purchase_price));
  const [supplier, setSupplier] = useState(item.supplier);
  const [note, setNote] = useState("");
  const save = useAction(
    () => supabase.rpc("staff_adjust_stock", { _item_id: item.id, _type: type, _quantity: Number(qty), ...(type === "purchase" ? { _unit_cost: Number(cost) || 0, _supplier: supplier } : {}), _note: note }),
    { success: `${item.name} stock updated`, invalidate: KEYS },
  );
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="border-border bg-surface sm:max-w-md">
        <DialogHeader><DialogTitle>Update {item.name} stock</DialogTitle><DialogDescription>Currently {Number(item.current_stock)} {item.unit}.</DialogDescription></DialogHeader>
        <div className="grid gap-4">
          <Field label="What happened?">
            <SelectBox value={type} onChange={(e) => setType(e.target.value)}>
              <option value="purchase">Purchase received (adds stock)</option><option value="add">Add stock</option><option value="reduce">Reduce stock (wastage, usage)</option><option value="adjust">Set exact stock (stock count)</option>
            </SelectBox>
          </Field>
          <Field label={type === "adjust" ? `New stock level (${item.unit})` : `Quantity (${item.unit})`}><Input type="number" min={0} step="0.01" value={qty} onChange={(e) => setQty(e.target.value)} className="bg-background" /></Field>
          {type === "purchase" && (
            <div className="grid grid-cols-2 gap-3">
              <Field label={`Price per ${item.unit} (₹)`}><Input type="number" min={0} value={cost} onChange={(e) => setCost(e.target.value)} className="bg-background" /></Field>
              <Field label="Supplier"><Input value={supplier} onChange={(e) => setSupplier(e.target.value)} className="bg-background" /></Field>
            </div>
          )}
          <Field label="Note (optional)"><Input value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} className="bg-background" /></Field>
        </div>
        <DialogFooter><Button variant="ghost" onClick={onClose}>Cancel</Button><Button disabled={qty === "" || Number(qty) < 0 || save.isPending} onClick={() => save.mutate(undefined, { onSuccess: onClose })}>Save</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function IngredientDialog({ item, onClose }: { item: Inv | null; onClose: () => void }) {
  const [f, setF] = useState({ name: item?.name ?? "", sku: item?.sku ?? "", unit: item?.unit ?? "Kg", min_stock: String(item?.min_stock ?? 0), purchase_price: String(item?.purchase_price ?? 0), supplier: item?.supplier ?? "", current_stock: "0" });
  const save = useAction(
    () => {
      const base = { name: f.name.trim(), sku: f.sku.trim().toUpperCase(), unit: f.unit.trim() || "Kg", min_stock: Number(f.min_stock) || 0, purchase_price: Number(f.purchase_price) || 0, supplier: f.supplier.trim() };
      return item ? supabase.from("inventory_items").update(base).eq("id", item.id) : supabase.from("inventory_items").insert({ ...base, current_stock: Number(f.current_stock) || 0 });
    },
    { success: item ? "Ingredient updated" : "Ingredient added", invalidate: KEYS },
  );
  const remove = useAction(() => supabase.from("inventory_items").delete().eq("id", item?.id ?? ""), { success: "Ingredient deleted", invalidate: KEYS });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="border-border bg-surface sm:max-w-md">
        <DialogHeader><DialogTitle>{item ? `Edit ${item.name}` : "Add an ingredient"}</DialogTitle><DialogDescription>Use Update stock to change the quantity on hand.</DialogDescription></DialogHeader>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Ingredient name" className="col-span-2"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className="bg-background" /></Field>
          <Field label="SKU"><Input value={f.sku} onChange={(e) => setF({ ...f, sku: e.target.value })} className="bg-background" /></Field>
          <Field label="Unit"><Input value={f.unit} placeholder="Kg, Litre, Pcs" onChange={(e) => setF({ ...f, unit: e.target.value })} className="bg-background" /></Field>
          {!item && <Field label="Opening stock"><Input type="number" min={0} value={f.current_stock} onChange={(e) => setF({ ...f, current_stock: e.target.value })} className="bg-background" /></Field>}
          <Field label="Minimum stock"><Input type="number" min={0} value={f.min_stock} onChange={(e) => setF({ ...f, min_stock: e.target.value })} className="bg-background" /></Field>
          <Field label="Purchase price (₹)"><Input type="number" min={0} value={f.purchase_price} onChange={(e) => setF({ ...f, purchase_price: e.target.value })} className="bg-background" /></Field>
          <Field label="Supplier" className={item ? "" : "col-span-2"}><Input value={f.supplier} onChange={(e) => setF({ ...f, supplier: e.target.value })} className="bg-background" /></Field>
        </div>
        <DialogFooter className="gap-2 sm:justify-between">
          {item ? <ConfirmButton size="default" onConfirm={() => { remove.mutate(undefined); onClose(); }} confirmLabel="Delete for good">Delete</ConfirmButton> : <span />}
          <div className="flex gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button disabled={!f.name.trim() || !f.sku.trim() || save.isPending} onClick={() => save.mutate(undefined, { onSuccess: onClose })}>Save</Button></div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
