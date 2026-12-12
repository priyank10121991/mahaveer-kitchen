import { createFileRoute, Link, Navigate, Outlet } from "@tanstack/react-router";
import { useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, Boxes, ChefHat, ConciergeBell, CreditCard, LayoutDashboard, LogOut, MessageSquareHeart, QrCode, ReceiptText, Settings, UtensilsCrossed, Users } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/app/Logo";
import { Button } from "@/components/ui/button";
import { useSignOut, useStaffSession } from "@/hooks/use-auth";
import { playChime, useLiveTables } from "@/hooks/use-realtime";
import { settingsQuery } from "@/lib/staff-data";
import { inr, tableLabel } from "@/lib/format";
import { WAITER_REQUEST_LABEL } from "@/lib/order-status";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [
    { title: "Dashboard | Mahaveer Kitchen" },
    { name: "description", content: "Manage Mahaveer Kitchen restaurant operations." },
    { property: "og:title", content: "Dashboard | Mahaveer Kitchen" },
    { property: "og:description", content: "Manage Mahaveer Kitchen restaurant operations." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: AdminLayout,
});

const NAV = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/admin/orders", label: "Live Orders", icon: ReceiptText },
  { to: "/admin/tables", label: "Tables & QR Codes", icon: QrCode },
  { to: "/kitchen", label: "Kitchen Display", icon: ChefHat },
  { to: "/staff", label: "Waiter View", icon: ConciergeBell },
  { to: "/admin/menu", label: "Menu & Categories", icon: UtensilsCrossed },
  { to: "/admin/inventory", label: "Inventory / Stock", icon: Boxes },
  { to: "/admin/staff", label: "Staff Management", icon: Users },
  { to: "/admin/payments", label: "Payments & Bills", icon: CreditCard },
  { to: "/admin/reports", label: "Reports & Analytics", icon: BarChart3 },
  { to: "/admin/reviews", label: "Reviews & Feedback", icon: MessageSquareHeart },
  { to: "/admin/settings", label: "Restaurant Settings", icon: Settings, ownerOnly: true },
] as const;

function AdminLayout() {
  const { session, isLoading, isAdmin, isOwner, has } = useStaffSession();
  const signOut = useSignOut();
  const settings = useQuery({ ...settingsQuery, enabled: isAdmin });

  const lowWarned = useRef(new Set<string>());
  useLiveTables(isAdmin ? ["orders", "waiter_requests", "bills", "inventory_items"] : [], [["orders"], ["waiter-requests"], ["tables"], ["bills"], ["inventory"]], (table, type, row) => {
    const s = settings.data;
    if (table === "orders" && type === "INSERT" && row["status"] === "pending" && (s?.notify_new_order ?? true)) {
      playChime();
      toast.info(`New order #${String(row["order_number"])} from ${tableLabel(Number(row["table_number"]))}`);
    }
    if (table === "waiter_requests" && type === "INSERT" && (s?.notify_waiter_request ?? true)) {
      playChime();
      toast.info(`${tableLabel(Number(row["table_number"]))}: ${WAITER_REQUEST_LABEL[String(row["request_type"])] ?? "Waiter request"}`);
    }
    if (table === "bills" && type === "UPDATE" && row["payment_status"] === "paid" && (s?.notify_payment ?? true)) {
      toast.success(`Bill #${String(row["bill_number"])} paid: ${inr(Number(row["total"]))}`);
    }
    if (table === "inventory_items" && type === "UPDATE" && (s?.notify_low_stock ?? true)) {
      const id = String(row["id"]);
      const low = Number(row["current_stock"]) <= Number(row["min_stock"]);
      if (low && !lowWarned.current.has(id)) toast.warning(`${String(row["name"])} is ${Number(row["current_stock"]) <= 0 ? "out of stock" : "running low"}`);
      if (low) lowWarned.current.add(id);
      else lowWarned.current.delete(id);
    }
  });

  if (isLoading) return <div className="flex min-h-screen items-center justify-center bg-background"><Logo className="animate-pulse" /></div>;
  if (!isAdmin) {
    if (has("kitchen")) return <Navigate to="/kitchen" />;
    if (has("waiter", "cashier")) return <Navigate to="/staff" />;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-background px-6 text-center">
        <Logo />
        <div>
          <h1 className="text-xl font-semibold">Your account doesn't have access yet</h1>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">You're signed in as {session?.email}. Ask the owner or a manager to add this email under Staff Management, then sign in again.</p>
        </div>
        <Button variant="outline" className="rounded-full" onClick={signOut}><LogOut /> Sign out</Button>
      </div>
    );
  }

  const items = NAV.filter((n) => !("ownerOnly" in n) || isOwner);
  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="no-print border-b border-border bg-surface lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-5 py-4">
          <Logo />
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Sign out" onClick={signOut}><LogOut /></Button>
        </div>
        <nav aria-label="Dashboard" className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-y-auto">
          {items.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: "exact" in n }}
              className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
              activeProps={{ className: "bg-card text-foreground font-medium [&_svg]:text-primary" }}
            >
              <n.icon className="size-4" /> {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden border-t border-border p-4 lg:block">
          <p className="truncate text-sm font-medium">{session?.name}</p>
          <p className="text-xs capitalize text-muted-foreground">{isOwner ? "Owner" : "Manager"}</p>
          <Button variant="ghost" size="sm" className="mt-2 -ml-2 text-muted-foreground" onClick={signOut}><LogOut /> Sign out</Button>
        </div>
      </aside>
      <main className="min-w-0 px-4 py-6 sm:px-8 sm:py-8">
        <div className="mx-auto max-w-7xl"><Outlet /></div>
      </main>
    </div>
  );
}
