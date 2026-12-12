import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AlarmClock, Check, LayoutDashboard, LogOut, Maximize, Search, Volume2, VolumeX } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/app/Logo";
import { Pill, SelectBox } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { liveOrdersQuery, staffQuery, useAction, useOrderStatus, type OrderRow } from "@/lib/staff-data";
import { playChime, useLiveTables } from "@/hooks/use-realtime";
import { useSignOut, useStaffSession } from "@/hooks/use-auth";
import { formatTime, minutesSince, tableLabel } from "@/lib/format";
import { isInKitchenQueue, type OrderStatus } from "@/lib/order-status";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/kitchen")({
  head: () => ({ meta: [
    { title: "Kitchen Display | Mahaveer Kitchen" },
    { name: "description", content: "Follow confirmed Mahaveer Kitchen orders through preparation and service." },
    { property: "og:title", content: "Kitchen Display | Mahaveer Kitchen" },
    { property: "og:description", content: "Follow confirmed Mahaveer Kitchen orders through preparation and service." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: KitchenPage,
});

const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const COLUMNS: { id: string; title: string; statuses: OrderStatus[]; action?: { to: OrderStatus; label: string } }[] = [
  { id: "new", title: "New Orders", statuses: ["confirmed"], action: { to: "preparing", label: "Accept & start cooking" } },
  { id: "cooking", title: "Cooking", statuses: ["preparing"], action: { to: "ready", label: "Mark order ready" } },
  { id: "ready", title: "Ready", statuses: ["ready"], action: { to: "served", label: "Mark served" } },
  { id: "done", title: "Completed", statuses: ["served", "completed"] },
];

function KitchenPage() {
  const { has, isLoading, isAdmin } = useStaffSession();
  const signOut = useSignOut();
  const allowed = has("owner", "manager", "kitchen");
  const [search, setSearch] = useState("");
  const [date, setDate] = useState(todayStr());
  const [sound, setSound] = useState(true);
  const [now, setNow] = useState(Date.now());
  const live = useQuery({ ...liveOrdersQuery, enabled: allowed });
  const staff = useQuery({ ...staffQuery, enabled: allowed });
  const past = useQuery({
    queryKey: ["orders", "kitchen-day", date],
    enabled: allowed && date !== todayStr(),
    queryFn: async () => {
      const from = new Date(`${date}T00:00:00`);
      const to = new Date(from.getTime() + 86_400_000);
      return ((await supabase.from("orders").select("*, order_items(*), bills(payment_status, payment_method, public_token, bill_number)").in("status", ["served", "completed"]).gte("created_at", from.toISOString()).lt("created_at", to.toISOString()).order("created_at", { ascending: false }).limit(100)).data ?? []) as unknown as OrderRow[];
    },
  });
  useLiveTables(allowed ? ["orders", "order_items"] : [], [["orders"]]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 20_000);
    return () => clearInterval(t);
  }, []);

  // Chime when an order newly reaches the kitchen queue.
  const seen = useRef<Set<string> | null>(null);
  const newIds = useMemo(() => (live.data ?? []).filter((o) => o.status === "confirmed").map((o) => o.id), [live.data]);
  useEffect(() => {
    if (!live.data) return;
    if (seen.current === null) { seen.current = new Set(newIds); return; }
    const fresh = newIds.filter((id) => !seen.current?.has(id));
    if (fresh.length > 0 && sound) playChime();
    seen.current = new Set(newIds);
  }, [newIds, live.data, sound]);

  if (isLoading) return <div className="flex min-h-screen items-center justify-center bg-background"><Logo className="animate-pulse" /></div>;
  if (!allowed) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
        <Logo />
        <p className="max-w-sm text-sm text-muted-foreground">The kitchen display is for kitchen staff, managers and the owner.</p>
        <div className="flex gap-2"><Button asChild variant="outline" className="rounded-full"><Link to="/staff">Waiter view</Link></Button><Button variant="ghost" onClick={signOut}>Sign out</Button></div>
      </div>
    );
  }

  const q = search.trim().replace("#", "").toLowerCase().replace(/^t(able)?\s*0*/, "");
  const match = (o: OrderRow) => !q || String(o.order_number).includes(q) || String(o.table_number) === q;
  const queue = (live.data ?? []).filter((o) => isInKitchenQueue(o.status as OrderStatus)).filter(match);
  const dayStart = new Date(`${date}T00:00:00`).getTime();
  const done = (date === todayStr() ? queue.filter((o) => ["served", "completed"].includes(o.status) && new Date(o.created_at).getTime() >= dayStart) : (past.data ?? []).filter(match));
  const kitchenStaff = (staff.data ?? []).filter((s) => s.is_active && ["chef", "kitchen_assistant"].includes(s.role));

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-5 py-3">
        <div className="flex items-center gap-4"><Logo /><span className="hidden text-lg font-semibold tracking-tight sm:inline">Kitchen Display</span></div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Order ID or table" aria-label="Search by order ID or table number" className="h-10 w-48 bg-background pl-9" />
          </div>
          <Input type="date" aria-label="Completed orders date" value={date} max={todayStr()} onChange={(e) => setDate(e.target.value || todayStr())} className="h-10 w-40 bg-background" />
          <Button variant="outline" size="icon" aria-label={sound ? "Mute new order sound" : "Turn on new order sound"} aria-pressed={sound} onClick={() => { setSound((v) => !v); if (!sound) playChime(); }}>{sound ? <Volume2 /> : <VolumeX />}</Button>
          <Button variant="outline" size="icon" aria-label="Full screen" onClick={() => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())}><Maximize /></Button>
          {isAdmin && <Button asChild variant="ghost" size="icon" aria-label="Back to dashboard"><Link to="/admin"><LayoutDashboard /></Link></Button>}
          <Button variant="ghost" size="icon" aria-label="Sign out" onClick={signOut}><LogOut /></Button>
        </div>
      </header>
      <main className="grid flex-1 gap-4 p-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((col) => {
          const list = col.id === "done" ? done : queue.filter((o) => col.statuses.includes(o.status as OrderStatus)).sort((a, b) => a.created_at.localeCompare(b.created_at));
          return (
            <section key={col.id} aria-label={col.title} className="flex min-h-0 flex-col rounded-2xl border border-border bg-surface">
              <h2 className="flex items-center justify-between border-b border-border px-4 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                {col.title} <span className="rounded-full bg-card px-2.5 py-0.5 text-base tabular-nums text-foreground">{list.length}</span>
              </h2>
              <div className="flex-1 space-y-3 overflow-y-auto p-3">
                {list.map((o) => <KitchenCard key={o.id} order={o} now={now} column={col} staff={kitchenStaff} />)}
                {list.length === 0 && <p className="px-2 py-10 text-center text-sm text-muted-foreground">{live.isLoading ? "Loading…" : "Nothing here"}</p>}
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
}

