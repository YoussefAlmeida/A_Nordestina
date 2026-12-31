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
  birth: string;
  /** Telefone que já deixou a data: neste aparelho a pergunta não volta. */
  birthSavedFor: string;
}

const empty: CheckoutForm = {
  name: "", phone: "", fulfillment: "entrega", address: { street: "", number: "", district: "", complement: "" }, payment: "", change: "", notes: "", birth: "", birthSavedFor: "",
};

/** Guarda o que o cliente digitou neste aparelho: não se perde ao recarregar e agiliza o próximo pedido. */
export const useCheckoutForm = create<{ form: CheckoutForm; update(patch: Partial<CheckoutForm>): void }>()(
  persist(
    (set) => ({ form: empty, update: (patch) => set((s) => ({ form: { ...s.form, ...patch } })) }),
    { name: "nordestina:cliente:v1", storage: jsonStorage, merge: (saved, now) => ({ ...now, form: { ...now.form, ...(saved as { form?: Partial<CheckoutForm> } | undefined)?.form } }) },
  ),
);
