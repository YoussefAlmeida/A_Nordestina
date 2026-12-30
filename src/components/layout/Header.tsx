import { MapPin, Menu as MenuIcon, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { Link, NavLink } from "react-router";
import { Dialog } from "@/components/ui/Dialog";
import { brand } from "@/config/brand";
import { useCartSummary, useCatalog } from "@/hooks/useCatalog";
import { useOverlay } from "@/hooks/useOverlay";
import { plural } from "@/lib/format";
import { Logo } from "./Logo";

const goToAddress = () => document.getElementById("onde-estamos")?.scrollIntoView({ behavior: "smooth" });

export function Header() {
  const { count } = useCartSummary();
  const { menu } = useCatalog();
  const bag = useOverlay("sacola");
  const [navOpen, setNavOpen] = useState(false);
  const link = "rounded-full px-4 py-2.5 text-[15px] font-medium transition-colors hover:bg-creme/10 aria-[current=page]:bg-creme/12";

  return (
    <header className="no-escuro sticky top-0 z-30 bg-profundo pt-[env(safe-area-inset-top)] text-creme">
      <a href="#conteudo" onClick={(e) => { e.preventDefault(); document.getElementById("conteudo")?.focus(); }} className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:m-2 focus:rounded-full focus:bg-areia focus:px-5 focus:py-3 focus:text-profundo">Pular para o conteúdo</a>
      <div className="container-loja flex h-[72px] items-center gap-3">
        <Link to="/" aria-label={`${brand.name} ${brand.descriptor}, página inicial`} className="mr-auto rounded-lg lg:mr-6"><Logo /></Link>

        <button type="button" onClick={goToAddress} className="mr-auto hidden items-center gap-2 text-[15px] text-areia/85 hover:text-creme lg:flex">
          <MapPin size={17} aria-hidden />{brand.address}
        </button>

        <nav aria-label="Principal" className="hidden items-center md:flex">
          <NavLink to="/" end className={link}>Início</NavLink>
          <NavLink to="/cardapio" end className={link}>Cardápio</NavLink>
          {menu.categories.some((c) => c.slug === "combos") && <NavLink to="/cardapio/combos" className={link}>Combos</NavLink>}
        </nav>

        <button type="button" onClick={() => bag.open("1")} aria-label={`Abrir sacola, ${plural(count, "item", "itens")}`} className="relative grid size-12 place-items-center rounded-full bg-areia text-profundo transition-colors hover:bg-creme">
          <ShoppingBag size={21} strokeWidth={1.8} aria-hidden />
          {count > 0 && (
            <span key={count} className="absolute -top-1 -right-1 grid h-6 min-w-6 place-items-center rounded-full bg-caramelo px-1.5 text-[13px] font-bold text-profundo animate-[pulo_.35s_var(--ease-suave)]">{count}</span>
          )}
        </button>
        <button type="button" onClick={() => setNavOpen(true)} aria-label="Abrir menu" className="grid size-12 place-items-center rounded-full transition-colors hover:bg-creme/10 md:hidden">
          <MenuIcon size={24} aria-hidden />
        </button>
      </div>

      {navOpen && (
        <Dialog title="Menu" shape="folha" onClose={() => setNavOpen(false)}>
          <nav aria-label="Menu" className="overflow-y-auto px-6 pb-[calc(24px+env(safe-area-inset-bottom))]">
            <ul className="divide-y divide-chocolate/12 font-display text-xl font-semibold">
              <li><Link className="block py-4" to="/" onClick={() => setNavOpen(false)}>Início</Link></li>
              <li><Link className="block py-4" to="/cardapio" onClick={() => setNavOpen(false)}>Cardápio completo</Link></li>
              {menu.categories.map((c) => (
                <li key={c.id}><Link className="block py-4" to={`/cardapio/${c.slug}`} onClick={() => setNavOpen(false)}>{c.name}</Link></li>
              ))}
            </ul>
            <a href={brand.mapsUrl} target="_blank" rel="noreferrer" className="mt-4 flex items-center gap-2.5 py-2 text-cafe"><MapPin size={18} aria-hidden />{brand.address}</a>
          </nav>
        </Dialog>
      )}
    </header>
  );
}
