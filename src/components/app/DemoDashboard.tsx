import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  Armchair,
  BarChart3,
  Boxes,
  CheckCircle2,
  ChefHat,
  ConciergeBell,
  CreditCard,
  IndianRupee,
  LayoutDashboard,
  MessageSquareHeart,
  QrCode,
  ReceiptText,
  Settings,
  ShieldCheck,
  Star,
  Timer,
  TrendingUp,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { Logo } from "@/components/app/Logo";
import {
  ORDER_TONE,
  PageHeader,
  Panel,
  PAYMENT_TONE,
  Pill,
  SampleTag,
  Stat,
  TABLE_TONE,
  VegMark,
} from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { inr, tableLabel } from "@/lib/format";
import {
  ORDER_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
  TABLE_STATUS_LABEL,
  WAITER_REQUEST_LABEL,
  WAITER_STATUS_LABEL,
  type OrderStatus,
} from "@/lib/order-status";
import { cn } from "@/lib/utils";
import {
  demoBills,
  demoInventory,
  demoMenu,
  demoOrders,
  demoRequests,
  demoReviews,
  demoSales,
  demoSettings,
  demoStaff,
  demoTables,
  isDemoView,
  type DemoOrder,
  type DemoViewId,
} from "@/lib/demo-data";

const DEMO_NAV = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "orders", label: "Live Orders", icon: ReceiptText },
  { id: "tables", label: "Tables & QR Codes", icon: QrCode },
  { id: "kitchen", label: "Kitchen Display", icon: ChefHat },
  { id: "waiter", label: "Waiter View", icon: ConciergeBell },
  { id: "menu", label: "Menu & Categories", icon: UtensilsCrossed },
  { id: "inventory", label: "Inventory / Stock", icon: Boxes },
  { id: "staff", label: "Staff Management", icon: Users },
  { id: "payments", label: "Payments & Bills", icon: CreditCard },
  { id: "reports", label: "Reports & Analytics", icon: BarChart3 },
  { id: "reviews", label: "Reviews & Feedback", icon: MessageSquareHeart },
  { id: "settings", label: "Restaurant Settings", icon: Settings },
] as const;

const DEMO_COPY: Record<DemoViewId, { title: string; description: string }> = {
  overview: {
    title: "Dashboard overview",
    description: "A sample snapshot of sales, orders, tables and guest feedback.",
  },
  orders: {
    title: "Live orders",
    description:
      "Sample orders and their statuses. Visitors cannot confirm, cancel or complete them.",
  },
  tables: {
    title: "Tables & QR codes",
    description: "Sample floor status. QR links and table controls are hidden in this demo.",
  },
  kitchen: {
    title: "Kitchen display",
    description: "A sample kitchen queue. No cooking status can be changed here.",
  },
  waiter: {
    title: "Waiter view",
    description: "Sample guest requests and bill requests, shown read-only.",
  },
  menu: {
    title: "Menu & categories",
    description: "Sample vegetarian dishes and availability. Menu editing is disabled.",
  },
  inventory: {
    title: "Inventory / stock",
    description: "Sample ingredient stock and low-stock alerts. Stock adjustments are disabled.",
  },
  staff: {
    title: "Staff management",
    description: "Sample team members and shifts. No staff account can be changed.",
  },
  payments: {
    title: "Payments & bills",
    description:
      "Sample bills and payment statuses. Confirmations, refunds and edits are disabled.",
  },
  reports: {
    title: "Reports & analytics",
    description: "Sample sales reporting for the portfolio preview.",
  },
  reviews: {
    title: "Reviews & feedback",
    description: "Sample guest ratings and comments. No real customer details are shown.",
  },
  settings: {
    title: "Restaurant settings",
    description: "Sample configuration values. Settings cannot be edited in the demo.",
  },
};

