import { ClipboardList, ExternalLink, LayoutGrid, LogOut, Settings, Tags, Users, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from "react-router";
import { Logo } from "@/components/layout/Logo";
import { Button } from "@/components/ui/Button";
import { isDemo } from "@/config/env";
import { useCatalog } from "@/hooks/useCatalog";
import { errorText, service } from "@/services";
import type { AdminSession } from "@/services/types";
import Addons from "./Addons";
import Categories from "./Categories";
import Customers from "./Customers";
import Login from "./Login";
import Orders from "./Orders";
import Products from "./Products";
import SettingsPage from "./SettingsPage";

const tabs: { to: string; label: string; Icon: LucideIcon; end?: boolean }[] = [
  { to: "/admin", label: "Pedidos", Icon: ClipboardList, end: true },
  { to: "/admin/clientes", label: "Clientes", Icon: Users },
  { to: "/admin/produtos", label: "Produtos", Icon: UtensilsCrossed },
  { to: "/admin/categorias", label: "Categorias", Icon: LayoutGrid },
  { to: "/admin/adicionais", label: "Adicionais", Icon: Tags },
  { to: "/admin/ajustes", label: "Ajustes", Icon: Settings },
];

export default function AdminApp() {
  const [session, setSession] = useState<AdminSession | null>();
  const [problem, setProblem] = useState("");
  const { reload } = useCatalog();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  const load = () => {
    setProblem("");
    service().then((s) => s.getSession()).then(setSession).catch((e) => setProblem(errorText(e)));
  };
  useEffect(load, []);
  useEffect(() => { if (session) void reload(); }, [session, reload]); // logado, o banco também devolve itens ocultos

  if (problem) {
    return (
      <div role="alert" className="grid min-h-dvh place-content-center justify-items-center gap-4 px-6 text-center">
        <h1 className="text-3xl font-extrabold">O painel não abriu</h1>
        <p className="max-w-sm text-cafe">{problem}</p>
        <Button onClick={load}>Tentar de novo</Button>
      </div>
    );
  }
  if (session === undefined) return <div role="status" aria-label="Carregando" className="container-loja py-12"><div className="carregando h-[60dvh]" /></div>;
  if (!session) return <Login onEnter={setSession} />;

  async function leave() {
    await (await service()).signOut();
    setSession(null);
    void reload();
    navigate("/admin", { replace: true });
  }

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[256px_1fr]">
      <aside className="sticky top-0 z-20 bg-creme pt-[env(safe-area-inset-top)] text-profundo lg:flex lg:h-dvh lg:flex-col lg:p-5">
        <div className="flex h-[72px] items-center justify-between px-4 lg:h-auto lg:px-3 lg:pt-3 lg:pb-8">
          <Logo />
          <button type="button" onClick={leave} aria-label="Sair do painel" className="grid size-12 place-items-center rounded-full hover:bg-areia lg:hidden"><LogOut size={20} aria-hidden /></button>
        </div>
        <nav aria-label="Painel" className="fixed inset-x-0 bottom-0 z-20 border-t border-chocolate/12 bg-creme pb-[env(safe-area-inset-bottom)] lg:static lg:border-0 lg:pb-0">
          <ul className="grid grid-cols-6 lg:grid-cols-1 lg:gap-1">
            {tabs.map(({ to, label, Icon, end }) => (
              <li key={to}>
                <NavLink to={to} end={end} className="flex min-h-16 flex-col items-center justify-center gap-1 text-[11.5px] sm:text-[13px] font-medium text-cafe transition-colors hover:text-profundo aria-[current=page]:font-bold aria-[current=page]:text-chocolate lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-full lg:px-4 lg:text-base lg:aria-[current=page]:bg-chocolate lg:aria-[current=page]:text-creme">
                  <Icon size={21} strokeWidth={1.8} aria-hidden />{label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-auto hidden space-y-1 text-[15px] text-cafe lg:block">
          <Link to="/" className="flex min-h-11 items-center gap-3 rounded-full px-4 hover:bg-areia"><ExternalLink size={18} aria-hidden />Ver cardápio</Link>
          <button type="button" onClick={leave} className="flex min-h-11 w-full items-center gap-3 rounded-full px-4 hover:bg-areia"><LogOut size={18} aria-hidden />Sair</button>
        </div>
      </aside>

      <main className="min-w-0 px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-10 lg:pb-12">
        {isDemo && <p className="mb-6 rounded-2xl bg-bege px-4 py-3 text-[15px]">Demonstração: o que você mudar aqui fica só neste aparelho. <Link to="/" className="font-semibold underline underline-offset-4">Ver cardápio</Link></p>}
        <Routes>
          <Route index element={<Orders />} />
          <Route path="clientes" element={<Customers />} />
          <Route path="produtos" element={<Products />} />
          <Route path="categorias" element={<Categories />} />
          <Route path="adicionais" element={<Addons />} />
          <Route path="ajustes" element={<SettingsPage />} />
        </Routes>
      </main>
    </div>
  );
}
