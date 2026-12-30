import { create } from "zustand";
import { Button } from "./Button";
import { Dialog } from "./Dialog";

interface Question { title: string; text: string; action: string; answer(ok: boolean): void }
const useQuestion = create<{ q: Question | null }>()(() => ({ q: null }));

/** Uso: if (await confirmar({ … })) remover(); */
export const confirmar = (q: Omit<Question, "answer">) =>
  new Promise<boolean>((resolve) => useQuestion.setState({ q: { ...q, answer: (ok) => { useQuestion.setState({ q: null }); resolve(ok); } } }));

export function ConfirmHost() {
  const q = useQuestion((s) => s.q);
  if (!q) return null;
  return (
    <Dialog title={q.title} shape="aviso" onClose={() => q.answer(false)}>
      <p className="px-6 text-cafe">{q.text}</p>
      <div className="grid gap-2.5 p-6 sm:grid-cols-2">
        <Button tone="contorno" onClick={() => q.answer(false)}>Manter</Button>
        <Button tone="perigo" onClick={() => q.answer(true)}>{q.action}</Button>
      </div>
    </Dialog>
  );
}
