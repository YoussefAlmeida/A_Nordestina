import type { ReactNode } from "react";
import { useState } from "react";
import { useCatalog } from "@/hooks/useCatalog";
import { errorText, service } from "@/services";
import type { DataService } from "@/services/types";
import { toast } from "@/store/toast";

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-[34px] leading-none font-extrabold tracking-[-0.02em]">{title}</h1>
      {children}
    </div>
  );
}

export function Switch({ checked, onChange, label, hint, bare }: { checked: boolean; onChange(v: boolean): void; label: string; hint?: string; bare?: boolean }) {
  return (
    <label className={`flex min-h-12 items-center gap-4 ${bare ? "" : "justify-between"}`}>
      <span className={bare ? "sr-only" : ""}>
        <span className="block font-semibold">{label}</span>
        {hint && <span className="block text-sm text-cafe">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span aria-hidden className="relative h-8 w-14 shrink-0 rounded-full bg-chocolate/25 transition-colors after:absolute after:top-1 after:left-1 after:size-6 after:rounded-full after:bg-creme after:transition-transform peer-checked:bg-chocolate peer-checked:after:translate-x-6 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-caramelo" />
    </label>
  );
}

/** Executa uma alteração, recarrega o cardápio e avisa o resultado. */
export function useSave() {
  const { reload } = useCatalog();
  const [busy, setBusy] = useState(false);
  async function run(action: (s: DataService) => Promise<void>, success: string) {
    setBusy(true);
    try {
      await action(await service());
      await reload();
      toast.ok(success);
      return true;
    } catch (e) {
      toast.erro(errorText(e));
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, run };
}

export const iconButton = "grid size-11 place-items-center rounded-full text-cafe transition-colors hover:bg-chocolate/10 hover:text-chocolate disabled:opacity-30";
