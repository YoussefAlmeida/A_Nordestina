import { useLocation } from "react-router";
import { useCartSummary } from "@/hooks/useCatalog";
import { useOverlay } from "@/hooks/useOverlay";
import { money, plural } from "@/lib/format";

/** Botão fixo do celular: o pedido fica sempre a um toque. */
export function OrderBar() {
  const { count, subtotalCents } = useCartSummary();
  const { pathname } = useLocation();
  const bag = useOverlay("sacola");
  if (!count || pathname === "/checkout" || pathname === "/pedido") return null;
  return (
    <>
      <div className="h-24 bg-profundo md:hidden" aria-hidden />
      <div className="no-escuro fixed inset-x-0 bottom-0 z-20 px-4 pb-[calc(12px+env(safe-area-inset-bottom))] md:hidden">
        <button type="button" onClick={() => bag.open("1")} className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-full bg-caramelo px-6 font-display text-[17px] font-bold text-profundo shadow-[0_10px_30px_rgb(43_19_11/0.4)] transition active:scale-[0.98] animate-[sobe_.4s_var(--ease-suave)]">
          <span>Ver pedido</span>
          <span className="tabular-nums">{plural(count, "item", "itens")}, {money(subtotalCents)}</span>
        </button>
      </div>
    </>
  );
}
