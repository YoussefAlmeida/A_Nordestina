import { LoaderCircle } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonTone = "principal" | "claro" | "contorno" | "perigo";
const tones: Record<ButtonTone, string> = {
  principal: "bg-chocolate text-creme hover:bg-profundo",
  claro: "bg-areia text-profundo hover:bg-creme",
  contorno: "border border-chocolate/35 text-chocolate hover:border-chocolate hover:bg-chocolate/5",
  perigo: "bg-erro text-creme hover:brightness-90",
};
export const buttonClass = (tone: ButtonTone = "principal", extra = "") =>
  `inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-full px-7 font-display text-[17px] font-semibold transition duration-200 active:scale-[0.98] disabled:opacity-55 disabled:active:scale-100 ${tones[tone]} ${extra}`;

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> { tone?: ButtonTone; busy?: boolean; children: ReactNode }

export function Button({ tone, busy, className, children, disabled, type = "button", ...rest }: Props) {
  return (
    <button type={type} className={buttonClass(tone, className)} disabled={disabled || busy} aria-busy={busy || undefined} {...rest}>
      {busy && <LoaderCircle size={20} className="animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
