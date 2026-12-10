import { memo, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { BellRing, ChevronRight, Clock, Plus, ReceiptText, Search, ShoppingBag, Sparkles, Wifi, QrCode } from "lucide-react";
import { toast } from "sonner";
import hero from "@/assets/hero.jpg.asset.json";
import { Logo } from "@/components/app/Logo";
import { Empty, ORDER_TONE, Pill, PureVegBadge, Stepper, VegMark } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ItemDialog } from "@/components/customer/ItemDialog";
import { CartSheet } from "@/components/customer/CartSheet";
import { CallWaiterDialog, WifiDialog } from "@/components/customer/TableActions";
import { menuQuery, type MenuItem, type TableContext } from "@/lib/customer-api";
import { lineKey, useCart } from "@/lib/cart";
import { inr, tableLabel } from "@/lib/format";
import { ORDER_STATUS_LABEL } from "@/lib/order-status";
import { cn } from "@/lib/utils";

type Props = { tableToken: string | null; ctx: TableContext | null; refreshCtx: () => void };

export function MenuExperience({ tableToken, ctx, refreshCtx }: Props) {
  const queryClient = useQueryClient();
  const menu = useQuery(menuQuery);
  const cart = useCart(tableToken);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [detail, setDetail] = useState<MenuItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [waiterOpen, setWaiterOpen] = useState(false);
  const [wifiOpen, setWifiOpen] = useState(false);

  const canOrder = !!ctx && !!tableToken && ctx.ordering_enabled;
  const categories = menu.data?.categories ?? [];
  const catIds = useMemo(() => new Set(categories.map((c) => c.id)), [categories]);
  const items = useMemo(() => (menu.data?.items ?? []).filter((i) => catIds.has(i.category_id)), [menu.data, catIds]);
  const catImage = useMemo(() => new Map(categories.map((c) => [c.id, c.image_url])), [categories]);
  const imageFor = (i: MenuItem) => i.image_url ?? catImage.get(i.category_id) ?? null;

  const qtyByItem = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of cart.lines) m.set(l.menuItemId, (m.get(l.menuItemId) ?? 0) + l.quantity);
    return m;
  }, [cart.lines]);

  const q = search.trim().toLowerCase();
  const filtered = items.filter(
    (i) => (category === "all" || i.category_id === category) && (!q || i.name.toLowerCase().includes(q) || i.description.toLowerCase().includes(q)),
  );
  const specials = items.filter((i) => i.is_special);
  const bestsellers = items.filter((i) => i.is_bestseller);
  const showFeatured = !q && category === "all";

  const quickAdd = (item: MenuItem) => {
    if (item.menu_item_variants.length > 0 || item.menu_addons.length > 0) {
      setDetail(item);
      return;
    }
    cart.add({ menuItemId: item.id, name: item.name, variantId: null, variantName: null, addonIds: [], addonNames: [], unitPrice: Number(item.price), quantity: 1, notes: "" });
  };
  const changeQty = (item: MenuItem, next: number) => {
    const simple = item.menu_item_variants.length === 0 && item.menu_addons.length === 0;
    if (!simple) {
      if (next > (qtyByItem.get(item.id) ?? 0)) setDetail(item);
      else setCartOpen(true);
      return;
    }
    if (next > (qtyByItem.get(item.id) ?? 0)) quickAdd(item);
    else cart.setQuantity(lineKey(item.id, null, []), next);
  };

  return (
    <div className="min-h-screen bg-background pb-28">
      <header className="glass sticky top-0 z-30 border-b border-border">
        <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <Logo tagline />
          <div className="flex items-center gap-2">
            {ctx && (
              <>
                <Pill tone={ctx.is_open ? "green" : "red"} className="hidden sm:inline-flex">
                  <span className={cn("size-1.5 rounded-full", ctx.is_open ? "bg-veg" : "bg-destructive")} /> {ctx.is_open ? "Open" : "Closed"}
                </Pill>
                <Pill tone="gold" className="px-3 py-1 text-sm">{tableLabel(ctx.table_number)}</Pill>
                <Button variant="outline" size="icon" className="relative rounded-full" aria-label={`Open cart, ${cart.count} items`} onClick={() => setCartOpen(true)}>
                  <ShoppingBag />
                  {cart.count > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-semibold text-primary-foreground">{cart.count}</span>
                  )}
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4">
        <section className="relative isolate mt-4 overflow-hidden rounded-3xl border border-border">
          <img src={hero.url} alt="A spread of Indian vegetarian dishes" fetchPriority="high" width={1600} height={900} className="absolute inset-0 -z-10 size-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-background/55" />
          <div className="flex min-h-56 flex-col justify-end gap-3 p-6 sm:min-h-72 sm:p-10">
            <PureVegBadge className="w-fit bg-background/60" />
            <h1 className="max-w-xl text-3xl font-semibold tracking-tight sm:text-4xl">
              {ctx ? "Welcome to Mahaveer Kitchen" : "The Mahaveer Kitchen menu"}
            </h1>
            <p className="max-w-md text-sm text-foreground/80 sm:text-base">Pure Veg. Pure Taste. Pure Happiness.</p>
          </div>
        </section>

        {!ctx && (
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-border bg-card p-4 text-sm text-muted-foreground">
            <QrCode className="size-5 shrink-0 text-primary" /> To order, scan the QR code on your table. You can browse the full menu here.
          </div>
        )}
        {ctx && !ctx.ordering_enabled && (
          <div className="mt-4 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
            Ordering from the table is closed right now. Please ask our staff for help.
          </div>
        )}

        {ctx && tableToken && (
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Button variant="outline" className="h-12 justify-start rounded-2xl bg-card" onClick={() => setWaiterOpen(true)}>
              <BellRing className="text-primary" /> Call Waiter
              {ctx.open_requests.length > 0 && <Pill tone="gold" className="ml-auto">{ctx.open_requests.length}</Pill>}
            </Button>
            {ctx.wifi && (
              <Button variant="outline" className="h-12 justify-start rounded-2xl bg-card" onClick={() => setWifiOpen(true)}>
                <Wifi className="text-primary" /> Free Wi-Fi
              </Button>
            )}
            {ctx.open_bill_token && (
              <Button asChild variant="outline" className="col-span-2 h-12 justify-start rounded-2xl bg-card sm:col-span-1">
                <Link to="/bill/$billToken" params={{ billToken: ctx.open_bill_token }}>
                  <ReceiptText className="text-primary" /> View your bill
                </Link>
              </Button>
            )}
          </div>
        )}

        {ctx && ctx.active_orders.length > 0 && (
          <div className="mt-4 space-y-2">
            {ctx.active_orders.map((o) => (
              <Link key={o.token} to="/order/$orderToken" params={{ orderToken: o.token }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 transition-colors hover:border-primary/50">
                <span className="min-w-0">
                  <span className="block text-sm font-medium">Order #{o.order_number} · {inr(o.total)}</span>
                  <span className="block text-xs text-muted-foreground">Tap to track your order live</span>
                </span>
                <span className="flex items-center gap-1">
                  <Pill tone={ORDER_TONE[o.status] ?? "neutral"}>{ORDER_STATUS_LABEL[o.status]}</Pill>
                  <ChevronRight className="size-4 text-muted-foreground" />
                </span>
              </Link>
            ))}
          </div>
        )}

        <div className="relative mt-6">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search dishes" aria-label="Search dishes" className="h-12 rounded-full border-border bg-card pl-11" />
        </div>

        {menu.isLoading && (
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}
          </div>
        )}
        {menu.isError && <div className="mt-6"><Empty title="We couldn't load the menu" hint="Please check your connection and reload the page." /></div>}

        {showFeatured && specials.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold tracking-tight"><Sparkles className="size-4 text-primary" /> Today's special</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {specials.map((i) => (
                <button key={i.id} type="button" onClick={() => setDetail(i)} className="grid grid-cols-[minmax(0,1fr)_7rem] items-center gap-4 overflow-hidden rounded-2xl border border-primary/30 bg-card p-4 text-left transition-colors hover:border-primary/60">
                  <span className="min-w-0">
                    <span className="flex items-center gap-2"><VegMark /><span className="truncate font-medium">{i.name}</span></span>
                    <span className="mt-1 line-clamp-2 text-sm text-muted-foreground">{i.description}</span>
                    <span className="mt-2 block font-semibold tabular-nums text-primary">{inr(i.price)}</span>
                  </span>
                  <FoodImage src={imageFor(i)} alt={i.name} className="aspect-square w-28" />
                </button>
              ))}
            </div>
          </section>
        )}

        {showFeatured && bestsellers.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-3 text-lg font-semibold tracking-tight">Bestsellers</h2>
            <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
              {bestsellers.map((i) => (
                <button key={i.id} type="button" onClick={() => setDetail(i)} className="w-40 shrink-0 overflow-hidden rounded-2xl border border-border bg-card text-left transition-colors hover:border-primary/50">
                  <FoodImage src={imageFor(i)} alt={i.name} className="aspect-[4/3] w-full rounded-none" />
                  <span className="block p-3">
                    <span className="block truncate text-sm font-medium">{i.name}</span>
                    <span className="block text-sm tabular-nums text-muted-foreground">{inr(i.price)}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        <nav aria-label="Menu categories" className="glass sticky top-[61px] z-20 -mx-4 mt-8 border-b border-border px-4 py-3">
          <div className="no-scrollbar flex gap-2 overflow-x-auto">
            {[{ id: "all", name: "All" }, ...categories].map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={category === c.id}
                onClick={() => setCategory(c.id)}
                className={cn(
                  "shrink-0 rounded-full border px-4 py-2 text-sm transition-colors",
                  category === c.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {c.name}
              </button>
            ))}
          </div>
        </nav>

        <div className="mt-6 space-y-10">
          {categories
            .filter((c) => category === "all" || c.id === category)
            .map((c) => {
              const list = filtered.filter((i) => i.category_id === c.id);
              if (list.length === 0) return null;
              return (
                <section key={c.id}>
                  <h2 className="mb-3 text-lg font-semibold tracking-tight">{c.name} <span className="text-sm font-normal text-muted-foreground">({list.length})</span></h2>
                  <div className="grid gap-3 md:grid-cols-2">
                    {list.map((i) => (
                      <ItemCard key={i.id} item={i} image={imageFor(i)} qty={qtyByItem.get(i.id) ?? 0} canOrder={canOrder} onOpen={setDetail} onQty={changeQty} />
                    ))}
                  </div>
                </section>
              );
            })}
          {!menu.isLoading && !menu.isError && filtered.length === 0 && <Empty title="No dishes found" hint="Try a different search or category." />}
        </div>
      </main>

      {ctx && tableToken && cart.count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 p-4">
          <button type="button" onClick={() => setCartOpen(true)} className="mx-auto flex h-14 w-full max-w-md items-center justify-between rounded-full bg-primary px-6 text-primary-foreground shadow-lg shadow-background/60 transition-transform active:scale-[0.98]">
            <span className="flex items-center gap-2 text-sm font-semibold"><ShoppingBag className="size-5" /> {cart.count} {cart.count === 1 ? "item" : "items"}</span>
            <span className="text-sm font-semibold">View cart · {inr(cart.subtotal)}</span>
          </button>
        </div>
      )}

      <ItemDialog
        item={detail}
        image={detail ? imageFor(detail) : null}
        canOrder={canOrder}
        onClose={() => setDetail(null)}
        onAdd={(line) => {
          cart.add(line);
          toast.success(`${line.name} added to cart`);
        }}
      />
      {ctx && tableToken && (
        <>
          <CartSheet open={cartOpen} onOpenChange={setCartOpen} cart={cart} ctx={ctx} tableToken={tableToken} onOrderFailed={() => { void queryClient.invalidateQueries({ queryKey: menuQuery.queryKey }); refreshCtx(); }} />
          <CallWaiterDialog open={waiterOpen} onOpenChange={setWaiterOpen} tableToken={tableToken} ctx={ctx} onDone={refreshCtx} />
          {ctx.wifi && <WifiDialog open={wifiOpen} onOpenChange={setWifiOpen} wifi={ctx.wifi} />}
        </>
      )}
    </div>
  );
}

function FoodImage({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  if (!src) return <div className={cn("rounded-xl bg-secondary", className)} aria-hidden="true" />;
  return <img src={src} alt={alt} loading="lazy" width={400} height={300} className={cn("rounded-xl object-cover", className)} />;
}

const ItemCard = memo(function ItemCard({ item, image, qty, canOrder, onOpen, onQty }: { item: MenuItem; image: string | null; qty: number; canOrder: boolean; onOpen: (i: MenuItem) => void; onQty: (i: MenuItem, next: number) => void }) {
  const orderable = item.is_available && item.in_stock;
  return (
    <article className={cn("grid grid-cols-[minmax(0,1fr)_7rem] gap-4 rounded-2xl border border-border bg-card p-4", !orderable && "opacity-60")}>
      <button type="button" onClick={() => onOpen(item)} className="min-w-0 text-left">
        <span className="flex flex-wrap items-center gap-2">
          <VegMark />
          {item.is_bestseller && <Pill tone="gold">Bestseller</Pill>}
        </span>
        <span className="mt-1.5 block font-medium leading-snug">{item.name}</span>
        <span className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.description}</span>
        <span className="mt-2 flex items-center gap-3 text-sm">
          <span className="font-semibold tabular-nums">{inr(item.price)}</span>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Clock className="size-3" /> {item.prep_minutes} min</span>
        </span>
      </button>
      <div className="flex flex-col items-center gap-2">
        <button type="button" onClick={() => onOpen(item)} aria-label={`View ${item.name}`} className="w-full">
          <FoodImage src={image} alt={item.name} className="aspect-square w-full" />
        </button>
        {!orderable ? (
          <Pill tone="red">{item.in_stock ? "Unavailable" : "Out of stock"}</Pill>
        ) : !canOrder ? null : qty > 0 ? (
          <Stepper value={qty} onChange={(v) => onQty(item, v)} />
        ) : (
          <Button size="sm" variant="outline" className="h-9 w-full rounded-full border-primary/50 text-primary hover:bg-primary/10 hover:text-primary" onClick={() => onQty(item, 1)}>
            <Plus /> Add
          </Button>
        )}
      </div>
    </article>
  );
});
