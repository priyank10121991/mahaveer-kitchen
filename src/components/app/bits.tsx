import type { ReactNode } from "react";
import { Leaf, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export function VegMark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-veg", className)} title="Vegetarian">
      <span className="size-2 rounded-full bg-veg" />
    </span>
  );
}

export function PureVegBadge({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border border-veg/40 bg-veg/10 px-3 py-1 text-xs font-medium text-veg", className)}>
      <Leaf className="size-3.5" /> 100% Pure Vegetarian
    </span>
  );
}

const TONES = {
  neutral: "border-border bg-secondary text-muted-foreground",
  gold: "border-primary/40 bg-primary/10 text-primary",
  green: "border-veg/40 bg-veg/10 text-veg",
  red: "border-destructive/40 bg-destructive/10 text-destructive",
  amber: "border-warning/40 bg-warning/10 text-warning",
  blue: "border-info/40 bg-info/10 text-info",
} as const;
export type Tone = keyof typeof TONES;

export function Pill({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium", TONES[tone], className)}>
      {children}
    </span>
  );
}

export const ORDER_TONE: Record<string, Tone> = {
  pending: "amber",
  confirmed: "blue",
  preparing: "gold",
  ready: "green",
  served: "neutral",
  completed: "neutral",
  cancelled: "red",
};
export const PAYMENT_TONE: Record<string, Tone> = { unpaid: "neutral", pending: "amber", paid: "green", failed: "red", refunded: "blue" };
export const TABLE_TONE: Record<string, Tone> = {
  available: "green",
  occupied: "neutral",
  order_pending: "amber",
  food_preparing: "gold",
  bill_requested: "blue",
  payment_pending: "amber",
  cleaning: "red",
};

export function Stepper({ value, onChange, size = "md", min = 0 }: { value: number; onChange: (v: number) => void; size?: "md" | "lg"; min?: number }) {
  const btn = size === "lg" ? "size-11" : "size-9";
  return (
    <div className="inline-flex items-center rounded-full border border-primary/50 bg-primary/10 text-primary">
      <button type="button" aria-label="Decrease quantity" disabled={value <= min} onClick={() => onChange(value - 1)} className={cn("inline-flex items-center justify-center rounded-full disabled:opacity-40", btn)}>
        <Minus className="size-4" />
      </button>
      <span className="min-w-6 text-center text-sm font-semibold tabular-nums" aria-live="polite">{value}</span>
      <button type="button" aria-label="Increase quantity" onClick={() => onChange(value + 1)} className={cn("inline-flex items-center justify-center rounded-full", btn)}>
        <Plus className="size-4" />
      </button>
    </div>
  );
}

export function Empty({ title, hint, icon }: { title: string; hint?: string | undefined; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border px-6 py-12 text-center">
      {icon && <div className="mb-3 text-muted-foreground">{icon}</div>}
      <p className="text-sm font-medium text-foreground">{title}</p>
      {hint && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Stat({ label, value, hint, icon }: { label: string; value: ReactNode; hint?: string; icon?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>{label}</span>
        {icon}
      </div>
      <div className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-foreground">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

export function SampleTag() {
  return <Pill tone="neutral" className="text-[10px] uppercase tracking-wide">Sample</Pill>;
}

export function Panel({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-border bg-card", className)}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
          <h2 className="text-sm font-semibold text-foreground">{title}</h2>
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function SelectBox({ className, ...props }: React.ComponentProps<"select">) {
  return <select {...props} className={cn("h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50", className)} />;
}

export function Field({ label, children, hint, className }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <label className={cn("block space-y-1.5 text-sm", className)}>
      <span className="font-medium text-foreground">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { id: T; label: string; count?: number }[] }) {
  return (
    <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-full border border-border bg-card p-1">
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)} className={cn("shrink-0 rounded-full px-4 py-1.5 text-sm transition-colors", value === o.id ? "bg-primary font-medium text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
          {o.label}{o.count !== undefined && o.count > 0 ? ` (${o.count})` : ""}
        </button>
      ))}
    </div>
  );
}
