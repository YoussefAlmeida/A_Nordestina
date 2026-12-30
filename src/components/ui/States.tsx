import { Button } from "./Button";

/** Falha ao carregar: diz o que houve e oferece a saída. */
export function LoadError({ text, onRetry }: { text: string; onRetry(): void }) {
  return (
    <div role="alert" className="mx-auto max-w-md py-20 text-center">
      <h2 className="text-2xl font-bold">O cardápio não carregou</h2>
      <p className="mt-2 mb-6 text-cafe">{text}</p>
      <Button onClick={onRetry}>Tentar de novo</Button>
    </div>
  );
}

export function CardsLoading({ count = 6 }: { count?: number }) {
  return (
    <div role="status" aria-label="Carregando cardápio" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
      {Array.from({ length: count }, (_, i) => <div key={i} className="carregando h-[184px] rounded-[28px] sm:h-auto sm:aspect-[4/5.3]" />)}
    </div>
  );
}
