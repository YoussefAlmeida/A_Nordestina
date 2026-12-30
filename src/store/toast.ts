import { create } from "zustand";

interface Toast { id: number; text: string; kind: "ok" | "erro"; action?: { label: string; run(): void } }
let next = 1;
let timer: ReturnType<typeof setTimeout>;

export const useToast = create<{ toast: Toast | null; hide(): void }>()((set) => ({ toast: null, hide: () => set({ toast: null }) }));

function show(kind: Toast["kind"], text: string, action?: Toast["action"]) {
  clearTimeout(timer);
  useToast.setState({ toast: { id: next++, text, kind, action } });
  timer = setTimeout(() => useToast.setState({ toast: null }), kind === "erro" ? 6000 : 3600);
}
export const toast = {
  ok: (text: string, action?: Toast["action"]) => show("ok", text, action),
  erro: (text: string) => show("erro", text),
};
