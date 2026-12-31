import { MessageCircle, Pencil, Search } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button, buttonClass } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field } from "@/components/ui/Field";
import { isDemo } from "@/config/env";
import { birthInput, birthMd, dateMask, nextDays, parseBirth } from "@/lib/birthday";
import { phoneMask } from "@/lib/format";
import { birthdayMessage, whatsappLink } from "@/lib/whatsapp";
import { errorText, service } from "@/services";
import { toast } from "@/store/toast";
import type { Customer } from "@/types";
import { iconButton, PageTitle } from "./parts";

const dayLabel = (date: Date) => date.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit" });

export default function Customers() {
  const [birthdays, setBirthdays] = useState<Customer[]>();
  const [customers, setCustomers] = useState<Customer[]>();
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<Customer | null>(null);
  const [days, setDays] = useState(() => nextDays(8));

  const load = useCallback(async () => {
    try {
      const s = await service();
      const next = nextDays(8);
      const [b, c] = await Promise.all([s.listBirthdays(next.flatMap((d) => d.mds)), s.listCustomers(query)]);
      setDays(next);
      setBirthdays(b);
      setCustomers(c);
      setError("");
    } catch (e) {
      setError(errorText(e));
    }
  }, [query]);

  useEffect(() => {
    const timer = setTimeout(load, query ? 300 : 0);
    // Painel aberto de um dia para o outro: confere de novo ao voltar para a aba.
    const onFocus = () => { if (!document.hidden) void load(); };
    document.addEventListener("visibilitychange", onFocus);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", onFocus); };
  }, [load, query]);

  const on = (mds: number[]) => (birthdays ?? []).filter((c) => c.birth_date && mds.includes(birthMd(c.birth_date)));
  const today = on(days[0]!.mds);
  const upcoming = days.slice(1).map((d) => ({ ...d, people: on(d.mds) })).filter((d) => d.people.length);
  const year = days[0]!.date.getFullYear();

  async function greeted(c: Customer) {
    try {
      await (await service()).markGreeted(c.id, year);
      setBirthdays((list) => list?.map((x) => (x.id === c.id ? { ...x, birthday_greeted_year: year } : x)));
    } catch (e) {
      toast.erro(errorText(e));
    }
  }

  return (
    <>
      <PageTitle title="Clientes" />
      {error && <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-erro/10 px-5 py-4 text-erro"><span className="font-medium">{error}</span><Button tone="contorno" onClick={load}>Tentar de novo</Button></div>}
      {!birthdays && !error && <div role="status" aria-label="Carregando clientes" className="carregando h-64" />}

      {birthdays && (
        <div className="grid items-start gap-4 xl:grid-cols-[1.4fr_1fr]">
          <section aria-labelledby="s-hoje" className="rounded-[24px] bg-bege p-5 sm:p-6">
            <h2 id="s-hoje" className="text-2xl font-bold">Aniversariantes de hoje</h2>
            {today.length ? (
              <ul className="mt-4 space-y-2.5">
                {today.map((c) => {
                  const sent = c.birthday_greeted_year === year;
                  const label = <><MessageCircle size={19} aria-hidden />{sent ? "Abrir de novo" : "Dar parabéns"}</>;
                  const style = `w-full sm:w-auto ${sent ? "" : "!text-creme"}`;
                  return (
                    <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-creme p-4">
                      <div className="min-w-0"><h3 className="text-lg leading-tight font-bold break-words">{c.name}</h3>
                        <p className="text-cafe">{phoneMask(c.phone)}{sent && ", conversa já aberta"}</p></div>
                      {isDemo
                        ? <Button tone={sent ? "contorno" : undefined} className={style} onClick={() => { toast.ok("No sistema real, abre o WhatsApp do cliente"); void greeted(c); }}>{label}</Button>
                        : <a href={whatsappLink(`55${c.phone}`, birthdayMessage(c.name))!} target="_blank" rel="noreferrer" onClick={() => void greeted(c)} className={buttonClass(sent ? "contorno" : undefined, style)}>{label}</a>}
                    </li>
                  );
                })}
              </ul>
            ) : <p className="mt-2 text-cafe">Ninguém faz aniversário hoje.</p>}
          </section>

          <section aria-labelledby="s-semana" className="rounded-[24px] bg-creme p-5 sm:p-6">
            <h2 id="s-semana" className="text-xl font-bold">Próximos 7 dias</h2>
            {upcoming.length ? (
              <dl className="mt-3 divide-y divide-chocolate/12">
                {upcoming.map((d) => <div key={d.mds[0]} className="py-2.5"><dt className="text-sm text-cafe first-letter:uppercase">{dayLabel(d.date)}</dt>{d.people.map((c) => <dd key={c.id} className="font-semibold break-words">{c.name}</dd>)}</div>)}
              </dl>
            ) : <p className="mt-2 text-cafe">Nenhum aniversário nesta semana.</p>}
          </section>
        </div>
      )}

      {customers && (
        <section aria-labelledby="s-todos" className="mt-9">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="s-todos" className="text-2xl font-bold">Cadastro</h2>
            <div className="relative w-full sm:w-80"><Search size={19} aria-hidden className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-cafe" />
              <input type="search" aria-label="Buscar cliente" placeholder="Nome ou telefone" className="campo !pl-11" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
          </div>
          {customers.length ? (
            <ul className="divide-y divide-chocolate/12 rounded-[24px] bg-creme">
              {customers.map((c) => (
                <li key={c.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <div className="min-w-0 flex-1"><h3 className="text-[17px] leading-tight font-bold break-words">{c.name}</h3><p className="text-sm text-cafe">{phoneMask(c.phone)}</p></div>
                  <span className="text-right text-sm text-cafe tabular-nums">{c.birth_date ? birthInput(c.birth_date) : "Sem data"}</span>
                  <button type="button" className={iconButton} onClick={() => setEditing(c)} aria-label={`Editar ${c.name}`}><Pencil size={19} aria-hidden /></button>
                </li>
              ))}
            </ul>
          ) : <p className="rounded-[24px] bg-creme px-6 py-12 text-center text-cafe">{query ? "Nenhum cliente encontrado." : "Os clientes entram aqui sozinhos no primeiro pedido."}</p>}
          {customers.length === 50 && <p className="mt-3 text-sm text-cafe">Mostrando 50 clientes. Use a busca para achar os outros.</p>}
        </section>
      )}
      {editing && <CustomerForm customer={editing} onClose={() => setEditing(null)} onSaved={load} />}
    </>
  );
}

function CustomerForm({ customer, onClose, onSaved }: { customer: Customer; onClose(): void; onSaved(): Promise<void> }) {
  const [name, setName] = useState(customer.name);
  const [birth, setBirth] = useState(customer.birth_date ? birthInput(customer.birth_date) : "");
  const [errors, setErrors] = useState<{ name?: string; birth?: string }>({});
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const birth_date = birth ? parseBirth(birth) : null;
    const found = { name: name.trim().length < 2 ? "Escreva o nome." : undefined, birth: birth && !birth_date ? "Confira a data, ex.: 25/12/1998." : undefined };
    setErrors(found);
    if (found.name || found.birth) return;
    setBusy(true);
    try {
      await (await service()).saveCustomer({ id: customer.id, name: name.trim(), birth_date });
      await onSaved();
      toast.ok("Cliente salvo");
      onClose();
    } catch (e) {
      toast.erro(errorText(e));
      setBusy(false);
    }
  }

  return (
    <Dialog title="Editar cliente" shape="aviso" onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-5 px-6 pb-6">
        <p className="text-cafe">{phoneMask(customer.phone)}</p>
        <Field label="Nome" error={errors.name}>{(p) => <input {...p} className="campo" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
        <Field label="Data de nascimento" optional error={errors.birth} hint="Apague para o cliente sair da lista de aniversários.">{(p) => <input {...p} className="campo" inputMode="numeric" placeholder="dd/mm/aaaa" value={birth} onChange={(e) => setBirth(dateMask(e.target.value))} />}</Field>
        <Button type="submit" busy={busy} className="w-full">Salvar</Button>
      </form>
    </Dialog>
  );
}
