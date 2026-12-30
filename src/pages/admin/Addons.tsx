import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { confirmar } from "@/components/ui/Confirm";
import { Dialog } from "@/components/ui/Dialog";
import { Field } from "@/components/ui/Field";
import { useCatalog } from "@/hooks/useCatalog";
import { money, moneyInput, parseMoney, plural } from "@/lib/format";
import type { Addon } from "@/types";
import { iconButton, PageTitle, Switch, useSave } from "./parts";

export default function Addons() {
  const { catalog } = useCatalog();
  const { run } = useSave();
  const [editing, setEditing] = useState<Addon | "novo" | null>(null);
  const uses = (id: string) => catalog.products.filter((p) => p.addon_ids.includes(id)).length;

  async function askDelete(a: Addon) {
    if (await confirmar({ title: `Excluir ${a.name}?`, text: "Sai de todos os produtos que oferecem este adicional.", action: "Excluir" })) await run((s) => s.deleteAddon(a.id), `${a.name} excluído`);
  }

  return (
    <>
      <PageTitle title="Adicionais"><Button onClick={() => setEditing("novo")}><Plus size={20} aria-hidden />Novo adicional</Button></PageTitle>
      <p className="mb-5 max-w-[60ch] text-cafe">Crie aqui e escolha em cada produto quais adicionais ele oferece.</p>
      {catalog.addons.length ? (
        <ul className="max-w-3xl divide-y divide-chocolate/12 rounded-[24px] bg-creme">
          {catalog.addons.map((a) => (
            <li key={a.id} className="flex items-center gap-2 px-4 py-3 sm:px-5">
              <div className="min-w-0 flex-1"><h2 className="text-[17px] leading-tight font-bold">{a.name}</h2><p className="text-sm text-cafe">{a.active ? `Em ${plural(uses(a.id), "produto", "produtos")}` : "Desligado"}</p></div>
              <span className="font-display font-semibold tabular-nums">{money(a.price_cents)}</span>
              <button type="button" className={iconButton} onClick={() => setEditing(a)} aria-label={`Editar ${a.name}`}><Pencil size={19} aria-hidden /></button>
              <button type="button" className={`${iconButton} hover:!bg-erro/10 hover:!text-erro`} onClick={() => askDelete(a)} aria-label={`Excluir ${a.name}`}><Trash2 size={19} aria-hidden /></button>
            </li>
          ))}
        </ul>
      ) : <p className="rounded-[24px] bg-creme px-6 py-12 text-center text-cafe">Nenhum adicional ainda. Eles aumentam o valor de cada pedido.</p>}
      {editing && <AddonForm addon={editing === "novo" ? undefined : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function AddonForm({ addon, onClose }: { addon?: Addon; onClose(): void }) {
  const { catalog } = useCatalog();
  const { busy, run } = useSave();
  const [name, setName] = useState(addon?.name ?? "");
  const [price, setPrice] = useState(addon ? moneyInput(addon.price_cents) : "");
  const [active, setActive] = useState(addon?.active ?? true);
  const [errors, setErrors] = useState<{ name?: string; price?: string }>({});

  async function submit(event: FormEvent) {
    event.preventDefault();
    const price_cents = parseMoney(price);
    const found = { name: name.trim().length < 2 ? "Dê um nome ao adicional." : undefined, price: price_cents === null ? "Informe um preço, ex.: 5,50." : undefined };
    setErrors(found);
    if (found.name || found.price) return;
    const ok = await run((s) => s.saveAddon({ id: addon?.id, name: name.trim(), price_cents: price_cents!, active, sort: addon?.sort ?? catalog.addons.length }), addon ? "Adicional salvo" : "Adicional criado");
    if (ok) onClose();
  }

  return (
    <Dialog title={addon ? "Editar adicional" : "Novo adicional"} shape="aviso" onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-5 px-6 pb-6">
        <Field label="Nome" error={errors.name}>{(p) => <input {...p} className="campo" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
        <Field label="Preço" error={errors.price}>{(p) => <input {...p} className="campo" inputMode="decimal" placeholder="5,50" value={price} onChange={(e) => setPrice(e.target.value)} />}</Field>
        <Switch label="Oferecer no cardápio" checked={active} onChange={setActive} />
        <Button type="submit" busy={busy} className="w-full">Salvar</Button>
      </form>
    </Dialog>
  );
}
