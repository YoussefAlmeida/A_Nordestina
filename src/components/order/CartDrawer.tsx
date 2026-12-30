import { Plus, Trash2 } from "lucide-react";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/Button";
import { confirmar } from "@/components/ui/Confirm";
import { Dialog } from "@/components/ui/Dialog";
import { Stepper } from "@/components/ui/Stepper";
import { useCartSummary, useCatalog } from "@/hooks/useCatalog";
import { money } from "@/lib/format";
import { photoUrl } from "@/lib/image";
import { useCart, type PricedLine } from "@/store/cart";
import { toast } from "@/store/toast";
import type { Catalog } from "@/types";

export function CartDrawer({ onClose }: { onClose(): void }) {
  const { menu, status } = useCatalog();
  const { lines, subtotalCents, hasUnavailable } = useCartSummary();
  const { setQuantity, remove, clear, add } = useCart();
  const navigate = useNavigate();
  const { min_order_cents, accepting_orders } = menu.settings;
  const missing = min_order_cents - subtotalCents;

  async function askRemove(line: PricedLine) {
    if (await confirmar({ title: "Remover da sacola?", text: `${line.product.name} sai do seu pedido.`, action: "Remover" })) {
      remove(line.key);
      toast.ok(`${line.product.name} removido`);
    }
  }
  async function askClear() {
    if (await confirmar({ title: "Esvaziar a sacola?", text: "Todos os itens e observações serão removidos.", action: "Esvaziar" })) clear();
  }

  if (!lines.length) {
    return (
      <Dialog title="Sua sacola" shape="lateral" onClose={onClose}>
        <div className="flex flex-1 flex-col items-center justify-center px-8 pb-16 text-center">
          <EmptyBag />
          <h3 className="mt-6 text-2xl font-bold">{status === "carregando" ? "Carregando sua sacola" : "Nada por aqui ainda"}</h3>
          <p className="mt-2 mb-7 max-w-[30ch] text-cafe">Escolha um lanche, uma bebida ou um combo e ele aparece aqui.</p>
          <Button onClick={() => navigate("/cardapio", { replace: true })}>Explorar cardápio</Button>
        </div>
      </Dialog>
    );
  }

  const suggestion = suggest(lines, menu);
  return (
    <Dialog title="Sua sacola" shape="lateral" onClose={onClose}>
      <div className="min-h-0 flex-1 overflow-y-auto px-6">
        <ul className="divide-y divide-chocolate/12">
          {lines.map((l) => (
            <li key={l.key} className="grid grid-cols-[76px_1fr] gap-4 py-5">
              <div className="h-[92px] overflow-hidden rounded-2xl" style={{ background: l.product.image_tone }}>
                {l.product.image_url && <img src={photoUrl(l.product.image_url)} alt="" className={`size-full object-cover object-[50%_72%] ${l.product.available ? "" : "opacity-45 grayscale"}`} />}
              </div>
              <div className="min-w-0">
                <div className="flex justify-between gap-3">
                  <h3 className="text-[17px] leading-tight font-bold">{l.product.name}</h3>
                  <p className={`font-display font-semibold tabular-nums ${l.product.available ? "" : "line-through opacity-60"}`}>{money(l.totalCents)}</p>
                </div>
                {l.addons.length > 0 && <p className="mt-1 text-sm text-cafe">Com {l.addons.map((a) => a.name.toLowerCase()).join(", ")}</p>}
                {l.notes && <p className="mt-1 text-sm break-words text-cafe">Obs.: {l.notes}</p>}
                {!l.product.available && <p className="mt-1 text-sm font-semibold text-erro">Ficou indisponível. Remova para continuar.</p>}
                <div className="mt-3 flex items-center gap-2">
                  {l.product.available && <Stepper small value={l.quantity} onChange={(q) => setQuantity(l.key, q)} label={l.product.name} />}
                  <button type="button" onClick={() => askRemove(l)} aria-label={`Remover ${l.product.name}`} className="grid size-11 place-items-center rounded-full text-cafe transition-colors hover:bg-erro/10 hover:text-erro"><Trash2 size={19} aria-hidden /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        {suggestion && (
          <section aria-label="Sugestão" className="my-3 flex items-center gap-4 rounded-3xl bg-areia p-3 pr-4">
            <div className="h-20 w-16 shrink-0 overflow-hidden rounded-2xl" style={{ background: suggestion.product.image_tone }}>
              {suggestion.product.image_url && <img src={photoUrl(suggestion.product.image_url)} alt="" className="size-full object-cover object-[50%_72%]" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-cafe">{suggestion.reason}</p>
              <p className="leading-tight font-semibold">{suggestion.product.name}</p>
              <p className="text-sm tabular-nums">{money(suggestion.product.price_cents)}</p>
            </div>
            <button type="button" aria-label={`Adicionar ${suggestion.product.name}`} onClick={() => { add({ productId: suggestion.product.id, addonIds: [], notes: "", quantity: 1 }); toast.ok(`${suggestion.product.name} na sacola`); }} className="grid size-12 shrink-0 place-items-center rounded-full bg-chocolate text-creme transition active:scale-95"><Plus size={22} aria-hidden /></button>
          </section>
        )}
        <button type="button" onClick={askClear} className="mt-1 mb-5 min-h-11 text-[15px] font-medium text-cafe underline underline-offset-4">Esvaziar sacola</button>
      </div>

      <div className="border-t border-chocolate/12 px-6 pt-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
        <div className="flex items-baseline justify-between font-display text-xl font-bold tabular-nums"><span>Subtotal</span><span>{money(subtotalCents)}</span></div>
        <p className="mt-1 mb-4 text-sm text-cafe">
          {!accepting_orders ? "Não estamos recebendo pedidos agora." : missing > 0 ? `Pedido mínimo de ${money(min_order_cents)}. Faltam ${money(missing)}.` : "A taxa de entrega aparece na próxima etapa."}
        </p>
        <Button className="w-full" disabled={hasUnavailable || missing > 0 || !accepting_orders} onClick={() => navigate("/checkout", { replace: true })}>Finalizar pedido</Button>
      </div>
    </Dialog>
  );
}

/** Completa o pedido com o que falta: primeiro bebida, depois sobremesa. Combos já vêm com bebida. */
function suggest(lines: PricedLine[], menu: Catalog) {
  const slugOf = (id: string) => menu.categories.find((c) => c.id === id)?.slug;
  const has = new Set(lines.map((l) => slugOf(l.product.category_id)));
  const pick = (slug: string) => {
    const list = menu.products.filter((p) => p.available && slugOf(p.category_id) === slug);
    return list.find((p) => p.featured) ?? list[0];
  };
  if (!has.has("bebidas") && !has.has("combos")) {
    const product = pick("bebidas");
    if (product) return { product, reason: "Vai bem para acompanhar" };
  }
  if (!has.has("sobremesas")) {
    const product = pick("sobremesas");
    if (product) return { product, reason: "Para fechar com um doce" };
  }
  return null;
}

function EmptyBag() {
  return (
    <svg viewBox="0 0 160 150" width="150" aria-hidden fill="none" stroke="var(--color-chocolate)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="80" cy="138" rx="58" ry="7" fill="var(--color-bege)" stroke="none" />
      <path d="M34 52h92l8 78a6 6 0 0 1-6 6H32a6 6 0 0 1-6-6z" fill="var(--color-areia)" />
      <path d="M56 66V42a24 24 0 0 1 48 0v24" />
      <path d="M54 112v-8h12v-9h28v9h12v8z" fill="var(--color-creme)" />
    </svg>
  );
}
