import { createFileRoute, Link } from "@tanstack/react-router";
import { BellRing, QrCode, ReceiptText, UtensilsCrossed } from "lucide-react";
import hero from "@/assets/hero.jpg.asset.json";
import { Logo } from "@/components/app/Logo";
import { PureVegBadge } from "@/components/app/bits";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mahaveer Kitchen | Pure Veg. Pure Taste. Pure Happiness." },
      { name: "description", content: "Pure vegetarian restaurant. Scan the QR code at your table to browse the menu, order, call a waiter and pay your bill." },
      { property: "og:title", content: "Mahaveer Kitchen | Pure Veg. Pure Taste. Pure Happiness." },
      { property: "og:description", content: "Scan, order and pay from your table at Mahaveer Kitchen." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: hero.url },
      { name: "twitter:image", content: hero.url },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const STEPS = [
  { icon: QrCode, title: "Scan", text: "Scan the QR code on your table. No app and no sign-up." },
  { icon: UtensilsCrossed, title: "Order", text: "Browse the menu, customise your dishes and send your order to the kitchen." },
  { icon: BellRing, title: "Relax", text: "Track your food live and call a waiter with one tap." },
  { icon: ReceiptText, title: "Pay", text: "Get your bill on your phone and pay online or in cash." },
];

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-5">
        <Logo tagline />
        <Button asChild variant="ghost" size="sm"><Link to="/auth">Staff sign in</Link></Button>
      </header>
      <main className="mx-auto max-w-6xl px-5 pb-20">
        <section className="relative isolate overflow-hidden rounded-[2rem] border border-border">
          <img src={hero.url} alt="Paneer butter masala, dal makhani, naan and saffron rice" fetchPriority="high" width={1600} height={900} className="absolute inset-0 -z-10 size-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-background/60" />
          <div className="flex min-h-[26rem] flex-col justify-end gap-5 p-7 sm:min-h-[32rem] sm:p-14">
            <PureVegBadge className="w-fit bg-background/60" />
            <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-6xl">Pure Veg. Pure Taste. Pure Happiness.</h1>
            <p className="max-w-lg text-base text-foreground/80">Honest vegetarian cooking, served with care. Order straight from your table at Mahaveer Kitchen.</p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-12 rounded-full px-7"><Link to="/menu">View the menu</Link></Button>
            </div>
          </div>
        </section>
        <section className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <div key={s.title} className="rounded-2xl border border-border bg-card p-6">
              <s.icon className="size-5 text-primary" />
              <h2 className="mt-4 font-semibold">{s.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
