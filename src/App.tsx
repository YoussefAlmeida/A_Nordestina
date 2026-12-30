import { Component, lazy, Suspense, type ReactNode } from "react";
import { BrowserRouter, Link, MemoryRouter, Route, Routes } from "react-router";
import { StoreLayout } from "@/components/layout/StoreLayout";
import { buttonClass } from "@/components/ui/Button";
import { ConfirmHost } from "@/components/ui/Confirm";
import { Toaster } from "@/components/ui/Toaster";
import { CatalogProvider } from "@/hooks/useCatalog";
import Home from "@/pages/Home";
import Menu from "@/pages/Menu";

// Checkout e painel só são baixados quando alguém entra neles.
const Checkout = lazy(() => import("@/pages/Checkout"));
const OrderSent = lazy(() => import("@/pages/OrderSent"));
const AdminApp = lazy(() => import("@/pages/admin/AdminApp"));

// A demonstração publicada roda dentro de uma moldura, sem controle do endereço da página.
const Router = import.meta.env.BASE_URL === "./" ? MemoryRouter : BrowserRouter;

const Waiting = () => <div role="status" aria-label="Carregando" className="container-loja py-12"><div className="carregando h-[60dvh]" /></div>;

const NotFound = () => (
  <div className="container-loja py-24 text-center">
    <h1 className="text-4xl font-extrabold">Página não encontrada</h1>
    <p className="mt-3 mb-7 text-cafe">O endereço mudou ou foi digitado errado.</p>
    <Link to="/cardapio" className={buttonClass()}>Ir para o cardápio</Link>
  </div>
);

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) { console.error(error); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="grid min-h-dvh place-content-center gap-4 px-6 text-center">
        <h1 className="text-3xl font-extrabold">A página travou</h1>
        <p className="text-cafe">Sua sacola está guardada. Recarregue para continuar.</p>
        <button type="button" className={buttonClass()} onClick={() => window.location.reload()}>Recarregar</button>
      </div>
    );
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <Router>
        <CatalogProvider>
          <Suspense fallback={<Waiting />}>
            <Routes>
              <Route element={<StoreLayout />}>
                <Route index element={<Home />} />
                <Route path="cardapio/:categoria?" element={<Menu />} />
                <Route path="checkout" element={<Suspense fallback={<Waiting />}><Checkout /></Suspense>} />
                <Route path="pedido" element={<Suspense fallback={<Waiting />}><OrderSent /></Suspense>} />
                <Route path="*" element={<NotFound />} />
              </Route>
              <Route path="admin/*" element={<AdminApp />} />
            </Routes>
          </Suspense>
          <ConfirmHost />
          <Toaster />
        </CatalogProvider>
      </Router>
    </ErrorBoundary>
  );
}
