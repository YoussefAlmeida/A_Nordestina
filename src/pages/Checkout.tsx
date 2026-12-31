import { Banknote, Bike, CreditCard, QrCode, Store } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { Totals } from "@/components/order/OrderSummary";
import { Button, buttonClass } from "@/components/ui/Button";
import { Choice } from "@/components/ui/Choice";
import { Field } from "@/components/ui/Field";
import { LoadError } from "@/components/ui/States";
import { brand } from "@/config/brand";
import { useCartSummary, useCatalog } from "@/hooks/useCatalog";
import { dateMask, parseBirth } from "@/lib/birthday";
import { digits, isPhone, money, parseMoney, phoneMask } from "@/lib/format";
import { errorText, service } from "@/services";
import { useCart } from "@/store/cart";
import { useCheckoutForm } from "@/store/customer";
import type { Address } from "@/types";

type Errors = Partial<Record<"name" | "phone" | "birth" | "street" | "number" | "district" | "payment" | "change", string>>;

export default function Checkout() {
  const { menu, status, error, reload } = useCatalog();
  const cart = useCartSummary();
  const { token, finish } = useCart();
  const { form, update } = useCheckoutForm();
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState("");
  const done = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const navigate = useNavigate();

  if (status === "erro") return <div className="container-loja"><LoadError text={error} onRetry={reload} /></div>;
  if (status === "carregando") return <div className="container-loja py-12" role="status" aria-label="Carregando"><div className="carregando h-[420px]" /></div>;
  if (!cart.lines.length) return done.current ? null : <Navigate to="/cardapio" replace />;

  const { settings } = menu;
  const fulfillment = form.fulfillment === "entrega" && !settings.delivery_enabled ? "retirada" : form.fulfillment === "retirada" && !settings.pickup_enabled ? "entrega" : form.fulfillment;
  const delivering = fulfillment === "entrega";
  const fee = delivering ? settings.delivery_fee_cents : 0;
  const total = cart.subtotalCents + fee;
  const blocked = !settings.accepting_orders ? "Não estamos recebendo pedidos agora."
    : cart.hasUnavailable ? "Um item da sacola ficou indisponível. Abra a sacola e remova para continuar."
    : cart.subtotalCents < settings.min_order_cents ? `O pedido mínimo é de ${money(settings.min_order_cents)}.` : "";

  const birthSaved = isPhone(form.phone) && digits(form.phone) === form.birthSavedFor;

  const setAddress = (patch: Partial<Address>) => update({ address: { ...form.address, ...patch } });
  const clearError = (key: keyof Errors) => setErrors((e) => ({ ...e, [key]: undefined }));

  function validate(): Errors {
    const e: Errors = {};
    if (form.name.trim().length < 2) e.name = "Escreva seu nome.";
    if (!isPhone(form.phone)) e.phone = "Informe o telefone com DDD, ex.: (75) 90000-0000.";
    if (!birthSaved && form.birth && !parseBirth(form.birth)) e.birth = "Confira a data, ex.: 25/12/1998.";
    if (delivering) {
      if (!form.address.street.trim()) e.street = "Informe a rua ou avenida.";
      if (!form.address.number.trim()) e.number = "Informe o número ou S/N.";
      if (!form.address.district.trim()) e.district = "Informe o bairro.";
    }
    if (!form.payment) e.payment = "Escolha como vai pagar.";
    if (form.payment === "dinheiro" && form.change.trim()) {
      const change = parseMoney(form.change);
      if (change === null) e.change = "Escreva um valor, ex.: 100,00.";
      else if (change < total) e.change = `O valor precisa cobrir o total de ${money(total)}.`;
    }
    return e;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending || blocked) return;
    const found = validate();
    setErrors(found);
    setFailure("");
    if (Object.keys(found).length) {
      setTimeout(() => {
        const first = formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]");
        first?.focus();
        first?.closest("fieldset, div")?.scrollIntoView({ block: "center", behavior: "smooth" });
      });
      return;
    }
    setSending(true);
    try {
      const order = await (await service()).createOrder({
        client_token: token,
        name: form.name.trim(),
        phone: digits(form.phone),
        fulfillment,
        address: delivering ? form.address : null,
        payment_method: form.payment || "pix",
        change_for_cents: form.payment === "dinheiro" && form.change.trim() ? parseMoney(form.change) : null,
        notes: form.notes.trim(),
        items: cart.lines.map((l) => ({ product_id: l.productId, quantity: l.quantity, notes: l.notes, addon_ids: l.addonIds })),
      });
      const birthDate = birthSaved ? null : parseBirth(form.birth);
      if (birthDate) {
        // Não espera a resposta, para o WhatsApp abrir na hora. Se falhar, o pedido segue e a pergunta volta na próxima compra.
        void service().then((s) => s.saveBirthday(token, birthDate))
          .then(() => update({ birth: "", birthSavedFor: digits(form.phone) })).catch(() => {});
      }
      done.current = true;
      finish(order);
      update({ notes: "", change: "" });
      navigate("/pedido", { replace: true, state: { enviar: true } });
    } catch (e) {
      setFailure(errorText(e));
      setSending(false);
      void reload(); // preço ou disponibilidade pode ter mudado
    }
  }

  return (
    <div className="container-loja pt-8 md:pt-12">
      <h1 className="text-[clamp(36px,5vw,56px)] leading-none font-extrabold tracking-[-0.03em]">Finalizar pedido</h1>
      <form ref={formRef} onSubmit={submit} noValidate className="mt-7 grid gap-6 lg:grid-cols-[1fr_400px] lg:items-start lg:gap-10">
        <div className="space-y-9">
          <section aria-labelledby="s-voce" className="grid gap-4 sm:grid-cols-2">
            <h2 id="s-voce" className="text-2xl font-bold sm:col-span-2">Seus dados</h2>
            <Field label="Nome" error={errors.name}>
              {(p) => <input {...p} className="campo" autoComplete="name" maxLength={80} value={form.name} onChange={(e) => { update({ name: e.target.value }); clearError("name"); }} />}
            </Field>
            <Field label="Telefone" error={errors.phone}>
              {(p) => <input {...p} className="campo" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="(75) 90000-0000" value={form.phone} onChange={(e) => { update({ phone: phoneMask(e.target.value) }); clearError("phone"); }} />}
            </Field>
            {birthSaved ? <p className="rounded-2xl bg-bege px-5 py-3.5 sm:col-span-2">Seu aniversário já está salvo.</p> : (
              <Field label="Data de nascimento" optional error={errors.birth} hint="Informe se quiser receber nossa mensagem de aniversário no WhatsApp. Só pedimos uma vez." className="sm:col-span-2">
                {(p) => <input {...p} className="campo sm:max-w-[calc(50%-8px)]" inputMode="numeric" autoComplete="off" placeholder="dd/mm/aaaa" value={form.birth} onChange={(e) => { update({ birth: dateMask(e.target.value) }); clearError("birth"); }} />}
              </Field>
            )}
            <p className="text-sm text-cafe sm:col-span-2">Usamos seu nome, telefone e endereço para atender seus pedidos. A data, só para o seu aniversário.</p>
          </section>

          <section aria-labelledby="s-receber" className="space-y-4">
            <h2 id="s-receber" className="text-2xl font-bold">Como quer receber</h2>
            <Choice name="recebimento" legend="Entrega ou retirada" value={fulfillment} onChange={(v) => update({ fulfillment: v })} options={[
              { value: "entrega", label: "Entrega", icon: <Bike size={22} aria-hidden />, disabled: !settings.delivery_enabled, detail: settings.delivery_enabled ? (settings.delivery_fee_cents ? money(settings.delivery_fee_cents) : "Grátis") : "Indisponível" },
              { value: "retirada", label: "Retirada", icon: <Store size={22} aria-hidden />, disabled: !settings.pickup_enabled, detail: settings.pickup_enabled ? "Sem taxa" : "Indisponível" },
            ]} />
            {delivering ? (
              <div className="grid grid-cols-6 gap-4">
                <Field label="Rua ou avenida" error={errors.street} className="col-span-6 sm:col-span-4">
                  {(p) => <input {...p} className="campo" autoComplete="address-line1" maxLength={120} value={form.address.street} onChange={(e) => { setAddress({ street: e.target.value }); clearError("street"); }} />}
                </Field>
                <Field label="Número" error={errors.number} className="col-span-2">
                  {(p) => <input {...p} className="campo" maxLength={20} value={form.address.number} onChange={(e) => { setAddress({ number: e.target.value }); clearError("number"); }} />}
                </Field>
                <Field label="Bairro" error={errors.district} className="col-span-4 sm:col-span-3">
                  {(p) => <input {...p} className="campo" autoComplete="address-level3" maxLength={80} value={form.address.district} onChange={(e) => { setAddress({ district: e.target.value }); clearError("district"); }} />}
                </Field>
                <Field label="Complemento ou referência" optional className="col-span-6 sm:col-span-3">
                  {(p) => <input {...p} className="campo" autoComplete="address-line2" maxLength={120} value={form.address.complement} onChange={(e) => setAddress({ complement: e.target.value })} />}
                </Field>
              </div>
            ) : <p className="rounded-2xl bg-bege px-5 py-4">Retire em <strong>{brand.address}</strong>.</p>}
          </section>

          <section aria-labelledby="s-pagar" className="space-y-4">
            <h2 id="s-pagar" className="text-2xl font-bold">Pagamento</h2>
            <Choice name="pagamento" legend={delivering ? "Você paga na entrega" : "Você paga na retirada"} value={form.payment} error={errors.payment} onChange={(v) => { update({ payment: v }); clearError("payment"); }} options={[
              { value: "pix", label: "Pix", icon: <QrCode size={22} aria-hidden /> },
              { value: "dinheiro", label: "Dinheiro", icon: <Banknote size={22} aria-hidden /> },
              { value: "credito", label: "Crédito", icon: <CreditCard size={22} aria-hidden /> },
              { value: "debito", label: "Débito", icon: <CreditCard size={22} aria-hidden /> },
            ]} />
            {form.payment === "dinheiro" && (
              <Field label="Troco para quanto?" optional error={errors.change} hint="Deixe em branco se não precisar de troco.">
                {(p) => <input {...p} className="campo sm:max-w-[240px]" inputMode="decimal" placeholder="100,00" value={form.change} onChange={(e) => { update({ change: e.target.value }); clearError("change"); }} />}
              </Field>
            )}
            <Field label="Observações do pedido" optional>
              {(p) => <textarea {...p} className="campo" rows={2} maxLength={400} value={form.notes} onChange={(e) => update({ notes: e.target.value })} placeholder="Ex.: interfone quebrado, ligar ao chegar" />}
            </Field>
          </section>
        </div>

        <aside aria-labelledby="s-resumo" className="rounded-[28px] bg-creme p-6 lg:sticky lg:top-[96px]">
          <div className="flex items-baseline justify-between">
            <h2 id="s-resumo" className="text-2xl font-bold">Resumo</h2>
            <Link to="?sacola=1" state={{ overlay: true }} className="min-h-8 font-medium underline underline-offset-4">Editar sacola</Link>
          </div>
          <ul className="my-4 space-y-3 border-y border-chocolate/12 py-4">
            {cart.lines.map((l) => (
              <li key={l.key} className={`flex justify-between gap-4 ${l.product.available ? "" : "line-through opacity-60"}`}>
                <div className="min-w-0">
                  <p className="font-semibold">{l.quantity}x {l.product.name}</p>
                  {l.addons.length > 0 && <p className="text-sm text-cafe">Com {l.addons.map((a) => a.name.toLowerCase()).join(", ")}</p>}
                  {l.notes && <p className="text-sm break-words text-cafe">Obs.: {l.notes}</p>}
                </div>
                <p className="shrink-0 tabular-nums">{money(l.totalCents)}</p>
              </li>
            ))}
          </ul>
          <Totals subtotal={cart.subtotalCents} fee={delivering ? fee : null} total={total} />
          {(failure || blocked) && <p role="alert" className="mt-4 rounded-2xl bg-erro/10 px-4 py-3 font-medium text-erro">{failure || blocked}</p>}
          <Button type="submit" busy={sending} disabled={!!blocked} className="mt-5 w-full">{sending ? "Enviando pedido" : "Enviar pedido pelo WhatsApp"}</Button>
          <Link to="/cardapio" className={buttonClass("contorno", "mt-2.5 w-full")}>Continuar escolhendo</Link>
        </aside>
      </form>
    </div>
  );
}
