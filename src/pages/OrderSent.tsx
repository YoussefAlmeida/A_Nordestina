import { Copy, MessageCircle } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { Button, buttonClass } from "@/components/ui/Button";
import { isDemo } from "@/config/env";
import { useCatalog } from "@/hooks/useCatalog";
import { orderMessage, whatsappLink } from "@/lib/whatsapp";
import { useCart } from "@/store/cart";
import { toast } from "@/store/toast";

export default function OrderSent() {
  const order = useCart((s) => s.lastOrder);
  const { menu, status } = useCatalog();
  const location = useLocation();
  const navigate = useNavigate();
  const message = useMemo(() => (order ? orderMessage(order) : ""), [order]);
  const link = whatsappLink(menu.settings.whatsapp_number, message);

  // Logo após finalizar, abre o WhatsApp com a mensagem pronta. Se o navegador impedir, o botão continua aqui.
  const opened = useRef(false);
  useEffect(() => {
    if (!location.state?.enviar || !link || window.self !== window.top || opened.current) return;
    opened.current = true;
    navigate(".", { replace: true, state: null });
    if (!window.open(link, "_blank")) window.location.href = link;
  }, [location.state, link, navigate]);

  if (!order) return <Navigate to="/" replace />;

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      toast.ok("Mensagem copiada");
    } catch {
      toast.erro("Não foi possível copiar. Selecione o texto e copie manualmente.");
    }
  }

  return (
    <div className="container-loja grid gap-8 pt-10 md:grid-cols-[1fr_440px] md:gap-14 md:pt-16">
      <div>
        <h1 className="max-w-[14ch] text-[clamp(38px,6vw,64px)] leading-[1] font-extrabold tracking-[-0.03em]">{isDemo ? "Falta só enviar o pedido" : `Pedido #${order.number} registrado`}</h1>
        {link ? (
          <>
            <p className="mt-4 max-w-[44ch] text-lg text-cafe">Toque em enviar na conversa do WhatsApp para a loja confirmar. Se ela não abriu, use o botão abaixo.</p>
            <a href={link} target="_blank" rel="noreferrer" className={buttonClass("principal", "mt-7 w-full sm:w-fit")}><MessageCircle size={21} aria-hidden />Abrir no WhatsApp</a>
          </>
        ) : status === "pronto" && (
          <>
            <p className="mt-4 max-w-[44ch] text-lg text-cafe">{isDemo
              ? "O número oficial do WhatsApp ainda não foi cadastrado. Assim que a loja preencher em Ajustes, no painel, esta mensagem abre direto na conversa."
              : "Seu pedido já chegou ao sistema da loja. Guarde o número do pedido."}</p>
            <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
              <Button onClick={copy}><Copy size={19} aria-hidden />Copiar mensagem</Button>
              {isDemo && <Link to="/admin" className={buttonClass("contorno")}>Ver no painel</Link>}
            </div>
          </>
        )}
        <p className="mt-6"><Link to="/cardapio" className="font-semibold underline underline-offset-4">Voltar ao cardápio</Link></p>
      </div>
      <section aria-label="Mensagem do pedido" className="rounded-[28px] bg-creme p-6">
        <p className="font-sans text-[15px] leading-relaxed break-words whitespace-pre-wrap">{message.split(/\*([^*\n]+)\*/).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))}</p>
      </section>
    </div>
  );
}
