import { useEffect, useRef } from "react";
import { Check, CircleAlert } from "lucide-react";
import { useToast } from "@/store/toast";

export function Toaster() {
  const { toast, hide } = useToast();
  const ref = useRef<HTMLDivElement>(null);

  // "popover" coloca o aviso acima de qualquer janela aberta.
  useEffect(() => {
    const el = ref.current!;
    if (!toast) { if (el.matches(":popover-open")) el.hidePopover(); return; }
    if (el.matches(":popover-open")) el.hidePopover();
    el.showPopover();
  }, [toast]);

  return (
    <div ref={ref} popover="manual" className="fixed inset-x-0 top-[calc(84px+env(safe-area-inset-top))] bottom-auto pointer-events-none m-0 w-full overflow-visible bg-transparent px-4" >
      <div role={toast?.kind === "erro" ? "alert" : "status"} className="pointer-events-auto mx-auto w-fit max-w-full">
        {toast && (
          <div key={toast.id} className={`flex items-center gap-3 rounded-full border border-creme/20 py-2.5 pr-5 pl-3 text-[15px] font-medium text-creme shadow-[0_12px_32px_rgb(43_19_11/0.35)] animate-[desce_.35s_var(--ease-suave)] ${toast.kind === "erro" ? "bg-erro" : "bg-profundo"}`}>
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-creme/15">{toast.kind === "erro" ? <CircleAlert size={18} aria-hidden /> : <Check size={18} aria-hidden />}</span>
            <span>{toast.text}</span>
            {toast.action && (
              <button type="button" className="min-h-8 shrink-0 font-semibold text-areia underline underline-offset-4" onClick={() => { toast.action!.run(); hide(); }}>{toast.action.label}</button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
