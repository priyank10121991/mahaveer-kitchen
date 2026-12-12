import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, IndianRupee, ReceiptText, Timer, Armchair, Users, TrendingUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Empty, PageHeader, Panel, Pill, Stat } from "@/components/app/bits";
import { OrderCard } from "@/components/staff/OrderCard";
import { Button } from "@/components/ui/button";
import { attendanceOpenQuery, inventoryQuery, liveOrdersQuery, staffQuery, startOfToday, stockState, tablesQuery, waiterRequestsQuery } from "@/lib/staff-data";
import { useLiveTables } from "@/hooks/use-realtime";
import { inr, tableLabel, timeAgo } from "@/lib/format";
import { WAITER_REQUEST_LABEL, WAITER_STATUS_LABEL } from "@/lib/order-status";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({ meta: [
    { title: "Overview | Mahaveer Kitchen" },
    { name: "description", content: "View today\u2019s Mahaveer Kitchen orders, sales and table activity." },
    { property: "og:title", content: "Overview | Mahaveer Kitchen" },
    { property: "og:description", content: "View today\u2019s Mahaveer Kitchen orders, sales and table activity." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: Overview });

function Overview() {
  const orders = useQuery(liveOrdersQuery);
  const tables = useQuery(tablesQuery);
  const requests = useQuery(waiterRequestsQuery);
  const staff = useQuery(staffQuery);
  const attendance = useQuery(attendanceOpenQuery);
  const inventory = useQuery(inventoryQuery);
  const sales = useQuery({
    queryKey: ["bills", "today"],
    queryFn: async () => (await supabase.from("bills").select("total").eq("payment_status", "paid").gte("paid_at", startOfToday().toISOString())).data ?? [],
  });
  useLiveTables(["bills", "tables", "inventory_items", "staff_attendance"], [["bills"], ["tables"], ["inventory"], ["attendance"]]);

  const today = (orders.data ?? []).filter((o) => new Date(o.created_at) >= startOfToday() && o.status !== "cancelled");
  const active = (orders.data ?? []).filter((o) => ["pending", "confirmed", "preparing", "ready", "served"].includes(o.status));
  const pending = active.filter((o) => o.status === "pending");
  const todaySales = (sales.data ?? []).reduce((s, b) => s + Number(b.total), 0);
  const avg = today.length ? today.reduce((s, o) => s + Number(o.total), 0) / today.length : 0;
  const available = (tables.data ?? []).filter((t) => t.status === "available").length;
  const openRequests = (requests.data ?? []).filter((r) => r.status !== "completed");
  const onShiftIds = new Set((attendance.data ?? []).map((a) => a.staff_id));
  const onShift = (staff.data ?? []).filter((s) => onShiftIds.has(s.id));
  const lowStock = (inventory.data ?? []).filter((i) => stockState(i) !== "ok");

  return (
    <>
      <PageHeader title="Overview" description="Today at Mahaveer Kitchen, updated live." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Stat label="Today's Sales" value={inr(todaySales)} hint="Paid bills today" icon={<IndianRupee className="size-4" />} />
        <Stat label="Today's Orders" value={today.length} icon={<ReceiptText className="size-4" />} />
        <Stat label="Active Orders" value={active.length} hint={`${pending.length} waiting for confirmation`} icon={<Timer className="size-4" />} />
        <Stat label="Available Tables" value={available} icon={<Armchair className="size-4" />} />
        <Stat label="Occupied Tables" value={(tables.data ?? []).length - available} icon={<Users className="size-4" />} />
        <Stat label="Average Order Value" value={inr(avg)} hint="Today's orders" icon={<TrendingUp className="size-4" />} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel title={`Waiting for confirmation (${pending.length})`} action={<Button asChild variant="ghost" size="sm"><Link to="/admin/orders">All orders</Link></Button>}>
          {pending.length === 0 ? <Empty title="No orders waiting" hint="New orders from tables appear here instantly." /> : (
            <div className="grid gap-4 md:grid-cols-2">{pending.map((o) => <OrderCard key={o.id} order={o} />)}</div>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel title={`Waiter requests (${openRequests.length})`} action={<Button asChild variant="ghost" size="sm"><Link to="/staff">Open</Link></Button>}>
            {openRequests.length === 0 ? <p className="text-sm text-muted-foreground">No open requests.</p> : (
              <ul className="space-y-2.5 text-sm">
                {openRequests.map((r) => (
                  <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                    <span className="min-w-0"><span className="font-medium">{tableLabel(r.table_number)}</span> · {WAITER_REQUEST_LABEL[r.request_type]}<span className="block text-xs text-muted-foreground">{timeAgo(r.created_at)}</span></span>
                    <Pill tone={r.status === "new" ? "amber" : "blue"}>{WAITER_STATUS_LABEL[r.status]}</Pill>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title={`Staff on shift (${onShift.length})`} action={<Button asChild variant="ghost" size="sm"><Link to="/admin/staff">Manage</Link></Button>}>
            {onShift.length === 0 ? <p className="text-sm text-muted-foreground">Nobody is clocked in.</p> : (
              <ul className="space-y-2 text-sm">
                {onShift.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2"><span className="truncate">{s.name}</span><span className="text-xs capitalize text-muted-foreground">{s.role.replace("_", " ")}</span></li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Stock alerts" action={<Button asChild variant="ghost" size="sm"><Link to="/admin/inventory">Inventory</Link></Button>}>
            {lowStock.length === 0 ? <p className="text-sm text-muted-foreground">All ingredients are above their minimum.</p> : (
              <ul className="space-y-2 text-sm">
                {lowStock.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2"><AlertTriangle className="size-4 text-warning" /> {i.name}</span>
                    <Pill tone={stockState(i) === "out" ? "red" : "amber"}>{Number(i.current_stock)} {i.unit}</Pill>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