function KitchenCard({ order, now, column, staff }: { order: OrderRow; now: number; column: (typeof COLUMNS)[number]; staff: { id: string; name: string }[] }) {
  const setStatus = useOrderStatus();
  const prepared = useAction((a: { id: string; value: boolean }) => supabase.rpc("staff_toggle_item_prepared", { _item_id: a.id, _prepared: a.value }), { invalidate: [["orders"]] });
  const assign = useAction((staffId: string) => supabase.rpc("staff_assign_kitchen", { _order_id: order.id, _staff_id: staffId }), { invalidate: [["orders"]] });
  const active = column.id !== "done";
  const elapsed = minutesSince(order.confirmed_at ?? order.created_at, now);
  const overdue = active && column.id !== "ready" && elapsed > order.est_minutes;
  const fresh = column.id === "new" && elapsed < 2;
  const items = [...order.order_items].sort((a, b) => a.created_at.localeCompare(b.created_at));

  return (
    <article className={cn("rounded-2xl border bg-card p-4", overdue ? "border-destructive" : fresh ? "border-primary pulse-ring" : "border-border")}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className={cn("font-semibold tracking-tight", column.id === "ready" ? "text-4xl text-veg" : "text-2xl")}>{tableLabel(order.table_number)}</p>
          <p className="text-sm text-muted-foreground">#{order.order_number} · {formatTime(order.created_at)}</p>
        </div>
        {active && (
          <div className="text-right">
            <Pill tone={overdue ? "red" : "neutral"} className="text-sm"><AlarmClock className="size-3.5" /> {elapsed} min</Pill>
            <p className="mt-1 text-xs text-muted-foreground">{overdue ? "Overdue" : `Target ${order.est_minutes} min`}</p>
          </div>
        )}
      </div>

      <ul className="mt-3 space-y-2">
        {items.map((it) => (
          <li key={it.id}>
            <button
              type="button"
              disabled={column.id !== "cooking" || prepared.isPending}
              aria-pressed={it.is_prepared}
              onClick={() => prepared.mutate({ id: it.id, value: !it.is_prepared })}
              className={cn("grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 rounded-xl px-2 py-1.5 text-left", column.id === "cooking" && "hover:bg-background")}
            >
              <span className="text-xl font-semibold tabular-nums text-primary">{it.quantity}×</span>
              <span className="min-w-0">
                <span className={cn("block text-lg font-medium leading-snug", it.is_prepared && column.id === "cooking" && "text-muted-foreground line-through")}>{it.name}{it.variant_name ? ` (${it.variant_name})` : ""}</span>
                {Array.isArray(it.addons) && it.addons.length > 0 && <span className="block text-sm text-muted-foreground">+ {(it.addons as { name: string }[]).map((a) => a.name).join(", ")}</span>}
                {it.notes && <span className="block text-sm font-medium text-warning">Note: {it.notes}</span>}
              </span>
              {column.id === "cooking" && <span className={cn("mt-1 flex size-6 items-center justify-center rounded-md border", it.is_prepared ? "border-veg bg-veg text-background" : "border-border")}>{it.is_prepared && <Check className="size-4" />}</span>}
            </button>
          </li>
        ))}
      </ul>
      {order.notes && <p className="mt-3 rounded-xl border border-warning/40 bg-warning/10 px-3 py-2 text-sm font-medium text-warning">Special instructions: {order.notes}</p>}

      {active && (
        <div className="mt-4 space-y-2">
          <SelectBox aria-label="Assigned kitchen staff" value={order.kitchen_staff_id ?? ""} onChange={(e) => e.target.value && assign.mutate(e.target.value)}>
            <option value="">Assign kitchen staff</option>
            {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </SelectBox>
          {column.action && (
            <Button className="h-12 w-full rounded-xl text-base" disabled={setStatus.isPending} onClick={() => column.action && setStatus.mutate({ id: order.id, status: column.action.to })}>{column.action.label}</Button>
          )}
        </div>
      )}
    </article>
  );
}
