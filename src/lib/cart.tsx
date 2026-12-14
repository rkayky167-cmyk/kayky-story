import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { CartItem } from "@/lib/cart-message";

export type StoredCartItem = CartItem & { maxStock?: number };

const KEY = "kayky-cart";
type Ctx = {
  items: StoredCartItem[];
  count: number;
  open: boolean;
  setOpen: (v: boolean) => void;
  add: (p: Omit<StoredCartItem, "qty">) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
};
const CartCtx = createContext<Ctx | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<StoredCartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      /* ignore */
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify(items));
  }, [items, loaded]);

  const value: Ctx = {
    items,
    open,
    setOpen,
    count: items.reduce((s, i) => s + i.qty, 0),
    add: (p) =>
      setItems((prev) => {
        const existing = prev.find((i) => i.id === p.id);
        const limit = typeof p.maxStock === "number" ? p.maxStock : existing?.maxStock;

        if (typeof limit === "number" && limit <= 0) return prev;

        if (existing) {
          const nextQty = typeof limit === "number" ? Math.min(existing.qty + 1, limit) : existing.qty + 1;
          return prev.map((i) =>
            i.id === p.id ? { ...i, ...p, maxStock: limit, qty: nextQty } : i
          );
        }

        return [...prev, { ...p, maxStock: limit, qty: 1 }];
      }),
    setQty: (id, qty) =>
      setItems((prev) => {
        if (qty <= 0) return prev.filter((i) => i.id !== id);
        return prev.flatMap((i) => {
          if (i.id !== id) return [i];
          if (typeof i.maxStock === "number" && i.maxStock <= 0) return [];
          const clamped = typeof i.maxStock === "number" ? Math.min(qty, i.maxStock) : qty;
          return clamped <= 0 ? [] : [{ ...i, qty: clamped }];
        });
      }),
    remove: (id) => setItems((prev) => prev.filter((i) => i.id !== id)),
    clear: () => setItems([]),
  };

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export function useCart() {
  const c = useContext(CartCtx);
  if (!c) throw new Error("useCart fora do CartProvider");
  return c;
}
