import { cn } from "@/lib/utils";

/** Mahaveer Kitchen mark: a leaf held in a ring. Colours come from the theme, so it works on dark and light. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-9", className)} aria-hidden="true">
      <circle cx="32" cy="32" r="27" fill="none" stroke="var(--primary)" strokeWidth="2.5" />
      <path d="M32 50c-11-6-14-20 0-36 14 16 11 30 0 36Z" fill="var(--veg)" />
      <path d="M32 50V26" stroke="var(--background)" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className, tagline = false }: { className?: string; tagline?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="flex min-w-0 flex-col leading-none">
        <span className="truncate text-[15px] font-semibold tracking-tight text-foreground">
          Mahaveer <span className="font-light text-primary">Kitchen</span>
        </span>
        {tagline && (
          <span className="mt-1 truncate text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            Pure Veg · Pure Taste
          </span>
        )}
      </span>
    </span>
  );
}
