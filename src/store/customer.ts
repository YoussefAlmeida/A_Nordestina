import { create } from "zustand";
import { persist } from "zustand/middleware";
import { jsonStorage } from "@/lib/storage";
import type { Address, Fulfillment, PaymentMethod } from "@/types";

export interface CheckoutForm {
  name: string;
  phone: string;
  fulfillment: Fulfillment;
  address: Address;
  payment: PaymentMethod | "";
  change: string;
  notes: string;
}

const empty: CheckoutForm = {
  name: "", phone: "", fulfillment: "entrega", address: { street: "", number: "", district: "", complement: "" }, payment: "", change: "", notes: "",
};

/** Guarda o que o cliente digitou neste aparelho: não se perde ao recarregar e agiliza o próximo pedido. */
export const useCheckoutForm = create<{ form: CheckoutForm; update(patch: Partial<CheckoutForm>): void }>()(
  persist(
    (set) => ({ form: empty, update: (patch) => set((s) => ({ form: { ...s.form, ...patch } })) }),
    { name: "nordestina:cliente:v1", storage: jsonStorage },
  ),
);
