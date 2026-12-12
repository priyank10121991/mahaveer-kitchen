import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Download } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Empty, PageHeader, Panel, Segmented, Stat } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { downloadFile } from "@/lib/staff-data";
import { inr } from "@/lib/format";
import { PAYMENT_METHOD_LABEL } from "@/lib/order-status";

export const Route = createFileRoute("/_authenticated/admin/reports")({
  head: () => ({ meta: [
    { title: "Reports & Analytics | Mahaveer Kitchen" },
    { name: "description", content: "Review sales and dish performance at Mahaveer Kitchen." },
    { property: "og:title", content: "Reports & Analytics | Mahaveer Kitchen" },
    { property: "og:description", content: "Review sales and dish performance at Mahaveer Kitchen." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: ReportsPage });

type Preset = "today" | "week" | "month" | "year" | "custom";
const DAY = 86_400_000;
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Reads every row of a long list, 1000 at a time. */
async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if ((data ?? []).length < 1000) return out;
  }
}

function rangeFor(preset: Preset, customFrom: string, customTo: string) {
  const end = new Date();
  end.setHours(24, 0, 0, 0);
  if (preset === "custom" && customFrom && customTo) {
    const from = new Date(`${customFrom}T00:00:00`);
    const to = new Date(`${customTo}T00:00:00`);
    to.setDate(to.getDate() + 1);
    if (to > from) return { from, to };
  }
  const days = preset === "today" ? 1 : preset === "week" ? 7 : preset === "year" ? 365 : 30;
  return { from: new Date(end.getTime() - days * DAY), to: end };
}

function ReportsPage() {
  const [preset, setPreset] = useState<Preset>("month");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const { from, to } = useMemo(() => rangeFor(preset, customFrom, customTo), [preset, customFrom, customTo]);
  const prevFrom = useMemo(() => new Date(from.getTime() - (to.getTime() - from.getTime())), [from, to]);

  const report = useQuery({
    queryKey: ["report", from.toISOString(), to.toISOString()],
    queryFn: async () => {
      const [bills, prevBills, orders, items] = await Promise.all([
        fetchAll((a, b) => supabase.from("bills").select("bill_number, table_number, subtotal, tax_amount, service_charge, discount, total, payment_method, paid_at").eq("payment_status", "paid").gte("paid_at", from.toISOString()).lt("paid_at", to.toISOString()).order("paid_at").range(a, b)),
        fetchAll((a, b) => supabase.from("bills").select("total").eq("payment_status", "paid").gte("paid_at", prevFrom.toISOString()).lt("paid_at", from.toISOString()).range(a, b)),
        fetchAll((a, b) => supabase.from("orders").select("total, order_items(name, quantity, unit_price, menu_item_id)").neq("status", "cancelled").gte("created_at", from.toISOString()).lt("created_at", to.toISOString()).order("created_at").range(a, b)),
        supabase.from("menu_items").select("id, menu_categories(name)"),
      ]);
      return { bills, prevBills, orders, categoryOf: new Map((items.data ?? []).map((i) => [i.id, i.menu_categories?.name ?? "Other"])) };
    },
  });

  const d = report.data;
  const stats = useMemo(() => {
    if (!d) return null;
    const revenue = d.bills.reduce((s, b) => s + Number(b.total), 0);
    const prev = d.prevBills.reduce((s, b) => s + Number(b.total), 0);
    const byMonth = to.getTime() - from.getTime() > 92 * DAY;
    const buckets = new Map<string, number>();
    for (const b of d.bills) {
      const dt = new Date(b.paid_at ?? "");
      const key = byMonth ? dayKey(dt).slice(0, 7) : dayKey(dt);
      buckets.set(key, (buckets.get(key) ?? 0) + Number(b.total));
    }
    const dishes = new Map<string, { qty: number; revenue: number }>();
    const cats = new Map<string, number>();
    for (const o of d.orders) for (const it of o.order_items) {
      const cur = dishes.get(it.name) ?? { qty: 0, revenue: 0 };
      dishes.set(it.name, { qty: cur.qty + it.quantity, revenue: cur.revenue + it.quantity * Number(it.unit_price) });
      const c = (it.menu_item_id && d.categoryOf.get(it.menu_item_id)) || "Other";
      cats.set(c, (cats.get(c) ?? 0) + it.quantity * Number(it.unit_price));
    }
    const methods = new Map<string, number>();
    for (const b of d.bills) methods.set(b.payment_method ?? "cash_counter", (methods.get(b.payment_method ?? "cash_counter") ?? 0) + Number(b.total));
    return {
      revenue, prev,
      change: prev > 0 ? ((revenue - prev) / prev) * 100 : null,
      orders: d.orders.length,
      avg: d.orders.length ? d.orders.reduce((s, o) => s + Number(o.total), 0) / d.orders.length : 0,
      chart: [...buckets.entries()].sort().map(([k, v]) => ({ label: byMonth ? k : k.slice(5), revenue: Math.round(v) })),
      topDishes: [...dishes.entries()].sort((a, b) => b[1].qty - a[1].qty).slice(0, 8),
      categories: [...cats.entries()].sort((a, b) => b[1] - a[1]),
      methods: [...methods.entries()].sort((a, b) => b[1] - a[1]),
    };
  }, [d, from, to]);

  const exportCsv = () => {
    if (!d || !stats) return;
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [
      ["Bill number", "Paid at", "Table", "Payment method", "Subtotal", "Tax", "Service charge", "Discount", "Total"],
      ...d.bills.map((b) => [b.bill_number, b.paid_at, b.table_number, PAYMENT_METHOD_LABEL[b.payment_method ?? ""] ?? "", b.subtotal, b.tax_amount, b.service_charge, b.discount, b.total]),
      [], ["Dish", "Quantity sold", "Revenue"], ...stats.topDishes.map(([n, v]) => [n, v.qty, v.revenue]),
    ];
    downloadFile(`mahaveer-kitchen-sales-${dayKey(from)}-to-${dayKey(new Date(to.getTime() - DAY))}.csv`, rows.map((r) => r.map(esc).join(",")).join("\n"), "text/csv");
  };

  const maxCat = Math.max(1, ...(stats?.categories.map((c) => c[1]) ?? []));
  return (
    <>
      <PageHeader title="Reports & Analytics" description="Sales from paid bills. Includes sample data until you clear it in Settings." actions={<Button variant="outline" className="rounded-full" disabled={!stats} onClick={exportCsv}><Download /> Export CSV</Button>} />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Segmented<Preset> value={preset} onChange={setPreset} options={[{ id: "today", label: "Daily" }, { id: "week", label: "Weekly" }, { id: "month", label: "Monthly" }, { id: "year", label: "Yearly" }, { id: "custom", label: "Custom" }]} />
        {preset === "custom" && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Input type="date" aria-label="From date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="w-40 bg-card" /> to
            <Input type="date" aria-label="To date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="w-40 bg-card" />
          </div>
        )}
      </div>
      {!stats ? <Empty title={report.isError ? "We couldn't load the report" : "Loading report…"} /> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Sales" value={inr(stats.revenue)} hint={stats.change === null ? "No sales in the previous period" : `${stats.change >= 0 ? "+" : ""}${stats.change.toFixed(1)}% vs previous period`} />
            <Stat label="Previous period" value={inr(stats.prev)} hint="Same length, just before" />
            <Stat label="Total Orders" value={stats.orders} />
            <Stat label="Average Order Value" value={inr(stats.avg)} />
          </div>
          <Panel title="Revenue" className="mt-6">
            {stats.chart.length === 0 ? <p className="text-sm text-muted-foreground">No paid bills in this period.</p> : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.chart} margin={{ left: 0, right: 8, top: 8 }}>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
                    <YAxis tickLine={false} axisLine={false} width={56} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickFormatter={(v: number) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`} />
                    <Tooltip cursor={{ fill: "var(--secondary)" }} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--foreground)" }} formatter={(v: number) => [inr(v), "Revenue"]} />
                    <Bar dataKey="revenue" fill="var(--primary)" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Panel>
          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <Panel title="Top-selling dishes">
              <ol className="space-y-2 text-sm">{stats.topDishes.map(([n, v], i) => <li key={n} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] gap-2"><span className="text-muted-foreground">{i + 1}</span><span className="truncate">{n}</span><span className="tabular-nums text-muted-foreground">{v.qty} sold</span></li>)}</ol>
              {stats.topDishes.length === 0 && <p className="text-sm text-muted-foreground">No orders in this period.</p>}
            </Panel>
            <Panel title="Best-performing categories">
              <ul className="space-y-3 text-sm">{stats.categories.map(([n, v]) => <li key={n}><span className="flex justify-between gap-2"><span className="truncate">{n}</span><span className="tabular-nums text-muted-foreground">{inr(v)}</span></span><span className="mt-1 block h-1.5 rounded-full bg-secondary"><span className="block h-full rounded-full bg-primary" style={{ width: `${(v / maxCat) * 100}%` }} /></span></li>)}</ul>
            </Panel>
            <Panel title="Payment methods">
              <ul className="space-y-3 text-sm">{stats.methods.map(([m, v]) => <li key={m} className="flex justify-between gap-2"><span>{PAYMENT_METHOD_LABEL[m] ?? m}</span><span className="tabular-nums text-muted-foreground">{inr(v)} · {stats.revenue ? Math.round((v / stats.revenue) * 100) : 0}%</span></li>)}</ul>
              {stats.methods.length === 0 && <p className="text-sm text-muted-foreground">No payments in this period.</p>}
            </Panel>
          </div>
        </>
      )}
    </>
  );
}
