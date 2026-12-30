import { Plus } from "lucide-react";
import type { CSSProperties } from "react";
import { useCatalog } from "@/hooks/useCatalog";
import { useOverlay } from "@/hooks/useOverlay";
import { money } from "@/lib/format";
import { photoUrl } from "@/lib/image";
import { inkFor } from "@/lib/tone";
import { useCart } from "@/store/cart";
import { toast } from "@/store/toast";
import type { Product } from "@/types";

export type CardLook = "adapta" | "poster" | "linha";
const looks: Record<CardLook, string> = {
  adapta: "card-linha card-adapta", // linha no celular, pôster a partir de 640 px
  poster: "card-poster",
  linha: "card-linha",
};

export function ProductCard({ product, look = "adapta", large, eager, className = "" }: { product: Product; look?: CardLook; large?: boolean; eager?: boolean; className?: string }) {
  const item = useOverlay("item");
  const bag = useOverlay("sacola");
  const add = useCart((s) => s.add);
  const { menu } = useCatalog();
  const { available, name, price_cents } = product;
  const paused = !menu.settings.accepting_orders;

  function quickAdd() {
    // Com adicionais, abre a personalização: é onde o cliente completa o pedido.
    if (product.addon_ids.length) return item.open(product.id);
    add({ productId: product.id, addonIds: [], notes: "", quantity: 1 });
    toast.ok(`${name} na sacola`, { label: "Ver", run: () => bag.open("1") });
  }

  return (
    <article className={`card ${looks[look]} ${className}`} style={{ "--tom": product.image_tone, "--tinta": inkFor(product.image_tone) } as CSSProperties}>
      <h3 className={`font-bold leading-[1.12] ${large ? "text-[clamp(26px,3vw,40px)] tracking-[-0.015em]" : "text-[21px]"}`}>
        <button type="button" onClick={() => item.open(product.id)} className="text-left after:absolute after:inset-0 after:rounded-[28px] focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:-outline-offset-6 focus-visible:after:outline-current">{name}</button>
      </h3>
      <p className={`mt-1.5 ${large ? "max-w-[34ch] text-[17px]" : "line-clamp-3 text-[15px] leading-snug"} opacity-90`}>{product.short_description}</p>
      <p className={`mt-2.5 font-display font-bold tabular-nums ${large ? "text-2xl" : "text-[19px]"}`}>{money(price_cents)}</p>

      {product.image_url && (
        <div className="card-foto">
          <img src={photoUrl(product.image_url)} alt="" width={640} height={800} loading={eager ? "eager" : "lazy"} decoding="async" className={available ? "" : "opacity-45 grayscale"} />
        </div>
      )}

      {available ? (
        <button type="button" onClick={quickAdd} disabled={paused} aria-label={`Adicionar ${name} ao pedido`} className="absolute right-3.5 bottom-3.5 flex min-h-12 min-w-12 items-center justify-center gap-1.5 rounded-full bg-creme px-3 font-display text-base font-semibold text-profundo transition duration-200 hover:bg-areia active:scale-95 disabled:opacity-50 sm:right-5 sm:bottom-5 sm:px-5">
          <Plus size={20} strokeWidth={2.2} aria-hidden /><span className={look === "poster" ? "" : "hidden sm:inline"}>Adicionar</span>
        </button>
      ) : (
        <span className="absolute right-3.5 bottom-3.5 rounded-full bg-profundo px-4 py-2 text-sm font-semibold text-creme sm:right-5 sm:bottom-5">Indisponível</span>
      )}
    </article>
  );
}
