import { Check } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field } from "@/components/ui/Field";
import { Stepper } from "@/components/ui/Stepper";
import { useCatalog } from "@/hooks/useCatalog";
import { money } from "@/lib/format";
import { photoUrl } from "@/lib/image";
import { useCart } from "@/store/cart";
import { toast } from "@/store/toast";
import type { Product } from "@/types";

export function ProductDialog({ product, onClose }: { product: Product; onClose(): void }) {
  const { menu } = useCatalog();
  const add = useCart((s) => s.add);
  const [chosen, setChosen] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [quantity, setQuantity] = useState(1);

  const addons = menu.addons.filter((a) => product.addon_ids.includes(a.id));
  const unit = product.price_cents + addons.filter((a) => chosen.includes(a.id)).reduce((s, a) => s + a.price_cents, 0);
  const paused = !menu.settings.accepting_orders;
  const toggle = (id: string) => setChosen((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  function submit() {
    add({ productId: product.id, addonIds: chosen, notes, quantity });
    toast.ok(`${quantity > 1 ? `${quantity}x ` : ""}${product.name} na sacola`);
    onClose();
  }

  return (
    <Dialog title={product.name} hideTitle onClose={onClose}>
      <div className="min-h-0 flex-1 overflow-y-auto md:grid md:grid-cols-[1fr_1.05fr] md:overflow-hidden">
        <div className="relative aspect-[5/4] shrink-0 overflow-hidden md:aspect-auto md:min-h-[620px]" style={{ background: product.image_tone }}>
          {product.image_url && <img src={photoUrl(product.image_url)} alt={`Foto de ${product.name}`} className={`size-full object-cover object-[50%_72%] ${product.available ? "" : "opacity-45 grayscale"}`} />}
        </div>
        <div className="px-6 pt-6 pb-4 md:max-h-[calc(88dvh-96px)] md:overflow-y-auto md:px-9 md:pt-10">
          <h2 className="pr-10 text-[30px] leading-[1.08] font-bold tracking-[-0.015em] max-md:pr-0">{product.name}</h2>
          <p className="mt-3 text-[17px] text-cafe">{product.description || product.short_description}</p>
          <p className="mt-3 font-display text-2xl font-bold tabular-nums">{money(product.price_cents)}</p>

          {addons.length > 0 && (
            <fieldset className="mt-7" disabled={!product.available}>
              <legend className="font-display text-xl font-bold">Adicionais</legend>
              <ul className="mt-2 divide-y divide-chocolate/12">
                {addons.map((a) => (
                  <li key={a.id}>
                    <label className="group flex min-h-14 items-center gap-3.5 py-2">
                      <input type="checkbox" checked={chosen.includes(a.id)} onChange={() => toggle(a.id)} className="peer sr-only" />
                      <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-[10px] border-2 border-chocolate/35 text-transparent transition-colors group-hover:border-chocolate peer-checked:border-chocolate peer-checked:bg-chocolate peer-checked:text-creme peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-caramelo"><Check size={17} strokeWidth={3} /></span>
                      <span className="flex-1 font-medium">{a.name}</span>
                      <span className="text-cafe tabular-nums">+ {money(a.price_cents)}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </fieldset>
          )}

          <Field label="Observações" optional className="mt-6">
            {(p) => <textarea {...p} rows={2} maxLength={200} value={notes} onChange={(e) => setNotes(e.target.value)} disabled={!product.available} placeholder="Ex.: sem cebola, ponto da carne" className="campo" />}
          </Field>
        </div>
      </div>

      <div className="flex items-center gap-3 border-t border-chocolate/12 bg-creme px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] md:px-6">
        {product.available && !paused ? (
          <>
            <Stepper value={quantity} onChange={setQuantity} label={product.name} />
            <Button onClick={submit} className="flex-1 !px-4 max-sm:flex-col max-sm:!gap-0 max-sm:leading-tight">
              <span>Adicionar ao pedido</span>
              <span className="tabular-nums opacity-85 max-sm:text-[15px]">{money(unit * quantity)}</span>
            </Button>
          </>
        ) : (
          <p className="flex min-h-[52px] flex-1 items-center justify-center text-center font-semibold text-cafe">{paused ? "Não estamos recebendo pedidos agora." : "Este produto está indisponível no momento."}</p>
        )}
      </div>
    </Dialog>
  );
}
