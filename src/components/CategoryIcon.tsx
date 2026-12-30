import { CakeSlice, Coffee, Croissant, CupSoda, Drumstick, Hamburger, IceCreamCone, Package, Pizza, Salad, Sandwich, Soup, type LucideIcon } from "lucide-react";

export const categoryIcons: Record<string, { label: string; Icon: LucideIcon }> = {
  hamburguer: { label: "Hambúrguer", Icon: Hamburger },
  sanduiche: { label: "Sanduíche", Icon: Sandwich },
  prato: { label: "Prato", Icon: Soup },
  frango: { label: "Frango", Icon: Drumstick },
  salada: { label: "Salada", Icon: Salad },
  pizza: { label: "Pizza", Icon: Pizza },
  salgado: { label: "Salgado", Icon: Croissant },
  copo: { label: "Copo", Icon: CupSoda },
  cafe: { label: "Café", Icon: Coffee },
  doce: { label: "Doce", Icon: CakeSlice },
  sorvete: { label: "Sorvete", Icon: IceCreamCone },
  combo: { label: "Combo", Icon: Package },
};

export function CategoryIcon({ name, size = 24 }: { name: string; size?: number }) {
  const { Icon } = categoryIcons[name] ?? categoryIcons.prato!;
  return <Icon size={size} strokeWidth={1.6} aria-hidden />;
}
