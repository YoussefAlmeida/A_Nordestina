import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { useCatalog } from "@/hooks/useCatalog";
import { digits, isPhone, moneyInput, parseMoney, phoneMask } from "@/lib/format";
import type { StoreSettings } from "@/types";
import { PageTitle, Switch, useSave } from "./parts";

const toForm = (s: StoreSettings) => ({ ...s, whatsapp: phoneMask(s.whatsapp_number.replace(/^55/, "")), fee: moneyInput(s.delivery_fee_cents), min: moneyInput(s.min_order_cents) });

export default function SettingsPage() {
  const { catalog, status } = useCatalog();
  const { busy, run } = useSave();
  const [form, setForm] = useState(() => toForm(catalog.settings));
  const [errors, setErrors] = useState<{ whatsapp?: string; fee?: string; min?: string; modes?: string }>({});
  useEffect(() => setForm(toForm(catalog.settings)), [catalog.settings]);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  async function submit(event: FormEvent) {
    event.preventDefault();
    const fee = parseMoney(form.fee), min = parseMoney(form.min);
    const found = {
      whatsapp: form.whatsapp && !isPhone(form.whatsapp) ? "Informe o número com DDD, ex.: (75) 90000-0000." : undefined,
      fee: fee === null ? "Informe um valor. Use 0,00 para entrega grátis." : undefined,
      min: min === null ? "Informe um valor. Use 0,00 para não ter mínimo." : undefined,
      modes: !form.delivery_enabled && !form.pickup_enabled ? "Deixe pelo menos uma opção ligada." : undefined,
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    await run((s) => s.saveSettings({
      whatsapp_number: form.whatsapp ? `55${digits(form.whatsapp)}` : "", opening_hours: form.opening_hours.trim(), accepting_orders: form.accepting_orders, preview_mode: form.preview_mode,
      delivery_enabled: form.delivery_enabled, pickup_enabled: form.pickup_enabled, delivery_fee_cents: fee!, min_order_cents: min!,
    }), "Ajustes salvos");
  }

  if (status !== "pronto") return <div className="carregando h-96" role="status" aria-label="Carregando" />;
  const box = "rounded-[24px] bg-creme p-5 sm:p-6";
  return (
    <>
      <PageTitle title="Ajustes" />
      <form onSubmit={submit} noValidate className="max-w-2xl space-y-5">
        <div className={`${box} !py-3`}>
          <Switch label="Recebendo pedidos" hint="Desligue ao fechar a loja. O cardápio continua visível." checked={form.accepting_orders} onChange={(v) => set({ accepting_orders: v })} />
          <hr className="my-3 border-chocolate/12" />
          <Switch label="Versão de apresentação" hint="Avisa que produtos, preços e fotos são ilustrativos e deixa o site fora do Google. Desligue quando o cardápio real estiver pronto." checked={form.preview_mode} onChange={(v) => set({ preview_mode: v })} />
        </div>
        <div className={`${box} space-y-5`}>
          <Field label="WhatsApp que recebe os pedidos" error={errors.whatsapp} hint={form.whatsapp ? "Só DDD e número. O código do Brasil entra sozinho." : "Ainda não preenchido: sem ele, o pedido não abre a conversa da loja."}>
            {(p) => <input {...p} className="campo" type="tel" inputMode="tel" placeholder="(75) 90000-0000" value={form.whatsapp} onChange={(e) => set({ whatsapp: phoneMask(e.target.value) })} />}
          </Field>
          <Field label="Horário de funcionamento" optional hint="Aparece no rodapé, como você escrever aqui.">
            {(p) => <input {...p} className="campo" maxLength={120} value={form.opening_hours} onChange={(e) => set({ opening_hours: e.target.value })} />}
          </Field>
        </div>
        <div className={`${box} space-y-4`}>
          <Switch label="Entrega" checked={form.delivery_enabled} onChange={(v) => set({ delivery_enabled: v })} />
          <Switch label="Retirada na loja" checked={form.pickup_enabled} onChange={(v) => set({ pickup_enabled: v })} />
          {errors.modes && <p role="alert" className="text-sm font-medium text-erro">{errors.modes}</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Taxa de entrega" error={errors.fee}>{(p) => <input {...p} className="campo" inputMode="decimal" value={form.fee} onChange={(e) => set({ fee: e.target.value })} />}</Field>
            <Field label="Pedido mínimo" error={errors.min}>{(p) => <input {...p} className="campo" inputMode="decimal" value={form.min} onChange={(e) => set({ min: e.target.value })} />}</Field>
          </div>
        </div>
        <Button type="submit" busy={busy} className="w-full sm:w-auto">Salvar ajustes</Button>
      </form>
    </>
  );
}
