import { Link } from "react-router";
import { Crest } from "@/components/ui/Crest";
import { buttonClass } from "@/components/ui/Button";
import { brand } from "@/config/brand";
import { useCatalog } from "@/hooks/useCatalog";
import { LogoPlate } from "./Logo";

export function Footer() {
  const { menu } = useCatalog();
  const { delivery_enabled, pickup_enabled, opening_hours } = menu.settings;
  const how = delivery_enabled && pickup_enabled ? "Peça para entrega ou retire na João Durval." : delivery_enabled ? "Peça para entrega." : "Peça e retire na João Durval.";
  return (
    <footer id="onde-estamos" className="no-escuro mt-20 text-creme lg:mt-28">
      <Crest className="mx-auto -mb-px text-chocolate" />
      <div className="bg-chocolate">
        <div className="container-loja grid gap-10 pt-14 pb-12 md:grid-cols-[1.4fr_1fr] md:items-end">
          <div>
            <h2 className="max-w-[16ch] text-[clamp(32px,5vw,52px)] leading-[1.04] font-bold tracking-[-0.02em]">{how}</h2>
            <p className="mt-4 max-w-[46ch] text-areia">Monte a sacola, confira o total e envie o pedido pelo WhatsApp. A confirmação chega por lá.</p>
          </div>
          <address className="text-[17px] not-italic md:justify-self-end md:text-right">
            <p className="font-semibold">{brand.address}</p>
            {opening_hours && <p className="mt-1 text-areia">{opening_hours}</p>}
            <a href={brand.mapsUrl} target="_blank" rel="noreferrer" className={buttonClass("claro", "mt-5")}>Como chegar</a>
          </address>
        </div>
      </div>
      <div className="bg-profundo pb-[calc(24px+env(safe-area-inset-bottom))]">
        <div className="container-loja flex flex-col gap-4 pt-7 text-sm text-areia/85 sm:flex-row sm:items-center sm:justify-between">
          <LogoPlate className="w-[148px]" />
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link to="/admin" className="py-2 underline-offset-4 hover:underline">Área administrativa</Link>
            <span>{brand.credit}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