export function DemoDashboard({ requestedView }: { requestedView: string | undefined }) {
  const activeView = isDemoView(requestedView) ? requestedView : "overview";
  const copy = DEMO_COPY[activeView];

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="border-b border-border bg-surface lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-5 py-4">
          <Logo />
          <Button asChild variant="ghost" size="sm" className="lg:hidden">
            <Link to="/auth">
              <ArrowLeft /> Sign in
            </Link>
          </Button>
        </div>
        <div className="px-5 pb-4 lg:px-4">
          <div className="rounded-2xl border border-primary/30 bg-primary/10 p-4">
            <ShieldCheck className="size-5 text-primary" />
            <p className="mt-3 text-sm font-semibold">Portfolio demo</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Read-only preview. Every order, bill and review is sample data.
            </p>
          </div>
        </div>
        <nav
          aria-label="Demo dashboard"
          className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-y-auto"
        >
          {DEMO_NAV.map((item) => (
            <Link
              key={item.id}
              to="/demo"
              search={{ view: item.id }}
              aria-current={activeView === item.id ? "page" : undefined}
              className={cn(
                "flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                activeView === item.id
                  ? "bg-card font-medium text-foreground [&_svg]:text-primary"
                  : "text-muted-foreground hover:bg-card hover:text-foreground",
              )}
            >
              <item.icon className="size-4" /> {item.label}
            </Link>
          ))}
        </nav>
        <div className="hidden border-t border-border p-4 lg:block">
          <Button asChild variant="outline" className="w-full rounded-full">
            <Link to="/auth">
              <ArrowLeft /> Staff sign in
            </Link>
          </Button>
        </div>
      </aside>

      <main className="min-w-0 px-4 py-6 sm:px-8 sm:py-8">
        <div className="mx-auto max-w-7xl">
          <PageHeader
            title={copy.title}
            description={copy.description}
            actions={
              <Button asChild variant="outline" className="rounded-full">
                <Link to="/">View customer site</Link>
              </Button>
            }
          />
          <div className="mb-6 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
            <SampleTag />
            <span>No real orders, customer details or staff credentials are shown.</span>
          </div>
          <DemoContent view={activeView} />
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-veg/30 bg-veg/10 p-4 text-sm">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-veg" />
            <p className="text-muted-foreground">
              This demo is intentionally read-only. Staff sign-in is still required for real orders,
              payments and settings.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

export function DemoContent({ view }: { view: DemoViewId }) {
  switch (view) {
    case "orders":
      return <OrdersModule />;
    case "tables":
      return <TablesModule />;
    case "kitchen":
      return <KitchenModule />;
    case "waiter":
      return <WaiterModule />;
    case "menu":
      return <MenuModule />;
    case "inventory":
      return <InventoryModule />;
    case "staff":
      return <StaffModule />;
    case "payments":
      return <PaymentsModule />;
    case "reports":
      return <ReportsModule />;
    case "reviews":
      return <ReviewsModule />;
    case "settings":
      return <SettingsModule />;
    default:
      return <OverviewModule />;
  }
}

function OverviewModule() {
  const active = demoOrders.filter((order) => !["completed", "cancelled"].includes(order.status));
  const pending = active.filter((order) => order.status === "pending");
  const available = demoTables.filter((status) => status === "available").length;
  const average = demoOrders.reduce((sum, order) => sum + order.total, 0) / demoOrders.length;
  const lowStock = demoInventory.filter((item) => item.current <= item.min);

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Stat
          label="Sample Sales"
          value={inr(12480)}
          hint="Sample paid bills"
          icon={<IndianRupee className="size-4" />}
        />
        <Stat
          label="Sample Orders"
          value={demoOrders.length}
          icon={<ReceiptText className="size-4" />}
        />
        <Stat
          label="Active Orders"
          value={active.length}
          hint={`${pending.length} waiting for confirmation`}
          icon={<Timer className="size-4" />}
        />
        <Stat label="Available Tables" value={available} icon={<Armchair className="size-4" />} />
        <Stat
          label="Occupied Tables"
          value={demoTables.length - available}
          icon={<Users className="size-4" />}
        />
        <Stat
          label="Average Order Value"
          value={inr(average)}
          hint="Sample orders"
          icon={<TrendingUp className="size-4" />}
        />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel title={`Recent orders · Sample (${demoOrders.length})`}>
          <OrderGrid orders={demoOrders} />
        </Panel>
        <div className="space-y-6">
          <Panel title="Tables · Sample">
            <TableGrid compact />
          </Panel>
          <Panel title={`Stock alerts · Sample (${lowStock.length})`}>
            <StockList />
          </Panel>
          <Panel title="Guest feedback · Sample">
            <ReviewList />
          </Panel>
        </div>
      </div>
    </>
  );
}

function OrdersModule() {
  return (
    <Panel title={`All recent orders · Sample (${demoOrders.length})`}>
      <OrderGrid orders={demoOrders} />
    </Panel>
  );
}

