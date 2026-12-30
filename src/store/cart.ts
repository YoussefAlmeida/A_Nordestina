import { create } from "zustand";
import { persist } from "zustand/middleware";
import { jsonStorage } from "@/lib/storage";
import type { Addon, Catalog, Order, Product } from "@/types";

/** A sacola guarda só escolhas. Nome e preço vêm sempre do cardápio atual. */
export interface CartLine {
  key: string;
  productId: string;
  addonIds: string[];
  notes: string;
  quantity: number;
}

interface CartState {
  lines: CartLine[];
  /** Identifica a tentativa de pedido: tocar duas vezes não gera dois pedidos. */
  token: string;
  lastOrder: Order | null;
  add(line: Omit<CartLine, "key">): void;
  setQuantity(key: string, quantity: number): void;
  remove(key: string): void;
  clear(): void;
  finish(order: Order): void;
}

export const MAX_QUANTITY = 50;
const keyOf = (l: Omit<CartLine, "key">) => [l.productId, [...l.addonIds].sort().join("+"), l.notes.trim()].join("|");

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      token: crypto.randomUUID(),
      lastOrder: null,
      add: (line) =>
        set((s) => {
          const key = keyOf(line);
          const found = s.lines.find((l) => l.key === key);
          return {
            lines: found
              ? s.lines.map((l) => (l === found ? { ...l, quantity: Math.min(MAX_QUANTITY, l.quantity + line.quantity) } : l))
              : [...s.lines, { ...line, notes: line.notes.trim(), key }],
          };
        }),
      setQuantity: (key, quantity) =>
        set((s) => ({ lines: s.lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(MAX_QUANTITY, Math.max(1, quantity)) } : l)) })),
      remove: (key) => set((s) => ({ lines: s.lines.filter((l) => l.key !== key) })),
      clear: () => set({ lines: [] }),
      finish: (order) => set({ lines: [], lastOrder: order, token: crypto.randomUUID() }),
    }),
    { name: "nordestina:sacola:v1", storage: jsonStorage },
  ),
);

export interface PricedLine extends CartLine {
  product: Product;
  addons: Addon[];
  unitCents: number;
  totalCents: number;
}

export function priceCart(lines: CartLine[], catalog: Pick<Catalog, "products" | "addons">) {
  const priced: PricedLine[] = lines.flatMap((line) => {
    const product = catalog.products.find((p) => p.id === line.productId);
    if (!product) return [];
    const addons = catalog.addons.filter((a) => line.addonIds.includes(a.id) && product.addon_ids.includes(a.id));
    const unitCents = product.price_cents + addons.reduce((sum, a) => sum + a.price_cents, 0);
    return [{ ...line, product, addons, addonIds: addons.map((a) => a.id), unitCents, totalCents: unitCents * line.quantity }];
  });
  const sellable = priced.filter((l) => l.product.available);
  return {
    lines: priced,
    count: sellable.reduce((sum, l) => sum + l.quantity, 0),
    subtotalCents: sellable.reduce((sum, l) => sum + l.totalCents, 0),
    hasUnavailable: sellable.length < priced.length,
  };
}
