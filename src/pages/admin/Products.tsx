import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { confirmar } from "@/components/ui/Confirm";
import { useCatalog } from "@/hooks/useCatalog";
import { money, normalize } from "@/lib/format";
import { photoUrl } from "@/lib/image";
import type { Product } from "@/types";
import { iconButton, PageTitle, Switch, useSave } from "./parts";
import { ProductForm } from "./ProductForm";

export default function Products() {
  const { catalog, status } = useCatalog();
  const { run } = useSave();
  const [text, setText] = useState("");
  const [category, setCategory] = useState("");
  const [editing, setEditing] = useState<Product | "novo" | null>(null);

  const list = catalog.products.filter((p) => (!category || p.category_id === category) && normalize(p.name).includes(normalize(text)));
  const categoryName = (id: string) => catalog.categories.find((c) => c.id === id)?.name ?? "";

  async function askDelete(p: Product) {
    if (await confirmar({ title: `Excluir ${p.name}?`, text: "Sai do cardápio de vez. Pedidos antigos continuam com o nome e o preço da época. Para tirar só por hoje, desligue em vez de excluir.", action: "Excluir" })) {
      await run((s) => s.deleteProduct(p.id), `${p.name} excluído`);
    }
  }

  return (
    <>
      <PageTitle title="Produtos"><Button onClick={() => setEditing("novo")} disabled={!catalog.categories.length}><Plus size={20} aria-hidden />Novo produto</Button></PageTitle>
      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_220px]">
        <div className="relative"><Search size={19} aria-hidden className="absolute top-1/2 left-4 -translate-y-1/2 text-cafe" /><input id="busca-produto" type="search" aria-label="Buscar produto" placeholder="Buscar produto" className="campo !pl-11" value={text} onChange={(e) => setText(e.target.value)} /></div>
        <select id="filtro-categoria" aria-label="Filtrar por categoria" className="campo" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Todas as categorias</option>
          {catalog.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {status === "carregando" ? <div className="carregando h-96" role="status" aria-label="Carregando" /> : !list.length ? (
        <p className="rounded-[24px] bg-creme px-6 py-12 text-center text-cafe">{catalog.products.length ? "Nenhum produto com esse filtro." : "Cadastre o primeiro produto para ele aparecer no cardápio."}</p>
      ) : (
        <ul className="divide-y divide-chocolate/12 rounded-[24px] bg-creme">
          {list.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3.5 sm:flex-nowrap sm:px-5">
              <div className="size-16 shrink-0 overflow-hidden rounded-2xl" style={{ background: p.image_tone }}>
                {p.image_url && <img src={photoUrl(p.image_url)} alt="" loading="lazy" className={`size-full object-cover object-[50%_72%] ${p.available ? "" : "opacity-45 grayscale"}`} />}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-[17px] leading-tight font-bold">{p.name}</h2>
                <p className="text-sm text-cafe">{categoryName(p.category_id)}{p.featured && ", destaque da casa"}</p>
                <p className="font-display font-semibold tabular-nums">{money(p.price_cents)}</p>
              </div>
              <div className="ml-auto flex w-full items-center justify-end gap-1 sm:w-auto">
                <span className="mr-2 text-sm text-cafe" aria-hidden>{p.available ? "Disponível" : "Indisponível"}</span>
                <Switch bare label={`${p.name} disponível`} checked={p.available} onChange={(available) => run((s) => s.saveProduct({ ...p, available }), `${p.name} ${available ? "disponível" : "indisponível"}`)} />
                <button type="button" className={`${iconButton} ml-1`} aria-label={`Editar ${p.name}`} onClick={() => setEditing(p)}><Pencil size={19} aria-hidden /></button>
                <button type="button" className={`${iconButton} hover:!bg-erro/10 hover:!text-erro`} aria-label={`Excluir ${p.name}`} onClick={() => askDelete(p)}><Trash2 size={19} aria-hidden /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {editing && <ProductForm product={editing === "novo" ? undefined : editing} defaultCategory={category} onClose={() => setEditing(null)} />}
    </>
  );
}
