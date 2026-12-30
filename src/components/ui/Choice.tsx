import type { ReactNode } from "react";

interface Option<T extends string> { value: T; label: string; detail?: string; icon?: ReactNode; disabled?: boolean }

/** Grupo de escolha única com rádios nativos: funciona com setas do teclado e leitor de tela. */
export function Choice<T extends string>({ name, legend, options, value, onChange, error, columns = "grid-cols-2" }: {
  name: string; legend: string; options: Option<T>[]; value: T | ""; onChange(value: T): void; error?: string; columns?: string;
}) {
  return (
    <fieldset aria-describedby={error ? `${name}-erro` : undefined}>
      <legend className="mb-2.5 text-[15px] font-semibold">{legend}</legend>
      <div className={`grid gap-2.5 ${columns}`}>
        {options.map((o) => (
          <label key={o.value} className={`flex min-h-[60px] items-center gap-3 rounded-2xl border px-4 py-3 transition-colors has-checked:border-chocolate has-checked:bg-chocolate has-checked:text-creme has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-caramelo ${error ? "border-erro" : "border-chocolate/25"} ${o.disabled ? "cursor-not-allowed opacity-50" : "hover:border-chocolate/60"} bg-creme`}>
            <input type="radio" name={name} value={o.value} checked={value === o.value} disabled={o.disabled} onChange={() => onChange(o.value)} className="sr-only" aria-invalid={error ? true : undefined} />
            {o.icon}
            <span className="leading-tight">
              <span className="block font-semibold">{o.label}</span>
              {o.detail && <span className="mt-0.5 block text-sm opacity-80">{o.detail}</span>}
            </span>
          </label>
        ))}
      </div>
      {error && <p id={`${name}-erro`} className="mt-1.5 text-sm font-medium text-erro">{error}</p>}
    </fieldset>
  );
}