function OrderGrid({ orders }: { orders: DemoOrder[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {orders.map((order) => (
        <DemoOrderCard key={order.number} order={order} />
      ))}
    </div>
  );
}

function DemoOrderCard({ order }: { order: DemoOrder }) {
  return (
    <article className="rounded-2xl border border-border bg-background p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">#{order.number}</h3>
            <Pill tone="gold">{tableLabel(order.table)}</Pill>
            <SampleTag />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{order.time}</p>
        </div>
        <Pill tone={ORDER_TONE[order.status] ?? "neutral"}>{ORDER_STATUS_LABEL[order.status]}</Pill>
      </div>
      <ul className="mt-4 space-y-1.5 text-sm">
        {order.items.map((item) => (
          <li key={item.name} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
            <span className="text-muted-foreground">{item.quantity} ×</span>
            <span>{item.name}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 border-t border-border pt-3 text-sm font-semibold">{inr(order.total)}</p>
    </article>
  );
}

function TablesModule() {
  return (
    <div className="space-y-6">
      <Panel title="Floor plan · Sample">
        <TableGrid />
      </Panel>
      <p className="text-sm text-muted-foreground">
        Table QR links, regeneration and status changes are available only to signed-in staff.
      </p>
    </div>
  );
}

function TableGrid({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={cn(
        "grid gap-2",
        compact ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5",
      )}
    >
      {demoTables.map((status, index) => (
        <div
          key={index}
          className={cn(
            "rounded-xl border border-border bg-background text-center",
            compact ? "p-2" : "p-4",
          )}
        >
          <p className="text-sm font-semibold">{index + 1}</p>
          <Pill tone={TABLE_TONE[status] ?? "neutral"} className="mt-1 px-2 text-[10px]">
            {TABLE_STATUS_LABEL[status]}
          </Pill>
        </div>
      ))}
    </div>
  );
}

function KitchenModule() {
  const columns: OrderStatus[] = ["confirmed", "preparing", "ready", "served"];
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {columns.map((status) => {
        const orders = demoOrders.filter((order) => order.status === status);
        return (
          <Panel key={status} title={`${ORDER_STATUS_LABEL[status]} · Sample (${orders.length})`}>
            {orders.length === 0 ? (
              <p className="text-sm text-muted-foreground">No sample orders in this column.</p>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <DemoOrderCard key={order.number} order={order} />
                ))}
              </div>
            )}
          </Panel>
        );
      })}
    </div>
  );
}

function WaiterModule() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title={`Waiter requests · Sample (${demoRequests.length})`}>
        <ul className="space-y-3">
          {demoRequests.map((request) => (
            <li
              key={`${request.table}-${request.type}`}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl bg-background p-3 text-sm"
            >
              <div>
                <p className="font-medium">
                  {tableLabel(request.table)} · {WAITER_REQUEST_LABEL[request.type]}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{request.time}</p>
              </div>
              <Pill tone={request.status === "new" ? "amber" : "blue"}>
                {WAITER_STATUS_LABEL[request.status]}
              </Pill>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="Bill requests · Sample">
        <ul className="space-y-3">
          {demoTables.map((status, index) =>
            status === "bill_requested" ? (
              <li
                key={index}
                className="flex items-center justify-between rounded-xl bg-background p-3 text-sm"
              >
                <span>{tableLabel(index + 1)}</span>
                <Pill tone="blue">Bill requested</Pill>
              </li>
            ) : null,
          )}
        </ul>
      </Panel>
    </div>
  );
}

function MenuModule() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {demoMenu.map((item) => (
        <article key={item.name} className="rounded-2xl border border-border bg-card p-5">
          <div className="flex flex-wrap items-center gap-2">
            <VegMark />
            <h2 className="font-semibold">{item.name}</h2>
            <SampleTag />
          </div>
          <p className="mt-1 text-xs text-primary">{item.category}</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
          <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
            <span className="font-semibold">{inr(item.price)}</span>
            <Pill tone={item.available ? "green" : "red"}>
              {item.available ? "Available" : "Out of stock"}
            </Pill>
          </div>
        </article>
      ))}
    </div>
  );
}

