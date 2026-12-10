import { useCallback, useEffect, useState } from "react";

export type CartLine = {
  key: string;
  menuItemId: string;
  name: string;
  variantId: string | null;
  variantName: string | null;
  addonIds: string[];
  addonNames: string[];
  unitPrice: number;
  quantity: number;
  notes: string;
};

export const lineKey = (menuItemId: string, variantId: string | null, addonIds: string[]) =>
  [menuItemId, variantId ?? "-", [...addonIds].sort().join("+")].join("|");

export const cartSubtotal = (lines: { unitPrice: number; quantity: number }[]) =>
  lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);

const storageKey = (tableToken: string) => `mk-cart-${tableToken}`;

/** Cart kept in the browser per table, so a refresh does not lose it. */
export function useCart(tableToken: string | null) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!tableToken) return;
    try {
      const raw = window.localStorage.getItem(storageKey(tableToken));
      if (raw) setLines(JSON.parse(raw) as CartLine[]);
    } catch {
      // ignore a corrupt cart
    }
    setReady(true);
  }, [tableToken]);

  useEffect(() => {
    if (!tableToken || !ready) return;
    window.localStorage.setItem(storageKey(tableToken), JSON.stringify(lines));
  }, [lines, tableToken, ready]);

  const add = useCallback((line: Omit<CartLine, "key">) => {
    const key = lineKey(line.menuItemId, line.variantId, line.addonIds);
    setLines((prev) => {
      const existing = prev.find((l) => l.key === key);
      if (existing) {
        return prev.map((l) =>
          l.key === key ? { ...l, quantity: Math.min(50, l.quantity + line.quantity), notes: line.notes || l.notes } : l,
        );
      }
      return [...prev, { ...line, key }];
    });
  }, []);

  const setQuantity = useCallback((key: string, quantity: number) => {
    setLines((prev) =>
      quantity <= 0 ? prev.filter((l) => l.key !== key) : prev.map((l) => (l.key === key ? { ...l, quantity: Math.min(50, quantity) } : l)),
    );
  }, []);

  const removeItem = useCallback((menuItemId: string) => setLines((prev) => prev.filter((l) => l.menuItemId !== menuItemId)), []);
  const clear = useCallback(() => setLines([]), []);

  return {
    lines,
    add,
    setQuantity,
    removeItem,
    clear,
    count: lines.reduce((n, l) => n + l.quantity, 0),
    subtotal: cartSubtotal(lines),
  };
}
