import { brand } from "@/config/brand";
import { photoUrl } from "@/lib/image";

/** A logo tem marrom e verde escuros: sempre sobre uma placa clara para não sumir no fundo da marca. */
export function LogoPlate({ className = "" }: { className?: string }) {
  return (
    <span className={`grid place-items-center rounded-[32px] bg-creme p-4 ${className}`}>
      <img src={photoUrl(brand.logo)} alt={`Logo ${brand.name}`} width={640} height={580} className="h-auto w-full" />
    </span>
  );
}

/** Versão do cabeçalho: logo pequena com o nome ao lado, que continua legível no celular. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-3 leading-none ${className}`}>
      <span className="grid size-[58px] shrink-0 place-items-center rounded-2xl bg-creme p-1"><img src={photoUrl(brand.logoSmall)} alt="" width={192} height={174} className="h-auto w-full" /></span>
      <span>
        <span className="block font-display text-[21px] font-extrabold tracking-[-0.02em]">{brand.name}</span>
        <span className="mt-1 block text-[13px] font-medium opacity-80">{brand.descriptor}</span>
      </span>
    </span>
  );
}
