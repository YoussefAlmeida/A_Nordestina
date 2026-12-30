import { brand } from "@/config/brand";
import { photoUrl } from "@/lib/image";

/** PNG com fundo transparente. Usar sempre sobre creme, areia ou bege: no marrom as letras somem. */
export function LogoImage({ className = "" }: { className?: string }) {
  return <img src={photoUrl(brand.logo)} alt={`${brand.name} ${brand.descriptor}`} width={480} height={435} className={`h-auto ${className}`} />;
}

/** Cabeçalho: logo com o nome ao lado, que continua legível no celular. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-3 leading-none ${className}`}>
      <img src={photoUrl(brand.logoSmall)} alt="" width={192} height={174} className="h-[60px] w-auto shrink-0" />
      <span>
        <span className="block font-display text-[21px] font-extrabold tracking-[-0.02em]">{brand.name}</span>
        <span className="mt-1 block text-[13px] font-medium text-cafe">{brand.descriptor}</span>
      </span>
    </span>
  );
}
