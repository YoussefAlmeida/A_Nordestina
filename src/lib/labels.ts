import type { Fulfillment, OrderStatus, PaymentMethod } from "@/types";

export const paymentLabel: Record<PaymentMethod, string> = {
  pix: "Pix",
  credito: "Cartão de crédito",
  debito: "Cartão de débito",
  dinheiro: "Dinheiro",
};

export const fulfillmentLabel: Record<Fulfillment, string> = { entrega: "Entrega", retirada: "Retirada na loja" };

export const statusLabel: Record<OrderStatus, string> = {
  recebido: "Recebido",
  em_preparo: "Em preparo",
  pronto: "Pronto",
  saiu_para_entrega: "Saiu para entrega",
  concluido: "Concluído",
  cancelado: "Cancelado",
};

/** Próximo passo natural do pedido, usado no botão de avançar do painel. */
export function nextStatus(status: OrderStatus, fulfillment: Fulfillment): OrderStatus | null {
  if (status === "recebido") return "em_preparo";
  if (status === "em_preparo") return "pronto";
  if (status === "pronto") return fulfillment === "entrega" ? "saiu_para_entrega" : "concluido";
  if (status === "saiu_para_entrega") return "concluido";
  return null;
}

export const advanceLabel: Record<OrderStatus, string> = {
  recebido: "",
  em_preparo: "Iniciar preparo",
  pronto: "Marcar como pronto",
  saiu_para_entrega: "Saiu para entrega",
  concluido: "Concluir pedido",
  cancelado: "",
};
