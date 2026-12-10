import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

/** Destructive action that needs a second tap within a few seconds. */
export function ConfirmButton({ children, confirmLabel = "Tap again to confirm", onConfirm, disabled, size = "sm" }: { children: ReactNode; confirmLabel?: string; onConfirm: () => void; disabled?: boolean; size?: "sm" | "default" | "icon" }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3500);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <Button type="button" size={armed && size === "icon" ? "sm" : size} variant={armed ? "destructive" : "outline"} disabled={disabled ?? false} className="rounded-full" onClick={() => (armed ? (setArmed(false), onConfirm()) : setArmed(true))}>
      {armed ? confirmLabel : children}
    </Button>
  );
}
