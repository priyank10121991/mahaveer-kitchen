import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { Empty, PageHeader, Segmented } from "@/components/app/bits";
import { OrderCard } from "@/components/staff/OrderCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { HISTORY_PAGE, liveOrdersQuery, orderHistoryQuery } from "@/lib/staff-data";

export const Route = createFileRoute("/_authenticated/admin/orders")({
  head: () => ({ meta: [
    { title: "Live Orders | Mahaveer Kitchen" },
    { name: "description", content: "Manage incoming orders and kitchen progress at Mahaveer Kitchen." },
    { property: "og:title", content: "Live Orders | Mahaveer Kitchen" },
    { property: "og:description", content: "Manage incoming orders and kitchen progress at Mahaveer Kitchen." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: OrdersPage });

type Tab = "pending" | "kitchen" | "served" | "history";

function OrdersPage() {
  const [tab, setTab] = useState<Tab>("pending");
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const live = useQuery(liveOrdersQuery);
  const history = useQuery({ ...orderHistoryQuery(page), enabled: tab === "history" });

  const all = live.data ?? [];
  const groups = {
    pending: all.filter((o) => o.status === "pending"),
    kitchen: all.filter((o) => ["confirmed", "preparing", "ready"].includes(o.status)),
    served: all.filter((o) => o.status === "served"),
  };
  const q = search.trim().replace("#", "").toLowerCase();
  const list = (tab === "history" ? (history.data ?? []) : groups[tab]).filter(
    (o) => !q || String(o.order_number).includes(q) || String(o.table_number) === q.replace(/^t0*/, ""),
  );

  return (
    <>
      <PageHeader title="Live Orders" description="Confirm new orders, follow them through the kitchen and close them out." />
      <div className="mb-5 grid gap-3 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <Segmented<Tab>
          value={tab}
          onChange={(t) => { setTab(t); setPage(0); }}
          options={[
            { id: "pending", label: "New", count: groups.pending.length },
            { id: "kitchen", label: "In kitchen", count: groups.kitchen.length },
            { id: "served", label: "Served", count: groups.served.length },
            { id: "history", label: "History" },
          ]}
        />
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Order ID or table number" aria-label="Search orders" className="h-10 rounded-full bg-card pl-9" />
        </div>
      </div>

      {list.length === 0 ? (
        <Empty title={live.isLoading || history.isLoading ? "Loading orders…" : "No orders here"} hint={tab === "pending" ? "New orders from tables appear here instantly, with a sound." : undefined} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">{list.map((o) => <OrderCard key={o.id} order={o} />)}</div>
      )}

      {tab === "history" && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button variant="outline" size="sm" className="rounded-full" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Newer</Button>
          <span className="text-sm text-muted-foreground">Page {page + 1}</span>
          <Button variant="outline" size="sm" className="rounded-full" disabled={(history.data ?? []).length < HISTORY_PAGE} onClick={() => setPage((p) => p + 1)}>Older</Button>
        </div>
      )}
    </>
  );
}
