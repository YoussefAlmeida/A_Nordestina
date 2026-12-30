import { useEffect } from "react";
import { Outlet, useLocation } from "react-router";
import { CartDrawer } from "@/components/order/CartDrawer";
import { OrderBar } from "@/components/order/OrderBar";
import { ProductDialog } from "@/components/menu/ProductDialog";
import { useCatalog } from "@/hooks/useCatalog";
import { useOverlay } from "@/hooks/useOverlay";
import { Footer } from "./Footer";
import { Header } from "./Header";

export function StoreLayout() {
  const { pathname } = useLocation();
  const { menu, status } = useCatalog();
  const item = useOverlay("item");
  const bag = useOverlay("sacola");
  const product = item.value ? menu.products.find((p) => p.id === item.value) : undefined;
  const missing = status === "pronto" && item.value && !product;

  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => { if (missing) item.close(); }, [missing]);

  useEffect(() => {
    if (!menu.settings.preview_mode) return;
    const tag = Object.assign(document.createElement("meta"), { name: "robots", content: "noindex" });
    document.head.append(tag);
    return () => tag.remove();
  }, [menu.settings.preview_mode]);

  return (
    <div className="flex min-h-dvh flex-col">
      {menu.settings.preview_mode && <p className="bg-areia px-4 py-2 text-center text-sm font-medium">Apresentação: produtos, preços e fotos ilustrativos.</p>}
      <Header />
      {!menu.settings.accepting_orders && (
        <p role="status" className="bg-caramelo px-4 py-3 text-center font-semibold text-profundo">Não estamos recebendo pedidos agora. Você pode ver o cardápio à vontade.</p>
      )}
      <main id="conteudo" tabIndex={-1} className="flex-1 outline-none"><Outlet /></main>
      <Footer />
      <OrderBar />
      {product && <ProductDialog key={product.id} product={product} onClose={item.close} />}
      {bag.value && <CartDrawer onClose={bag.close} />}
    </div>
  );
}
