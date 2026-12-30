import { describe, expect, it } from "vitest";
import seed from "@/data/cardapio.json";
import { isPhone, normalize, parseMoney, phoneMask, slugify } from "@/lib/format";
import { contrast, inkFor, readableTone } from "@/lib/tone";
import { orderMessage, whatsappLink } from "@/lib/whatsapp";
import { priceCart } from "@/store/cart";
import type { Addon, Order, Product } from "@/types";

const product = (p: Partial<Product>): Product => ({ id: "p1", category_id: "c", name: "Burger", short_description: "", description: "", price_cents: 3490, image_url: null, image_tone: "#482316", available: true, featured: false, sort: 0, addon_ids: ["a1"], ...p });
const addon: Addon = { id: "a1", name: "Queijo", price_cents: 650, active: true, sort: 0 };
const line = (l: object) => ({ key: "k", productId: "p1", addonIds: ["a1"], notes: "", quantity: 2, ...l });

describe("sacola", () => {
  it("soma adicionais por unidade", () => {
    expect(priceCart([line({})], { products: [product({})], addons: [addon] })).toMatchObject({ count: 2, subtotalCents: 8280, hasUnavailable: false });
  });
  it("não cobra item indisponível e sinaliza", () => {
    expect(priceCart([line({})], { products: [product({ available: false })], addons: [addon] })).toMatchObject({ count: 0, subtotalCents: 0, hasUnavailable: true });
  });
  it("ignora produto excluído e adicional que não é do produto", () => {
    expect(priceCart([line({ productId: "x" })], { products: [product({})], addons: [addon] }).lines).toHaveLength(0);
    expect(priceCart([line({})], { products: [product({ addon_ids: [] })], addons: [addon] }).subtotalCents).toBe(6980);
  });
});

describe("textos e valores", () => {
  it.each([["34,90", 3490], ["1.234,50", 123450], ["34.90", 3490], ["R$ 5", 500], ["0", 0], ["abc", null], ["", null], ["-5", null]])("parseMoney(%s)", (text, cents) => expect(parseMoney(text)).toBe(cents));
  it("telefone", () => {
    expect(phoneMask("75999990000")).toBe("(75) 99999-0000");
    expect(phoneMask("7536210000")).toBe("(75) 3621-0000");
    expect(isPhone("(75) 99999-0000")).toBe(true);
    expect(isPhone("99999-0000")).toBe(false);
  });
  it("busca sem acento", () => expect(normalize("Refeição")).toContain(normalize("REFEICAO")));
  it("slug", () => expect(slugify("Açaí & Sucos")).toBe("acai-sucos"));
});

describe("WhatsApp", () => {
  const order: Order = {
    id: "1", number: 105, customer_name: "Ana", customer_phone: "75999990000", fulfillment: "entrega", address: { street: "Rua A", number: "1", district: "Centro", complement: "casa 2" },
    payment_method: "dinheiro", change_for_cents: 10000, notes: "", subtotal_cents: 8280, delivery_fee_cents: 600, total_cents: 8880, status: "recebido", created_at: "",
    items: [{ id: "i", product_id: "p1", product_name: "Burger & Cia", unit_price_cents: 3490, addons: [{ name: "Queijo", price_cents: 650 }], quantity: 2, notes: "sem cebola", line_total_cents: 8280 }],
  };
  it("mensagem traz tudo que a cozinha precisa", () => {
    const text = orderMessage(order);
    for (const part of ["#105", "• 02x Burger & Cia —", "↳ Adicional: Queijo", "↳ Obs.: sem cebola", "Rua A, nº 1 – Centro", "Referência: casa 2", "Troco para:", "*TOTAL:"]) expect(text).toContain(part);
  });
  it("retirada mostra o local e esconde taxa, troco e observações vazias", () => {
    const text = orderMessage({ ...order, fulfillment: "retirada", address: null, change_for_cents: null, notes: "" });
    expect(text).toContain("Retirada na loja");
    for (const part of ["Taxa de entrega", "Troco", "OBSERVAÇÕES", "Referência"]) expect(text).not.toContain(part);
  });
  it("link só existe com número configurado", () => {
    expect(whatsappLink("", "oi")).toBeNull();
    expect(whatsappLink("5575999990000", "a & b\nc")).toBe("https://wa.me/5575999990000?text=a%20%26%20b%0Ac");
  });
});

describe("cor dos cards", () => {
  it("todo tom do cardápio tem contraste de leitura", () => {
    for (const tone of Object.values(seed.tones)) expect(contrast(tone, inkFor(tone))).toBeGreaterThanOrEqual(4.5);
  });
  it("corrige qualquer cor de foto enviada", () => {
    for (const tone of ["#808080", "#b87543", "#ff0000", "#00ff88", "#ffffff", "#000000"]) {
      const fixed = readableTone(tone);
      expect(contrast(fixed, inkFor(fixed))).toBeGreaterThanOrEqual(5);
    }
  });
});
