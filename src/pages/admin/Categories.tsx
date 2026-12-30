import { ChevronDown, ChevronUp, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { categoryIcons, CategoryIcon } from "@/components/CategoryIcon";
import { Button } from "@/components/ui/Button";
import { confirmar } from "@/components/ui/Confirm";
import { Dialog } from "@/components/ui/Dialog";
import { Field } from "@/components/ui/Field";
import { useCatalog } from "@/hooks/useCatalog";
import { plural, slugify } from "@/lib/format";
import type { Category } from "@/types";
import { iconButton, PageTitle, Switch, useSave } from "./parts";

export default function Categories() {
  const { catalog } = useCatalog();
  const { run, busy } = useSave();
  const [editing, setEditing] = useState<Category | "nova" | null>(null);
  const list = catalog.categories;
  const productsIn = (id: string) => catalog.products.filter((p) => p.category_id === id).length;

  async function swap(index: number, step: -1 | 1) {
    const a = list[index]!, b = list[index + step]!;
    await run(async (s) => { await s.saveCategory({ ...a, sort: index + step }); await s.saveCategory({ ...b, sort: index }); }, "Ordem atualizada");
  }
  async function askDelete(c: Category) {
    if (await confirmar({ title: `Excluir ${c.name}?`, text: "A categoria sai do cardápio. Só é possível excluir categorias sem produtos.", action: "Excluir" })) await run((s) => s.deleteCategory(c.id), `${c.name} excluída`);
  }

  return (
    <>
      <PageTitle title="Categorias"><Button onClick={() => setEditing("nova")}><Plus size={20} aria-hidden />Nova categoria</Button></PageTitle>
      <ul className="max-w-3xl divide-y divide-chocolate/12 rounded-[24px] bg-creme">
        {list.map((c, i) => (
          <li key={c.id} className="flex items-center gap-2 px-3 py-3 sm:gap-4 sm:px-5">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-bege text-chocolate"><CategoryIcon name={c.icon} /></span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[17px] leading-tight font-bold">{c.name}</h2>
              <p className="text-sm text-cafe">{plural(productsIn(c.id), "produto", "produtos")}{!c.active && ", oculta"}</p>
            </div>
            <div className="flex">
              <button type="button" className={iconButton} disabled={i === 0 || busy} onClick={() => swap(i, -1)} aria-label={`Subir ${c.name}`}><ChevronUp size={20} aria-hidden /></button>
              <button type="button" className={iconButton} disabled={i === list.length - 1 || busy} onClick={() => swap(i, 1)} aria-label={`Descer ${c.name}`}><ChevronDown size={20} aria-hidden /></button>
              <button type="button" className={iconButton} onClick={() => setEditing(c)} aria-label={`Editar ${c.name}`}><Pencil size={19} aria-hidden /></button>
              <button type="button" className={`${iconButton} hover:!bg-erro/10 hover:!text-erro`} onClick={() => askDelete(c)} aria-label={`Excluir ${c.name}`}><Trash2 size={19} aria-hidden /></button>
            </div>
          </li>
        ))}
      </ul>
      {editing && <CategoryForm category={editing === "nova" ? undefined : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function CategoryForm({ category, onClose }: { category?: Category; onClose(): void }) {
  const { catalog } = useCatalog();
  const { busy, run } = useSave();
  const [name, setName] = useState(category?.name ?? "");
  const [icon, setIcon] = useState(category?.icon ?? "prato");
  const [active, setActive] = useState(category?.active ?? true);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    const slug = slugify(name);
    if (name.trim().length < 2 || !slug) return setError("Dê um nome à categoria.");
    const ok = await run((s) => s.saveCategory({
      id: category?.id, name: name.trim(), icon, active,
      slug: category?.slug ?? slug, // o endereço não muda ao renomear: links já divulgados continuam valendo
      sort: category?.sort ?? catalog.categories.length,
    }), category ? "Categoria salva" : "Categoria criada");
    if (ok) onClose();
  }

  return (
    <Dialog title={category ? "Editar categoria" : "Nova categoria"} shape="aviso" onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-5 overflow-y-auto px-6 pb-6">
        <Field label="Nome" error={error}>{(p) => <input {...p} className="campo" maxLength={40} value={name} onChange={(e) => { setName(e.target.value); setError(""); }} />}</Field>
        <fieldset>
          <legend className="mb-2 text-[15px] font-semibold">Ícone</legend>
          <div className="grid grid-cols-6 gap-2">
            {Object.entries(categoryIcons).map(([key, { label }]) => (
              <label key={key} title={label} className="grid aspect-square place-items-center rounded-2xl border border-chocolate/20 transition-colors has-checked:border-chocolate has-checked:bg-chocolate has-checked:text-creme has-focus-visible:outline-3 has-focus-visible:outline-caramelo">
                <input type="radio" name="icone" className="sr-only" checked={icon === key} onChange={() => setIcon(key)} aria-label={label} /><CategoryIcon name={key} />
              </label>
            ))}
          </div>
        </fieldset>
        <Switch label="Mostrar no cardápio" checked={active} onChange={setActive} />
        <Button type="submit" busy={busy} className="w-full">Salvar</Button>
      </form>
    </Dialog>
  );
}
