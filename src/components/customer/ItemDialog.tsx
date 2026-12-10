import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Pill, Stepper, VegMark } from "@/components/app/bits";
import { inr } from "@/lib/format";
import type { MenuItem } from "@/lib/customer-api";
import type { CartLine } from "@/lib/cart";
import { cn } from "@/lib/utils";

type Props = {
  item: MenuItem | null;
  image: string | null;
  canOrder: boolean;
  onClose: () => void;
  onAdd: (line: Omit<CartLine, "key">) => void;
};

export function ItemDialog({ item, image, canOrder, onClose, onAdd }: Props) {
  const [variantId, setVariantId] = useState<string | null>(null);
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!item) return;
    const variants = [...item.menu_item_variants].sort((a, b) => a.sort_order - b.sort_order);
    setVariantId(variants[0]?.id ?? null);
    setAddonIds([]);
    setNotes("");
    setQuantity(1);
  }, [item]);

  if (!item) return null;
  const variants = [...item.menu_item_variants].sort((a, b) => a.sort_order - b.sort_order);
  const addons = [...item.menu_addons].sort((a, b) => a.sort_order - b.sort_order);
  const variant = variants.find((v) => v.id === variantId) ?? null;
  const chosenAddons = addons.filter((a) => addonIds.includes(a.id));
  const unitPrice = Number(variant?.price ?? item.price) + chosenAddons.reduce((s, a) => s + Number(a.price), 0);
  const orderable = item.is_available && item.in_stock;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] gap-0 overflow-y-auto border-border bg-surface p-0 sm:max-w-lg">
        {image && <img src={image} alt={item.name} width={800} height={600} className="aspect-[16/10] w-full object-cover" />}
        <div className="space-y-5 p-5">
          <DialogHeader className="space-y-2 text-left">
            <div className="flex flex-wrap items-center gap-2">
              <VegMark />
              {item.is_bestseller && <Pill tone="gold">Bestseller</Pill>}
              {item.is_special && <Pill tone="green">Today's special</Pill>}
              {!orderable && <Pill tone="red">{item.in_stock ? "Unavailable" : "Out of stock"}</Pill>}
            </div>
            <DialogTitle className="text-xl">{item.name}</DialogTitle>
            <DialogDescription>{item.description}</DialogDescription>
            <div className="flex items-center gap-3 text-sm">
              <span className="font-semibold text-foreground">{inr(variant?.price ?? item.price)}</span>
              <span className="inline-flex items-center gap-1 text-muted-foreground"><Clock className="size-3.5" /> {item.prep_minutes} min</span>
            </div>
          </DialogHeader>

          {variants.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Choose an option</p>
              <div className="grid gap-2">
                {variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setVariantId(v.id)}
                    aria-pressed={variantId === v.id}
                    className={cn(
                      "flex items-center justify-between rounded-xl border px-4 py-3 text-sm transition-colors",
                      variantId === v.id ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground hover:bg-card",
                    )}
                  >
                    <span>{v.name}</span>
                    <span className="tabular-nums">{inr(v.price)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {addons.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Add extras <span className="font-normal text-muted-foreground">(optional)</span></p>
              <div className="grid gap-2">
                {addons.map((a) => (
                  <Label key={a.id} className="flex cursor-pointer items-center justify-between rounded-xl border border-border px-4 py-3 text-sm font-normal">
                    <span className="flex items-center gap-3">
                      <Checkbox
                        checked={addonIds.includes(a.id)}
                        onCheckedChange={(c) => setAddonIds((prev) => (c ? [...prev, a.id] : prev.filter((x) => x !== a.id)))}
                      />
                      {a.name}
                    </span>
                    <span className="tabular-nums text-muted-foreground">+ {inr(a.price)}</span>
                  </Label>
                ))}
              </div>
            </div>
          )}

          {canOrder && orderable && (
            <div className="space-y-2">
              <Label htmlFor="item-notes" className="text-sm font-medium">Special instructions</Label>
              <Textarea id="item-notes" value={notes} maxLength={300} onChange={(e) => setNotes(e.target.value)} placeholder="Less spicy, no onion, Jain preparation…" className="min-h-20 bg-background" />
            </div>
          )}
        </div>

        {canOrder && orderable && (
          <div className="sticky bottom-0 flex items-center gap-3 border-t border-border bg-surface p-4">
            <Stepper value={quantity} min={1} onChange={(v) => setQuantity(Math.min(50, Math.max(1, v)))} size="lg" />
            <Button
              className="h-11 flex-1 rounded-full text-base"
              onClick={() => {
                onAdd({
                  menuItemId: item.id,
                  name: item.name,
                  variantId: variant?.id ?? null,
                  variantName: variant?.name ?? null,
                  addonIds: chosenAddons.map((a) => a.id),
                  addonNames: chosenAddons.map((a) => a.name),
                  unitPrice,
                  quantity,
                  notes: notes.trim(),
                });
                onClose();
              }}
            >
              Add to cart · {inr(unitPrice * quantity)}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
