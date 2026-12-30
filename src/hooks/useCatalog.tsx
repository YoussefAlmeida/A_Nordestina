import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { errorText, service } from "@/services";
import { priceCart, useCart } from "@/store/cart";
import type { Catalog } from "@/types";

interface CatalogContext {
  status: "carregando" | "pronto" | "erro";
  error: string;
  /** Tudo, para o painel. */
  catalog: Catalog;
  /** Só o que o cliente pode ver. */
  menu: Catalog;
  reload(): Promise<void>;
}

const blank: Catalog = {
  categories: [], products: [], addons: [],
  settings: { whatsapp_number: "", opening_hours: "", accepting_orders: true, preview_mode: false, delivery_enabled: true, pickup_enabled: true, delivery_fee_cents: 0, min_order_cents: 0 },
};
const Context = createContext<CatalogContext | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState<Catalog>();
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    setError("");
    try {
      setCatalog(await (await service()).getCatalog());
    } catch (e) {
      setError(errorText(e));
    }
  }, []);
  useEffect(() => void reload(), [reload]);

  const value = useMemo<CatalogContext>(() => {
    const all = catalog ?? blank;
    const categories = all.categories.filter((c) => c.active);
    const visible = new Set(categories.map((c) => c.id));
    const addons = all.addons.filter((a) => a.active);
    const active = new Set(addons.map((a) => a.id));
    const products = all.products
      .filter((p) => visible.has(p.category_id))
      .map((p) => ({ ...p, addon_ids: p.addon_ids.filter((id) => active.has(id)) }));
    return {
      status: catalog ? "pronto" : error ? "erro" : "carregando",
      error, catalog: all, menu: { ...all, categories, addons, products }, reload,
    };
  }, [catalog, error, reload]);

  return <Context value={value}>{children}</Context>;
}

export function useCatalog() {
  const value = use(Context);
  if (!value) throw new Error("useCatalog precisa do CatalogProvider");
  return value;
}

export function useCartSummary() {
  const lines = useCart((s) => s.lines);
  const { menu } = useCatalog();
  return useMemo(() => priceCart(lines, menu), [lines, menu]);
}
