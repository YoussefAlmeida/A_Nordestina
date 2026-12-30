import { Minus, Plus } from "lucide-react";
import { MAX_QUANTITY } from "@/store/cart";

export function Stepper({ value, onChange, label, min = 1, small }: { value: number; onChange(v: number): void; label: string; min?: number; small?: boolean }) {
  const size = small ? "size-11" : "size-[52px]";
  const button = `grid ${size} place-items-center rounded-full transition-colors hover:bg-chocolate/10 disabled:opacity-35`;
  return (
    <div role="group" aria-label={`Quantidade de ${label}`} className="inline-flex items-center rounded-full border border-chocolate/25">
      <button type="button" className={button} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Diminuir"><Minus size={18} aria-hidden /></button>
      <span aria-live="polite" className="min-w-7 text-center font-display text-lg font-semibold tabular-nums">{value}</span>
      <button type="button" className={button} onClick={() => onChange(value + 1)} disabled={value >= MAX_QUANTITY} aria-label="Aumentar"><Plus size={18} aria-hidden /></button>
    </div>
  );
}
