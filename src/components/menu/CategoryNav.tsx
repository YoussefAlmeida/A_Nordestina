import { useEffect, useRef } from "react";
import { NavLink } from "react-router";
import { CategoryIcon } from "@/components/CategoryIcon";
import type { Category } from "@/types";

/** Categorias com rolagem horizontal. "blocos" na página inicial, "faixa" fixa no cardápio. */
export function CategoryNav({ categories, look, current }: { categories: Category[]; look: "blocos" | "faixa"; current?: string }) {
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const list = ref.current;
    const active = list?.querySelector<HTMLElement>("[aria-current=page]");
    if (list && active) list.scrollTo({ left: active.offsetLeft - list.clientWidth / 2 + active.clientWidth / 2, behavior: "smooth" });
  }, [current]);

  if (look === "blocos") {
    return (
      <nav aria-label="Categorias">
        <ul ref={ref} className="sem-barra -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 py-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-6 lg:gap-4 lg:px-0">
          {categories.map((c) => (
            <li key={c.id} className="shrink-0 snap-start">
              <NavLink to={`/cardapio/${c.slug}`} className="flex h-[116px] w-[112px] flex-col justify-between rounded-[24px] bg-creme p-4 text-chocolate transition-colors duration-200 hover:bg-chocolate hover:text-creme lg:h-[132px] lg:w-full lg:p-5">
                <CategoryIcon name={c.icon} size={30} />
                <span className="font-display text-[17px] font-semibold lg:text-lg">{c.name}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    );
  }
  const pill = "flex min-h-12 items-center gap-2 rounded-full px-4.5 text-[16px] font-semibold whitespace-nowrap transition-colors hover:bg-bege aria-[current=page]:bg-chocolate aria-[current=page]:text-creme";
  return (
    <nav aria-label="Categorias">
      <ul ref={ref} className="sem-barra relative -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
        <li className="shrink-0"><NavLink to="/cardapio" end className={pill}>Tudo</NavLink></li>
        {categories.map((c) => (
          <li key={c.id} className="shrink-0"><NavLink to={`/cardapio/${c.slug}`} className={pill}><CategoryIcon name={c.icon} size={20} />{c.name}</NavLink></li>
        ))}
      </ul>
    </nav>
  );
}
