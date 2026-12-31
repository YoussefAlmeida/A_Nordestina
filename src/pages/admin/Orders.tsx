import { Cake, MessageCircle } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { Button, buttonClass } from "@/components/ui/Button";
import { confirmar } from "@/components/ui/Confirm";
import { isDemo } from "@/config/env";
import { nextDays } from "@/lib/birthday";
import { money, phoneMask, plural } from "@/lib/format";
import { advanceLabel, fulfillmentLabel, nextStatus, paymentLabel, statusLabel } from "@/lib/labels";
import { statusMessage, whatsappLink } from "@/lib/whatsapp";
import { errorText, service } from "@/services";
import { toast } from "@/store/toast";
import type { Order, OrderStatus } from "@/types";
import { PageTitle } from "./parts";

type Filter = "abertos" | "concluido" | "cancelado";
const filters: { value: Filter; label: string }[] = [{ value: "abertos", label: "Em aberto" }, { value: "concluido", label: "Concluídos" }, { value: "cancelado", label: "Cancelados" }];
const groupOf = (s: OrderStatus): Filter => (s === "concluido" || s === "cancelado" ? s : "abertos");
const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();
const clock = (iso: string) => new Date(iso).toLocaleString("pt-BR", isToday(iso) ? { hour: "2-digit", minute: "2-digit" } : { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>();
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("abertos");

  const [birthdays, setBirthdays] = useState(0);

  const load = useCallback(async () => {
    // Aviso à parte: se falhar, a fila de pedidos continua funcionando.
    service().then((s) => s.listBirthdays(nextDays(1)[0]!.mds))
      .then((list) => setBirthdays(list.filter((c) => c.birthday_greeted_year !== new Date().getFullYear()).length)).catch(() => {});
    try {
      setOrders(await (await service()).listOrders());
      setError("");
    } catch (e) {
      setError(errorText(e));
    }
  }, []);

  useEffect(() => {
    void load();
    let stop = () => {};
    let gone = false;
    service().then((s) => {
      if (gone) return;
      stop = s.watchOrders((kind) => { if (kind === "novo") toast.ok("Chegou um pedido novo"); void load(); });
    }).catch(() => {});
    // Rede instável pode perder um aviso: confere de novo a cada minuto e ao voltar para a aba.
    const timer = setInterval(load, 60_000);
    const onFocus = () => { if (!document.hidden) void load(); };
    document.addEventListener("visibilitychange", onFocus);
    return () => { gone = true; stop(); clearInterval(timer); document.removeEventListener("visibilitychange", onFocus); };
  }, [load]);

  const today = useMemo(() => {
    const valid = (orders ?? []).filter((o) => isToday(o.created_at) && o.status !== "cancelado");
    const revenue = valid.reduce((s, o) => s + o.total_cents, 0);
    return { count: valid.length, revenue, average: valid.length ? Math.round(revenue / valid.length) : 0 };
  }, [orders]);

  async function move(order: Order, status: OrderStatus) {
    if (status === "cancelado" && !(await confirmar({ title: `Cancelar o pedido #${order.number}?`, text: "O pedido sai da fila e do faturamento do dia.", action: "Cancelar pedido" }))) return;
    try {
      await (await service()).updateOrderStatus(order.id, status);
      setOrders((list) => list?.map((o) => (o.id === order.id ? { ...o, status } : o)));
      toast.ok(`Pedido #${order.number}: ${statusLabel[status].toLowerCase()}`);
    } catch (e) {
      toast.erro(errorText(e));
    }
  }

  const list = orders?.filter((o) => groupOf(o.status) === filter);

  return (
    <>
      <PageTitle title="Pedidos" />
      {birthdays > 0 && (
        <Link to="/admin/clientes" className="mb-5 flex min-h-14 items-center gap-3 rounded-2xl bg-creme px-5 py-3 font-semibold hover:bg-bege sm:max-w-2xl">
          <Cake size={22} aria-hidden className="shrink-0" /><span className="flex-1">{birthdays === 1 ? "1 cliente faz aniversário hoje" : `${birthdays} clientes fazem aniversário hoje`}</span><span className="underline underline-offset-4">Ver</span>
        </Link>
      )}
      <dl className="mb-7 grid grid-cols-3 divide-x divide-chocolate/15 rounded-[24px] bg-bege py-4 sm:max-w-2xl">
        {[["Pedidos hoje", String(today.count)], ["Vendas hoje", money(today.revenue)], ["Ticket médio", money(today.average)]].map(([label, value]) => (
          <div key={label} className="px-3 sm:px-6"><dt className="text-[13px] text-cafe sm:text-sm">{label}</dt><dd className="mt-0.5 font-display text-[19px] font-bold tabular-nums sm:text-[28px]">{value}</dd></div>
        ))}
      </dl>

      <div role="group" aria-label="Filtrar pedidos" className="sem-barra -mx-4 mb-5 flex gap-1.5 overflow-x-auto px-4">
        {filters.map((f) => (
          <button key={f.value} type="button" aria-pressed={filter === f.value} onClick={() => setFilter(f.value)} className="min-h-11 shrink-0 rounded-full px-4 font-semibold transition-colors hover:bg-bege aria-pressed:bg-chocolate aria-pressed:text-creme">
            {f.label} <span className="tabular-nums opacity-75">{orders?.filter((o) => groupOf(o.status) === f.value).length ?? ""}</span>
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-erro/10 px-5 py-4 text-erro"><span className="font-medium">{error}</span><Button tone="contorno" onClick={load}>Tentar de novo</Button></div>
      )}
      {!orders && !error && <div role="status" aria-label="Carregando pedidos" className="grid gap-4 xl:grid-cols-2"><div className="carregando h-64" /><div className="carregando h-64" /></div>}
      {list && !list.length && <p className="rounded-[24px] bg-creme px-6 py-12 text-center text-cafe">{filter === "abertos" ? "Nenhum pedido em aberto. Os novos aparecem aqui sozinhos." : "Nenhum pedido nesta lista."}</p>}

      <ul className="grid items-start gap-4 xl:grid-cols-2">
        {list?.map((o) => <li key={o.id}><OrderCard order={o} onMove={(s) => move(o, s)} /></li>)}
      </ul>
    </>
  );
}

function OrderCard({ order, onMove }: { order: Order; onMove(status: OrderStatus): void }) {
  const next = nextStatus(order.status, order.fulfillment);
  const isNew = order.status === "recebido";
  const link = whatsappLink(`55${order.customer_phone}`, statusMessage(order, order.status));
  return (
    <article className="overflow-hidden rounded-[24px] bg-creme">
      <header className={`flex items-center justify-between gap-3 px-5 py-3.5 ${isNew ? "bg-chocolate text-creme" : "bg-bege"}`}>
        <h2 className="text-xl font-bold">#{order.number} <span className="font-sans text-[15px] font-medium opacity-85">{clock(order.created_at)}</span></h2>
        <span className="font-semibold">{statusLabel[order.status]}</span>
      </header>
      <div className="space-y-4 p-5">
        <div>
          <p className="font-semibold">{order.customer_name}, {phoneMask(order.customer_phone)}</p>
          <p className="text-cafe">{fulfillmentLabel[order.fulfillment]}{order.address && `: ${order.address.street}, ${order.address.number}, ${order.address.district}${order.address.complement ? ` (${order.address.complement})` : ""}`}</p>
          <p className="text-cafe">{paymentLabel[order.payment_method]}{order.change_for_cents ? `, troco para ${money(order.change_for_cents)}` : ""}</p>
        </div>
        <ul className="space-y-2 border-y border-chocolate/12 py-3.5" aria-label={plural(order.items.length, "item", "itens")}>
          {order.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-4">
              <div className="min-w-0"><p className="font-semibold">{i.quantity}x {i.product_name}</p>
                {i.addons.length > 0 && <p className="text-sm text-cafe">+ {i.addons.map((a) => a.name).join(", ")}</p>}
                {i.notes && <p className="text-sm font-medium break-words">Obs.: {i.notes}</p>}
              </div>
              <span className="shrink-0 tabular-nums">{money(i.line_total_cents)}</span>
            </li>
          ))}
        </ul>
        {order.notes && <p className="rounded-2xl bg-areia px-4 py-3 break-words"><strong>Observação:</strong> {order.notes}</p>}
        <p className="flex items-baseline justify-between"><span className="text-cafe">{order.delivery_fee_cents ? `Inclui entrega de ${money(order.delivery_fee_cents)}` : "Total"}</span><strong className="font-display text-2xl tabular-nums">{money(order.total_cents)}</strong></p>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {next && <Button onClick={() => onMove(next)} className="sm:col-span-2">{advanceLabel[next]}</Button>}
          <label className="block"><span className="sr-only">Status do pedido #{order.number}</span>
            <select className="campo !rounded-full" value={order.status} onChange={(e) => onMove(e.target.value as OrderStatus)}>
              {(Object.keys(statusLabel) as OrderStatus[]).filter((s) => s !== "saiu_para_entrega" || order.fulfillment === "entrega").map((s) => <option key={s} value={s}>{statusLabel[s]}</option>)}
            </select>
          </label>
          {isDemo ? (
            <Button tone="contorno" className="!px-4" onClick={() => toast.ok("No sistema real, abre o WhatsApp do cliente")}><MessageCircle size={19} aria-hidden />Avisar cliente</Button>
          ) : (
            <a href={link!} target="_blank" rel="noreferrer" className={buttonClass("contorno", "!px-4")}><MessageCircle size={19} aria-hidden />Avisar cliente</a>
          )}
        </div>
      </div>
    </article>
  );
}
