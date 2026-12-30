import { Bike, Clock, MapPin, MessageCircle, Store } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { buttonClass } from "@/components/ui/Button";
import { Crest } from "@/components/ui/Crest";
import { brand } from "@/config/brand";
import { useCatalog } from "@/hooks/useCatalog";
import { money, phoneMask } from "@/lib/format";
import { paymentLabel } from "@/lib/labels";
import { whatsappLink } from "@/lib/whatsapp";
import { LogoImage } from "./Logo";

const linkClass = "inline-flex min-h-11 items-center underline-offset-4 hover:underline";

/** Três faixas: convite para pedir, informações da loja em colunas e assinatura. */
export function Footer() {
  const { menu } = useCatalog();
  const { delivery_enabled, pickup_enabled, delivery_fee_cents, min_order_cents, opening_hours, whatsapp_number } = menu.settings;
  const invite = delivery_enabled && pickup_enabled ? "Peça para entrega ou retire na João Durval." : delivery_enabled ? "Peça e receba em casa." : "Peça e retire na João Durval.";
  const chat = whatsappLink(whatsapp_number, `Olá! Vim pelo cardápio digital da ${brand.name}.`);

  return (
    <footer className="mt-20 lg:mt-28">
      <div className="no-escuro text-creme">
        <Crest className="mx-auto -mb-px text-chocolate" />
        <div className="bg-chocolate">
          <div className="container-loja flex flex-col gap-7 pt-10 pb-14 md:flex-row md:items-end md:justify-between md:pt-12 md:pb-16">
            <div>
              <h2 className="max-w-[16ch] text-[clamp(32px,5vw,52px)] leading-[1.04] font-bold tracking-[-0.02em]">{invite}</h2>
              <p className="mt-4 max-w-[46ch] text-[17px] text-areia">Monte a sacola, confira o total e envie o pedido pelo WhatsApp.</p>
            </div>
            <Link to="/cardapio" className={buttonClass("claro", "w-full shrink-0 md:w-auto md:!px-9")}>Fazer meu pedido</Link>
          </div>
        </div>
      </div>

      <div id="onde-estamos" className="scroll-mt-20 bg-creme">
        <div className="container-loja grid grid-cols-2 gap-x-6 gap-y-10 py-12 md:grid-cols-[1.1fr_1fr_1.5fr] lg:grid-cols-[1.2fr_.9fr_1.5fr_1.2fr] lg:gap-x-12 lg:py-16">
          <div className="col-span-2 md:col-span-1"><LogoImage className="w-[176px] lg:w-[210px]" /></div>

          <Column title="Cardápio" className="max-md:order-2 md:row-span-2 lg:row-span-1">
            <ul className="-mt-2.5">
              {menu.categories.map((c) => <li key={c.id}><Link to={`/cardapio/${c.slug}`} className={linkClass}>{c.name}</Link></li>)}
            </ul>
          </Column>

          <Column title="Atendimento" className="max-md:order-1 max-md:col-span-2">
            <address className="space-y-4 not-italic">
              <Info icon={<MapPin size={20} aria-hidden />}>
                <p>{brand.address}</p>
                <a href={brand.mapsUrl} target="_blank" rel="noreferrer" className={`${linkClass} font-semibold underline`}>Como chegar</a>
              </Info>
              {chat && (
                <Info icon={<MessageCircle size={20} aria-hidden />}>
                  <p>{phoneMask(whatsapp_number.replace(/^55/, ""))}</p>
                  <a href={chat} target="_blank" rel="noreferrer" className={`${linkClass} font-semibold underline`}>Chamar no WhatsApp</a>
                </Info>
              )}
              {opening_hours && <Info icon={<Clock size={20} aria-hidden />}><p>{opening_hours}</p></Info>}
            </address>
          </Column>

          <Column title="Entrega e pagamento" className="max-md:order-3 md:col-start-3 lg:col-start-auto">
            <div className="space-y-4">
              {delivery_enabled && <Info icon={<Bike size={20} aria-hidden />}><p>Entrega {delivery_fee_cents ? `por ${money(delivery_fee_cents)}` : "grátis"}</p></Info>}
              {pickup_enabled && <Info icon={<Store size={20} aria-hidden />}><p>Retirada sem taxa</p></Info>}
              {min_order_cents > 0 && <p className="text-cafe">Pedido mínimo de {money(min_order_cents)}.</p>}
              <ul className="flex flex-wrap gap-2" aria-label="Formas de pagamento">
                {Object.values(paymentLabel).map((label) => <li key={label} className="rounded-full bg-areia px-3.5 py-1.5 text-sm font-medium">{label.replace("Cartão de ", "").replace(/^./, (x) => x.toUpperCase())}</li>)}
              </ul>
            </div>
          </Column>
        </div>
      </div>

      <div className="no-escuro bg-profundo pb-[env(safe-area-inset-bottom)] text-sm text-areia">
        <div className="container-loja flex flex-col gap-x-8 py-5 sm:flex-row sm:items-center">
          <p className="py-2 sm:mr-auto">© {new Date().getFullYear()} {brand.name} {brand.descriptor}</p>
          <Link to="/admin" className={linkClass}>Área administrativa</Link>
          <p className="py-2 font-semibold text-creme">{brand.credit}</p>
        </div>
      </div>
    </footer>
  );
}

function Column({ title, className = "", children }: { title: string; className?: string; children: ReactNode }) {
  return <section className={className}><h2 className="mb-3 text-xl font-bold">{title}</h2>{children}</section>;
}

function Info({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return <div className="flex gap-3"><span className="mt-0.5 shrink-0 text-caramelo">{icon}</span><div>{children}</div></div>;
}