function InventoryModule() {
  return (
    <Panel title="Inventory items · Sample">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr className="border-b border-border">
              <th className="pb-3 font-medium">Ingredient</th>
              <th className="pb-3 font-medium">SKU</th>
              <th className="pb-3 font-medium">Supplier</th>
              <th className="pb-3 font-medium">Stock</th>
              <th className="pb-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {demoInventory.map((item) => (
              <tr key={item.sku} className="border-b border-border last:border-0">
                <td className="py-3 font-medium">{item.name}</td>
                <td className="py-3 text-muted-foreground">{item.sku}</td>
                <td className="py-3 text-muted-foreground">{item.supplier}</td>
                <td className="py-3">
                  {item.current} / {item.min} {item.unit}
                </td>
                <td className="py-3">
                  <Pill
                    tone={item.current <= 0 ? "red" : item.current <= item.min ? "amber" : "green"}
                  >
                    {item.current <= 0 ? "Out of stock" : item.current <= item.min ? "Low" : "OK"}
                  </Pill>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function StaffModule() {
  return (
    <Panel title="Staff members · Sample">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] text-left text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr className="border-b border-border">
              <th className="pb-3 font-medium">Name</th>
              <th className="pb-3 font-medium">Role</th>
              <th className="pb-3 font-medium">Shift</th>
              <th className="pb-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {demoStaff.map((member) => (
              <tr key={member.name} className="border-b border-border last:border-0">
                <td className="py-3 font-medium">{member.name}</td>
                <td className="py-3 text-muted-foreground">{member.role}</td>
                <td className="py-3 text-muted-foreground">{member.shift}</td>
                <td className="py-3">
                  <Pill tone={member.status === "On shift" ? "green" : "neutral"}>
                    {member.status}
                  </Pill>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function PaymentsModule() {
  return (
    <Panel title="Bills · Sample" action={<Pill tone="gold">Read only</Pill>}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr className="border-b border-border">
              <th className="pb-3 font-medium">Bill</th>
              <th className="pb-3 font-medium">Table</th>
              <th className="pb-3 font-medium">Time</th>
              <th className="pb-3 font-medium">Method</th>
              <th className="pb-3 font-medium">Total</th>
              <th className="pb-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {demoBills.map((bill) => (
              <tr key={bill.number} className="border-b border-border last:border-0">
                <td className="py-3 font-medium">#{bill.number}</td>
                <td className="py-3">{tableLabel(bill.table)}</td>
                <td className="py-3 text-muted-foreground">{bill.time}</td>
                <td className="py-3 text-muted-foreground">{PAYMENT_METHOD_LABEL[bill.method]}</td>
                <td className="py-3 font-medium">{inr(bill.total)}</td>
                <td className="py-3">
                  <Pill tone={PAYMENT_TONE[bill.status] ?? "neutral"}>
                    {PAYMENT_STATUS_LABEL[bill.status]}
                  </Pill>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function ReportsModule() {
  const total = demoSales.reduce((sum, day) => sum + day.sales, 0);
  const max = Math.max(...demoSales.map((day) => day.sales));
  const paidBills = demoBills.filter((bill) => bill.status === "paid");
  const average = paidBills.length
    ? paidBills.reduce((sum, bill) => sum + bill.total, 0) / paidBills.length
    : 0;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label="Sample weekly sales"
          value={inr(total)}
          icon={<IndianRupee className="size-4" />}
        />
        <Stat
          label="Sample paid bills"
          value={paidBills.length}
          icon={<ReceiptText className="size-4" />}
        />
        <Stat
          label="Average paid bill"
          value={inr(average)}
          icon={<TrendingUp className="size-4" />}
        />
      </div>
      <Panel title="Sales by day · Sample" className="mt-6">
        <div className="space-y-4">
          {demoSales.map((day) => (
            <div
              key={day.day}
              className="grid grid-cols-[3rem_minmax(0,1fr)_5rem] items-center gap-3 text-sm"
            >
              <span className="text-muted-foreground">{day.day}</span>
              <div className="h-2 overflow-hidden rounded-full bg-background">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${(day.sales / max) * 100}%` }}
                />
              </div>
              <span className="text-right font-medium">{inr(day.sales)}</span>
            </div>
          ))}
        </div>
      </Panel>
    </>
  );
}

function ReviewsModule() {
  const average = demoReviews.reduce((sum, review) => sum + review.rating, 0) / demoReviews.length;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Stat
          label="Sample average rating"
          value={`${average.toFixed(1)} / 5`}
          icon={<Star className="size-4" />}
        />
        <Stat
          label="Sample feedback"
          value={demoReviews.length}
          icon={<MessageSquareHeart className="size-4" />}
        />
      </div>
      <Panel title="Guest feedback · Sample" className="mt-6">
        <ReviewList />
      </Panel>
    </>
  );
}

function ReviewList() {
  return (
    <ul className="space-y-4">
      {demoReviews.map((review) => (
        <li key={review.table} className="rounded-xl bg-background p-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium">{tableLabel(review.table)}</span>
            <span className="flex text-primary" aria-label={`${review.rating} out of 5 stars`}>
              {Array.from({ length: review.rating }, (_, index) => (
                <Star key={index} className="size-3.5" fill="currentColor" />
              ))}
            </span>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">“{review.text}”</p>
        </li>
      ))}
    </ul>
  );
}

function StockList() {
  const lowStock = demoInventory.filter((item) => item.current <= item.min);
  return (
    <ul className="space-y-3 text-sm">
      {lowStock.map((item) => (
        <li key={item.name} className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <AlertTriangle className="size-4 text-warning" /> {item.name}
          </span>
          <Pill tone={item.current <= 0 ? "red" : "amber"}>
            {item.current} {item.unit}
          </Pill>
        </li>
      ))}
    </ul>
  );
}

function SettingsModule() {
  return (
    <Panel title="Restaurant settings · Sample" action={<Pill tone="gold">Read only</Pill>}>
      <dl className="divide-y divide-border">
        {demoSettings.map((setting) => (
          <div
            key={setting.label}
            className="grid gap-1 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] sm:gap-4"
          >
            <dt className="text-sm text-muted-foreground">{setting.label}</dt>
            <dd className="text-sm font-medium">{setting.value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}
