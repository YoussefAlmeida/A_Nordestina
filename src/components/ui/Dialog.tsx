import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

interface Props {
  title: string;
  onClose(): void;
  /** folha: sobe no celular e centraliza no computador · lateral: painel à direita · aviso: caixa pequena */
  shape?: "folha" | "lateral" | "aviso";
  hideTitle?: boolean;
  children: ReactNode;
}

const shapes = {
  folha: "folha inset-x-0 bottom-0 max-h-[94dvh] rounded-t-[32px] md:inset-auto md:left-1/2 md:top-1/2 md:max-h-[88dvh] md:w-[min(960px,calc(100vw-48px))] md:-translate-1/2 md:rounded-[32px]",
  lateral: "lateral inset-x-0 bottom-0 h-[92dvh] rounded-t-[32px] md:inset-y-3 md:left-auto md:right-3 md:h-auto md:w-[460px] md:rounded-[32px]",
  aviso: "folha left-1/2 top-1/2 w-[min(420px,calc(100vw-32px))] -translate-1/2 rounded-[28px]",
};

export function Dialog({ title, onClose, shape = "folha", hideTitle, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const closing = useRef(false);

  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal(); // o navegador cuida de prender o foco e devolvê-lo ao fechar
    return () => dialog.close();
  }, []);

  const leave = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    ref.current?.setAttribute("data-saindo", "");
    setTimeout(onClose, 180);
  }, [onClose]);

  return (
    <dialog
      ref={ref}
      className="janela fixed inset-0 size-full"
      aria-label={title}
      onCancel={(e) => { if (e.target === e.currentTarget) { e.preventDefault(); leave(); } }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) leave(); }}
    >
      <div className={`fixed flex flex-col overflow-hidden bg-creme ${shapes[shape]}`}>
        {!hideTitle && (
          <header className="flex items-center justify-between gap-4 px-6 pt-5 pb-3">
            <h2 className="text-2xl font-bold">{title}</h2>
            <CloseButton onClick={leave} />
          </header>
        )}
        {hideTitle && <CloseButton onClick={leave} className="absolute top-4 right-4 z-10" />}
        {children}
      </div>
    </dialog>
  );
}

function CloseButton({ onClick, className = "" }: { onClick(): void; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label="Fechar" className={`grid size-11 shrink-0 place-items-center rounded-full bg-bege text-chocolate transition-colors hover:bg-areia ${className}`}>
      <X size={20} aria-hidden />
    </button>
  );
}
