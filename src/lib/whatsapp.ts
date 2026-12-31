import { brand } from "@/config/brand";
import type { Order, OrderStatus } from "@/types";
import { money, phoneMask, plural } from "./format";
import { paymentLabel } from "./labels";

const RULE = "━━━━━━━━━━━━━━━━━━";

/** Mensagem do pedido. Os asteriscos viram negrito no WhatsApp; blocos sem conteúdo não aparecem. */
export function orderMessage(order: Order): string {
  const items = order.items.map((item) => {
    const lines = [`• ${String(item.quantity).padStart(2, "0")}x ${item.product_name} — ${money(item.line_total_cents)}`];
    if (item.addons.length) lines.push(`↳ ${item.addons.length > 1 ? "Adicionais" : "Adicional"}: ${item.addons.map((a) => a.name).join(", ")}`);
    if (item.notes) lines.push(`↳ Obs.: ${item.notes}`);
    return lines.join("\n");
  });

  const totals = [`Subtotal: ${money(order.subtotal_cents)}`];
  if (order.fulfillment === "entrega") totals.push(`Taxa de entrega: ${order.delivery_fee_cents ? money(order.delivery_fee_cents) : "Grátis"}`);

  const { address } = order;
  const receive = address
    ? ["📍 *ENTREGA*", "", "Modalidade: Delivery", `Endereço: ${address.street}, nº ${address.number} – ${address.district}`, ...(address.complement ? [`Referência: ${address.complement}`] : [])]
    : ["📍 *RETIRADA*", "", "Modalidade: Retirada na loja", `Local: ${brand.address}`];

  const payment = ["💳 *PAGAMENTO*", "", `Forma de pagamento: ${paymentLabel[order.payment_method]}`];
  if (order.change_for_cents) payment.push(`Troco para: ${money(order.change_for_cents)}`);

  const customer = ["👤 *DADOS DO CLIENTE*", "", `Nome: ${order.customer_name}`, `Telefone: ${phoneMask(order.customer_phone)}`, "", ...receive, "", ...payment];
  if (order.notes) customer.push("", "📝 *OBSERVAÇÕES*", "", order.notes);

  return [
    `🍽️ *PEDIDO #${order.number} | ${brand.name.toUpperCase()}*`,
    ["🛒 *RESUMO DO PEDIDO*", ...items].join("\n\n"),
    ["💰 *RESUMO FINANCEIRO*", "", ...totals, "", `*TOTAL: ${money(order.total_cents)}*`].join("\n"),
    customer.join("\n"),
    `Obrigado por escolher ${brand.name}! ❤️`,
  ].join(`\n\n${RULE}\n\n`);
}

/** Só dígitos, com DDI 55. Vazio = número ainda não configurado no painel. */
export const whatsappLink = (number: string, message: string) =>
  number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null;

/** Parabéns. O mimo fica de fora: a loja escreve na conversa o que quer oferecer. */
export const birthdayMessage = (name: string) =>
  `Oi, ${name.split(" ")[0]}! Aqui é da ${brand.name}. Hoje é o seu dia e a gente não podia deixar passar: feliz aniversário! 🎉`;

/** Mensagem que a loja manda para o cliente quando o status muda. */
export function statusMessage(order: Order, status: OrderStatus): string {
  const first = order.customer_name.split(" ")[0];
  const texts: Record<OrderStatus, string> = {
    recebido: "recebemos seu pedido e já vamos começar.",
    em_preparo: "seu pedido está sendo preparado.",
    pronto: order.fulfillment === "retirada" ? "seu pedido está pronto para retirada." : "seu pedido está pronto e sai para entrega em instantes.",
    saiu_para_entrega: "seu pedido saiu para entrega.",
    concluido: "seu pedido foi concluído. Obrigado pela preferência!",
    cancelado: "seu pedido foi cancelado. Fale com a gente por aqui se precisar.",
  };
  return `Oi, ${first}! Aqui é da ${brand.name}. Sobre o pedido #${order.number} (${plural(order.items.length, "item", "itens")}): ${texts[status]}`;
}
