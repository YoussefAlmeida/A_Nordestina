import { ArrowRight, MapPin } from "lucide-react";
import { Link } from "react-router";
import { CategoryNav } from "@/components/menu/CategoryNav";
import { ProductCard } from "@/components/menu/ProductCard";
import { buttonClass } from "@/components/ui/Button";
import { Crest } from "@/components/ui/Crest";
import { CardsLoading, LoadError } from "@/components/ui/States";
import { brand } from "@/config/brand";
import { useCatalog } from "@/hooks/useCatalog";
import { photoUrl } from "@/lib/image";

export default function Home() {
  const { menu, status, error, reload } = useCatalog();
  const featured = menu.products.filter((p) => p.featured && p.available).slice(0, 5);
  const combosCategory = menu.categories.find((c) => c.slug === "combos");
  const combos = menu.products.filter((p) => p.category_id === combosCategory?.id && p.available).slice(0, 2);
  const mosaic = featured.length === 5;

  return (
    <>
      <section className="no-escuro relative isolate overflow-hidden bg-profundo text-creme">
        <picture>
          <source media="(min-width: 768px)" srcSet={photoUrl("/images/hero-desktop.webp")} width={1024} height={683} />
          <img src={photoUrl("/images/hero-mobile.webp")} alt="Hambúrguer artesanal com queijo coalho dourado e cebola caramelizada" width={640} height={800} fetchPriority="high"
            className="absolute inset-x-0 bottom-[84px] -z-10 h-[70%] w-full object-cover object-[50%_72%] [mask-image:linear-gradient(to_bottom,transparent,#000_24%,#000_84%,transparent)] md:inset-0 md:bottom-0 md:size-full md:object-[100%_46%] md:[mask-image:none] animate-[assenta_1.3s_var(--ease-suave)]" />
        </picture>
        <div className="container-loja flex min-h-[min(700px,calc(100svh-72px))] flex-col pt-3 pb-[60px] md:min-h-[min(720px,calc(100svh-72px))] md:justify-center md:pt-12 md:pb-28">
          <p className="mb-6 flex items-center gap-2 text-[15px] text-areia lg:hidden"><MapPin size={16} aria-hidden />{brand.address}</p>
          <h1 className="max-w-[11ch] text-[clamp(42px,12vw,56px)] leading-[0.98] font-extrabold tracking-[-0.03em] md:max-w-[12ch] md:text-[clamp(56px,7vw,92px)]">{brand.headline}</h1>
          <p className="mt-4 max-w-[34ch] text-[17px] leading-snug text-areia md:mt-6 md:text-xl">{brand.tagline}</p>
          <Link to="/cardapio" className={buttonClass("claro", "mt-auto w-full md:mt-9 md:w-fit md:!px-9")}>Explorar cardápio</Link>
        </div>
        <Crest className="absolute bottom-[-1px] left-1/2 -translate-x-1/2 text-areia" />
      </section>

      <div className="container-loja">
        <section aria-labelledby="t-categorias" className="pt-6 md:pt-10">
          <h2 id="t-categorias" className="sr-only">Categorias</h2>
          {status === "carregando" ? <div className="carregando h-[116px] rounded-[24px]" /> : <CategoryNav categories={menu.categories} look="blocos" />}
        </section>

        {status === "erro" ? <LoadError text={error} onRetry={reload} /> : (
          <section aria-labelledby="t-destaques" className="pt-14 md:pt-20">
            <div className="mb-6 flex items-end justify-between gap-4">
              <h2 id="t-destaques" className="text-[clamp(30px,4vw,44px)] leading-none font-bold tracking-[-0.02em]">Destaques da casa</h2>
              <Link to="/cardapio" className="hidden min-h-11 items-center gap-1.5 font-semibold underline-offset-4 hover:underline sm:flex">Ver tudo <ArrowRight size={18} aria-hidden /></Link>
            </div>
            {status === "carregando" ? <CardsLoading count={3} /> : (
              <ul className={`sem-barra -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3.5 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:gap-5 lg:overflow-visible lg:px-0 ${mosaic ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
                {featured.map((p, i) => {
                  const big = mosaic && i === 0;
                  return (
                    <li key={p.id} className={`w-[78vw] max-w-[330px] shrink-0 snap-start lg:w-auto lg:max-w-none ${big ? "lg:col-span-2 lg:row-span-2" : ""}`}>
                      <ProductCard product={p} look="poster" large={big} eager={i < 2} className={big ? "h-full lg:!aspect-auto lg:!p-9" : "h-full"} />
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}

        {combos.length > 0 && (
          <section aria-labelledby="t-combos" className="pt-16 md:pt-24">
            <h2 id="t-combos" className="text-[clamp(30px,4vw,44px)] leading-none font-bold tracking-[-0.02em]">Já vem completo</h2>
            <p className="mt-2.5 mb-6 max-w-[50ch] text-[17px] text-cafe">Lanche, acompanhamento e bebida em um combo só.</p>
            <ul className="grid gap-4 md:grid-cols-2 lg:gap-5">
              {combos.map((p) => <li key={p.id}><ProductCard product={p} look="linha" className="md:min-h-[300px] md:!p-8 md:!pr-[48%]" /></li>)}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
