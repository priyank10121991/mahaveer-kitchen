import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BellRing, ExternalLink, LayoutDashboard, LogOut, ReceiptText, Soup } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/app/Logo";
import { Empty, Panel, PAYMENT_TONE, Pill, TABLE_TONE } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { attendanceOpenQuery, liveOrdersQuery, openBillsQuery, tablesQuery, useAction, useConfirmCash, useOrderStatus, waiterRequestsQuery } from "@/lib/staff-data";
import { playChime, useLiveTables } from "@/hooks/use-realtime";
import { useSignOut, useStaffSession } from "@/hooks/use-auth";
import { inr, tableLabel, timeAgo } from "@/lib/format";
import { PAYMENT_METHOD_LABEL, PAYMENT_STATUS_LABEL, TABLE_STATUS_LABEL, WAITER_REQUEST_LABEL, WAITER_STATUS_LABEL } from "@/lib/order-status";

export const Route = createFileRoute("/_authenticated/staff")({
  head: () => ({ meta: [
    { title: "Waiter View | Mahaveer Kitchen" },
    { name: "description", content: "Manage table assistance and service at Mahaveer Kitchen." },
    { property: "og:title", content: "Waiter View | Mahaveer Kitchen" },
    { property: "og:description", content: "Manage table assistance and service at Mahaveer Kitchen." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: StaffPage,
});

const NEXT_REQUEST: Record<string, { to: string; label: string }> = {
  new: { to: "accepted", label: "Accept" },
  accepted: { to: "in_progress", label: "In progress" },
  in_progress: { to: "completed", label: "Complete" },
};

function StaffPage() {
  const { session, has, isAdmin, isLoading } = useStaffSession();
  const signOut = useSignOut();
  const allowed = has("owner", "manager", "waiter", "cashier");
  const [mineOnly, setMineOnly] = useState(true);
  const tables = useQuery({ ...tablesQuery, enabled: allowed });
  const requests = useQuery({ ...waiterRequestsQuery, enabled: allowed });
  const orders = useQuery({ ...liveOrdersQuery, enabled: allowed });
  const bills = useQuery({ ...openBillsQuery, enabled: allowed });
  const attendance = useQuery({ ...attendanceOpenQuery, enabled: allowed });

  useLiveTables(allowed ? ["waiter_requests", "orders", "bills", "tables", "staff_attendance"] : [], [["waiter-requests"], ["orders"], ["bills"], ["tables"], ["attendance"]], (table, type, row) => {
    if (table === "waiter_requests" && type === "INSERT") {
      playChime();
      toast.info(`${tableLabel(Number(row["table_number"]))}: ${WAITER_REQUEST_LABEL[String(row["request_type"])] ?? "Request"}`);
    }
  });

  const setRequest = useAction((a: { id: string; status: string }) => supabase.from("waiter_requests").update({ status: a.status, handled_by_name: session?.name ?? null }).eq("id", a.id), { invalidate: [["waiter-requests"]] });
  const setTable = useAction((a: { id: string; status: string }) => supabase.from("tables").update({ status: a.status }).eq("id", a.id), { success: "Table updated", invalidate: [["tables"]] });
  const clock = useAction((action: "in" | "out") => supabase.rpc("staff_clock", { _staff_id: session?.staffId ?? "", _action: action }), { success: (a) => (a === "in" ? "Clocked in. Have a good shift." : "Clocked out"), invalidate: [["attendance"]] });
  const setStatus = useOrderStatus();
  const confirmCash = useConfirmCash();
  const makeBill = useAction((tableId: string) => supabase.rpc("staff_generate_bill", { _table_id: tableId }), { success: "Bill generated", invalidate: [["bills"], ["tables"], ["orders"]] });

  if (isLoading) return <div className="flex min-h-screen items-center justify-center bg-background"><Logo className="animate-pulse" /></div>;
  if (!allowed) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
        <Logo />
        <p className="max-w-sm text-sm text-muted-foreground">This screen is for waiters, cashiers and managers.</p>
        <div className="flex gap-2">{has("kitchen") && <Button asChild variant="outline" className="rounded-full"><Link to="/kitchen">Kitchen display</Link></Button>}<Button variant="ghost" onClick={signOut}>Sign out</Button></div>
      </div>
    );
  }

  const myTableIds = new Set((tables.data ?? []).filter((t) => t.waiter_id && t.waiter_id === session?.staffId).map((t) => t.id));
  const filterMine = mineOnly && myTableIds.size > 0;
  const mine = (tableId: string | null) => !filterMine || (tableId !== null && myTableIds.has(tableId));
  const openRequests = (requests.data ?? []).filter((r) => r.status !== "completed" && mine(r.table_id));
  const ready = (orders.data ?? []).filter((o) => o.status === "ready" && mine(o.table_id));
  const toCollect = (bills.data ?? []).filter((b) => mine(b.table_id));
  const myTables = (tables.data ?? []).filter((t) => mine(t.id));
  const onShift = (attendance.data ?? []).some((a) => a.staff_id === session?.staffId);

  return (
    <div className="min-h-screen bg-background">
      <header className="glass sticky top-0 z-30 border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3"><Logo /><span className="hidden text-sm text-muted-foreground sm:inline">{session?.name}</span></div>
          <div className="flex flex-wrap items-center gap-2">
            {myTableIds.size > 0 && <label className="flex items-center gap-2 text-sm text-muted-foreground"><Switch checked={mineOnly} onCheckedChange={setMineOnly} /> My tables only</label>}
            {session?.staffId && <Button variant="outline" size="sm" className="rounded-full" disabled={clock.isPending} onClick={() => clock.mutate(onShift ? "out" : "in")}>{onShift ? "Clock out" : "Clock in"}</Button>}
            {isAdmin && <Button asChild variant="ghost" size="icon" aria-label="Back to dashboard"><Link to="/admin"><LayoutDashboard /></Link></Button>}
            <Button variant="ghost" size="icon" aria-label="Sign out" onClick={signOut}><LogOut /></Button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-2">
        <Panel title={`Waiter requests (${openRequests.length})`} action={<BellRing className="size-4 text-primary" />}>
          {openRequests.length === 0 ? <Empty title="No open requests" hint="New requests appear here with a sound." /> : (
            <ul className="space-y-3">
              {openRequests.map((r) => (
                <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-background p-3">
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2 font-medium">{tableLabel(r.table_number)} <Pill tone={r.status === "new" ? "amber" : "blue"}>{WAITER_STATUS_LABEL[r.status]}</Pill></span>
                    <span className="block text-sm">{WAITER_REQUEST_LABEL[r.request_type]}{r.note ? `: ${r.note}` : ""}</span>
                    <span className="block text-xs text-muted-foreground">{timeAgo(r.created_at)}{r.handled_by_name ? ` · ${r.handled_by_name}` : ""}</span>
                  </span>
                  {NEXT_REQUEST[r.status] && <Button size="sm" className="h-10 rounded-full" disabled={setRequest.isPending} onClick={() => setRequest.mutate({ id: r.id, status: NEXT_REQUEST[r.status]?.to ?? "completed" })}>{NEXT_REQUEST[r.status]?.label}</Button>}
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title={`Ready to serve (${ready.length})`} action={<Soup className="size-4 text-primary" />}>
          {ready.length === 0 ? <Empty title="Nothing waiting at the pass" /> : (
            <ul className="space-y-3">
              {ready.map((o) => (
                <li key={o.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-veg/40 bg-veg/10 p-3">
                  <span className="min-w-0"><span className="block text-lg font-semibold">{tableLabel(o.table_number)}</span><span className="block truncate text-sm text-muted-foreground">#{o.order_number} · {o.order_items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</span></span>
                  <Button size="sm" className="h-10 rounded-full" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: o.id, status: "served" })}>Mark served</Button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title={`Bills to collect (${toCollect.length})`} action={<ReceiptText className="size-4 text-primary" />}>
          {toCollect.length === 0 ? <Empty title="No open bills" /> : (
            <ul className="space-y-3">
              {toCollect.map((b) => (
                <li key={b.id} className="rounded-xl border border-border bg-background p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{tableLabel(b.table_number)} · Bill #{b.bill_number}</span>
                    <span className="text-lg font-semibold tabular-nums">{inr(b.total)}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">{b.payment_method ? PAYMENT_METHOD_LABEL[b.payment_method] : "Method not chosen"} <Pill tone={PAYMENT_TONE[b.payment_status] ?? "neutral"}>{PAYMENT_STATUS_LABEL[b.payment_status]}</Pill></span>
                    <span className="flex gap-1">
                      <Button asChild size="icon" variant="ghost" aria-label="Open bill"><Link to="/bill/$billToken" params={{ billToken: b.public_token }} target="_blank"><ExternalLink /></Link></Button>
                      <Button size="sm" className="h-10 rounded-full" disabled={confirmCash.isPending} onClick={() => confirmCash.mutate(b.id)}>Cash collected</Button>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title={filterMine ? "My tables" : "All tables"}>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {myTables.map((t) => (
              <li key={t.id} className="rounded-xl border border-border bg-background p-3">
                <p className="text-lg font-semibold tabular-nums">{String(t.number).padStart(2, "0")}</p>
                <Pill tone={TABLE_TONE[t.status] ?? "neutral"}>{TABLE_STATUS_LABEL[t.status]}</Pill>
                <div className="mt-3 flex flex-col gap-1.5">
                  {["occupied", "food_preparing", "order_pending"].includes(t.status) && <Button size="sm" variant="outline" className="rounded-full" disabled={makeBill.isPending} onClick={() => makeBill.mutate(t.id)}>Bill</Button>}
                  {t.status === "cleaning" && <Button size="sm" variant="outline" className="rounded-full" onClick={() => setTable.mutate({ id: t.id, status: "available" })}>Mark available</Button>}
                  {t.status === "available" && <Button size="sm" variant="ghost" className="rounded-full" onClick={() => setTable.mutate({ id: t.id, status: "occupied" })}>Seat guests</Button>}
                  {["occupied", "bill_requested", "payment_pending"].includes(t.status) && <Button size="sm" variant="ghost" className="rounded-full" onClick={() => setTable.mutate({ id: t.id, status: "cleaning" })}>Needs cleaning</Button>}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </main>
    </div>
  );
}
