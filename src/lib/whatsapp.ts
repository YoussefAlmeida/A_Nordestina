import { brand } from "@/config/brand";
import type { Order, OrderStatus } from "@/types";
import { money, phoneMask, plural } from "./format";
import { fulfillmentLabel, paymentLabel } from "./labels";

export function orderMessage(order: Order): string {
  const lines = [`*Pedido #${order.number} · ${brand.name}*`, ""];

  for (const item of order.items) {
    lines.push(`*${item.quantity}x ${item.product_name}* · ${money(item.line_total_cents)}`);
    for (const addon of item.addons) lines.push(`   + ${addon.name}`);
    if (item.notes) lines.push(`   Obs.: ${item.notes}`);
  }

  lines.push("", `Subtotal: ${money(order.subtotal_cents)}`);
  if (order.fulfillment === "entrega") {
    lines.push(`Entrega: ${order.delivery_fee_cents ? money(order.delivery_fee_cents) : "grátis"}`);
  }
  lines.push(`*Total: ${money(order.total_cents)}*`, "");

  lines.push(`Cliente: ${order.customer_name}`, `Telefone: ${phoneMask(order.customer_phone)}`);
  lines.push(`Recebimento: ${fulfillmentLabel[order.fulfillment]}`);
  if (order.address) {
    const { street, number, district, complement } = order.address;
    lines.push(`Endereço: ${street}, ${number}, ${district}${complement ? ` (${complement})` : ""}`);
  }
  let payment = `Pagamento: ${paymentLabel[order.payment_method]}`;
  if (order.change_for_cents) payment += ` (troco para ${money(order.change_for_cents)})`;
  lines.push(payment);
  if (order.notes) lines.push(`Observações: ${order.notes}`);
  return lines.join("\n");
}

/** Só dígitos, com DDI 55. Vazio = número ainda não configurado no painel. */
export const whatsappLink = (number: string, message: string) =>
  number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null;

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
