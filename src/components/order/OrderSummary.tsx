import { money } from "@/lib/format";

export function Totals({ subtotal, fee, total }: { subtotal: number; fee: number | null; total: number }) {
  return (
    <dl className="space-y-1.5 tabular-nums">
      <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>
      {fee !== null && <div className="flex justify-between"><dt>Entrega</dt><dd>{fee ? money(fee) : "Grátis"}</dd></div>}
      <div className="flex justify-between pt-1.5 font-display text-2xl font-bold"><dt>Total</dt><dd>{money(total)}</dd></div>
    </dl>
  );
}
