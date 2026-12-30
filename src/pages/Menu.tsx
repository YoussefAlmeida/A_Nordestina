import { Search, X } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { CategoryNav } from "@/components/menu/CategoryNav";
import { ProductCard } from "@/components/menu/ProductCard";
import { Button } from "@/components/ui/Button";
import { CardsLoading, LoadError } from "@/components/ui/States";
import { useCatalog } from "@/hooks/useCatalog";
import { normalize, plural } from "@/lib/format";
import type { Product } from "@/types";

export default function Menu() {
  const { categoria } = useParams();
  const { menu, status, error, reload } = useCatalog();
  const [text, setText] = useState("");
  const query = normalize(useDeferredValue(text));
  const current = menu.categories.find((c) => c.slug === categoria);

  const results = useMemo(
    () => (query ? menu.products.filter((p) => normalize(`${p.name} ${p.short_description}`).includes(query)) : null),
    [menu.products, query],
  );
  const groups = (current ? [current] : menu.categories)
    .map((c) => ({ category: c, products: menu.products.filter((p) => p.category_id === c.id) }))
    .filter((g) => g.products.length || current);

  return (
    <>
      <div className="container-loja pt-8 pb-5 md:flex md:items-end md:justify-between md:gap-8 md:pt-12">
        <h1 className="text-[clamp(38px,6vw,64px)] leading-none font-extrabold tracking-[-0.03em]">{results ? "Busca" : current?.name ?? "Cardápio"}</h1>
        <div className="relative mt-5 md:mt-0 md:w-[360px]">
          <Search size={20} aria-hidden className="pointer-events-none absolute top-1/2 left-4.5 -translate-y-1/2 text-cafe" />
          <input type="search" id="busca" value={text} onChange={(e) => setText(e.target.value)} aria-label="Buscar no cardápio" placeholder="Buscar no cardápio" className="campo !rounded-full !pr-13 !pl-12 [&::-webkit-search-cancel-button]:hidden" />
          {text && <button type="button" onClick={() => { setText(""); document.getElementById("busca")?.focus(); }} aria-label="Limpar busca" className="absolute top-1 right-1 grid size-11 place-items-center rounded-full hover:bg-bege"><X size={18} aria-hidden /></button>}
        </div>
      </div>

      <div className="sticky top-[calc(72px+env(safe-area-inset-top))] z-10 bg-areia/95 py-2.5">
        <div className="container-loja"><CategoryNav categories={menu.categories} look="faixa" current={categoria} /></div>
      </div>

      <div className="container-loja pt-5 md:pt-8">
        {status === "erro" ? <LoadError text={error} onRetry={reload} />
          : status === "carregando" ? <CardsLoading />
          : results ? (
            <section aria-label="Resultados da busca">
              <p role="status" className="mb-5 text-cafe">{plural(results.length, "resultado", "resultados")} para “{text.trim()}”</p>
              {results.length ? <Grid products={results} /> : (
                <div className="py-14 text-center">
                  <h2 className="text-2xl font-bold">Não achamos esse item</h2>
                  <p className="mt-2 mb-6 text-cafe">Tente outra palavra, como “queijo” ou “aipim”.</p>
                  <Button onClick={() => setText("")}>Ver o cardápio</Button>
                </div>
              )}
            </section>
          )
          : categoria && !current ? (
            <div className="py-14 text-center">
              <h2 className="text-2xl font-bold">Esta categoria não existe mais</h2>
              <p className="mt-3"><Link to="/cardapio" className="font-semibold underline underline-offset-4">Ver o cardápio completo</Link></p>
            </div>
          )
          : groups.map(({ category, products }) => (
            <section key={category.id} aria-label={category.name} className="pb-12 last:pb-0">
              {!current && <h2 className="mb-5 text-[30px] leading-none font-bold tracking-[-0.015em]">{category.name}</h2>}
              {products.length ? <Grid products={products} /> : <p className="py-10 text-cafe">Nenhum produto nesta categoria por enquanto.</p>}
            </section>
          ))}
      </div>
    </>
  );
}

/** Até dois produtos: cards largos. Três ou mais: grade. Assim nenhuma categoria fica com buraco na linha. */
function Grid({ products }: { products: Product[] }) {
  const few = products.length <= 2;
  return (
    <ul className={`grid gap-3.5 lg:gap-5 ${few ? "md:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
      {products.map((p, i) => (
        <li key={p.id}><ProductCard product={p} look={few ? "linha" : "adapta"} eager={i < 3} className={few ? "h-full md:min-h-[300px] md:!p-8 md:!pr-[48%]" : "h-full"} /></li>
      ))}
    </ul>
  );
}
