import { ImagePlus, LoaderCircle } from "lucide-react";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field } from "@/components/ui/Field";
import { useCatalog } from "@/hooks/useCatalog";
import { money, moneyInput, parseMoney } from "@/lib/format";
import { photoUrl, preparePhoto } from "@/lib/image";
import { errorText, service } from "@/services";
import type { Product } from "@/types";
import { Switch, useSave } from "./parts";

export function ProductForm({ product, defaultCategory, onClose }: { product?: Product; defaultCategory: string; onClose(): void }) {
  const { catalog } = useCatalog();
  const { busy, run } = useSave();
  const [form, setForm] = useState(() => ({
    name: product?.name ?? "", category_id: product?.category_id ?? (defaultCategory || catalog.categories[0]!.id),
    short_description: product?.short_description ?? "", description: product?.description ?? "",
    price: product ? moneyInput(product.price_cents) : "", image_url: product?.image_url ?? null, image_tone: product?.image_tone ?? "#482316",
    available: product?.available ?? true, featured: product?.featured ?? false, addon_ids: product?.addon_ids ?? [],
  }));
  const [errors, setErrors] = useState<{ name?: string; price?: string; photo?: string }>({});
  const [uploading, setUploading] = useState(false);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  async function pickPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    setErrors((e) => ({ ...e, photo: undefined }));
    try {
      const { blob, tone } = await preparePhoto(file);
      set({ image_url: await (await service()).uploadPhoto(blob), image_tone: tone });
    } catch (e) {
      setErrors((x) => ({ ...x, photo: errorText(e) }));
    } finally {
      setUploading(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const price_cents = parseMoney(form.price);
    const found = {
      name: form.name.trim().length < 2 ? "Dê um nome ao produto." : undefined,
      price: !price_cents ? "Informe um preço, ex.: 34,90." : undefined,
    };
    setErrors(found);
    if (found.name || found.price) return;
    const { price: _, ...fields } = form;
    const ok = await run((s) => s.saveProduct({
      ...fields, id: product?.id, price_cents: price_cents!, name: form.name.trim(), short_description: form.short_description.trim(), description: form.description.trim(),
      sort: product?.sort ?? Math.max(-1, ...catalog.products.map((p) => p.sort)) + 1,
    }), product ? "Produto salvo" : "Produto cadastrado");
    if (ok) onClose();
  }

  return (
    <Dialog title={product ? "Editar produto" : "Novo produto"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="grid min-h-0 flex-1 gap-6 overflow-y-auto px-6 pt-2 pb-6 md:grid-cols-[260px_1fr] md:gap-8">
          <div>
            <label className="relative grid aspect-[4/5] w-full max-w-[260px] place-items-center overflow-hidden rounded-[24px] text-creme has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-caramelo" style={{ background: form.image_tone }}>
              {form.image_url && <img src={photoUrl(form.image_url)} alt="Foto atual do produto" className="absolute inset-0 size-full object-cover" />}
              <span className={`relative flex items-center gap-2 rounded-full bg-profundo px-4 py-2.5 text-[15px] font-semibold ${form.image_url ? "self-end mb-4" : ""}`}>
                {uploading ? <LoaderCircle size={19} className="animate-spin" aria-hidden /> : <ImagePlus size={19} aria-hidden />}
                {uploading ? "Preparando foto" : form.image_url ? "Trocar foto" : "Adicionar foto"}
              </span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pickPhoto} disabled={uploading} className="sr-only" />
            </label>
            <p role={errors.photo ? "alert" : undefined} className={`mt-2 max-w-[260px] text-sm ${errors.photo ? "font-medium text-erro" : "text-cafe"}`}>{errors.photo ?? "Foto em pé, com fundo liso e folga no topo. O card copia a cor do fundo."}</p>
          </div>

          <div className="space-y-4">
            <Field label="Nome" error={errors.name}>{(p) => <input {...p} className="campo" maxLength={80} value={form.name} onChange={(e) => set({ name: e.target.value })} />}</Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Preço" error={errors.price}>{(p) => <input {...p} className="campo" inputMode="decimal" placeholder="34,90" value={form.price} onChange={(e) => set({ price: e.target.value })} />}</Field>
              <Field label="Categoria">{(p) => <select {...p} className="campo" value={form.category_id} onChange={(e) => set({ category_id: e.target.value })}>{catalog.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}</Field>
            </div>
            <Field label="Descrição curta" hint={`Aparece no card. ${form.short_description.length} de 120 letras.`}>{(p) => <input {...p} className="campo" maxLength={120} value={form.short_description} onChange={(e) => set({ short_description: e.target.value })} />}</Field>
            <Field label="Descrição completa" optional>{(p) => <textarea {...p} className="campo" rows={3} maxLength={800} value={form.description} onChange={(e) => set({ description: e.target.value })} />}</Field>
            <div className="divide-y divide-chocolate/12 rounded-2xl border border-chocolate/20 px-4 py-1">
              <Switch label="Disponível" hint="Desligado, aparece como indisponível e não pode ser pedido." checked={form.available} onChange={(available) => set({ available })} />
              <Switch label="Destaque da casa" hint="Os cinco primeiros destaques aparecem no início." checked={form.featured} onChange={(featured) => set({ featured })} />
            </div>
            {catalog.addons.length > 0 && (
              <fieldset>
                <legend className="mb-2 text-[15px] font-semibold">Adicionais oferecidos</legend>
                <div className="flex flex-wrap gap-2">
                  {catalog.addons.map((a) => (
                    <label key={a.id} className="flex min-h-11 items-center rounded-full border border-chocolate/25 px-4 text-[15px] transition-colors has-checked:border-chocolate has-checked:bg-chocolate has-checked:text-creme has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-caramelo">
                      <input type="checkbox" className="sr-only" checked={form.addon_ids.includes(a.id)} onChange={(e) => set({ addon_ids: e.target.checked ? [...form.addon_ids, a.id] : form.addon_ids.filter((x) => x !== a.id) })} />
                      {a.name}, {money(a.price_cents)}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          </div>
        </div>
        <div className="flex justify-end gap-3 border-t border-chocolate/12 px-6 pt-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
          <Button tone="contorno" onClick={onClose}>Cancelar</Button>
          <Button type="submit" busy={busy} disabled={uploading}>Salvar</Button>
        </div>
      </form>
    </Dialog>
  );
}
