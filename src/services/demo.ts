import seed from "@/data/cardapio.json";
import { birthMd } from "@/lib/birthday";
import { digits, normalize } from "@/lib/format";
import { safeStorage } from "@/lib/storage";
import type { Catalog, Customer, Order, OrderItem, OrderStatus } from "@/types";
import type { AdminSession, DataService } from "./types";

// Demonstração: mesmo comportamento do servidor, com tudo guardado no navegador de quem abre.
const KEY = "nordestina:demo:v3";
const SESSION = "nordestina:demo:admin";
interface State { catalog: Catalog; orders: Order[]; customers: Customer[]; nextNumber: number; tokens: Record<string, string> }

const uid = (kind: number, i: number) => `00000000-0000-4000-8000-${kind}${String(i + 1).padStart(11, "0")}`;
const wait = (ms = 220) => new Promise((r) => setTimeout(r, ms));

function initialCatalog(): Catalog {
  const categoryId = (slug: string) => uid(1, seed.categories.findIndex((c) => c.slug === slug));
  const addonId = (slug: string) => uid(2, seed.addons.findIndex((a) => a.slug === slug));
  const tones = seed.tones as Record<string, string>;
  return {
    categories: seed.categories.map((c, i) => ({ ...c, id: uid(1, i), sort: i, active: true })),
    addons: seed.addons.map((a, i) => ({ id: uid(2, i), name: a.name, price_cents: a.price_cents, active: true, sort: i })),
    products: seed.products.map((p, i) => ({
      id: uid(3, i), category_id: categoryId(p.category), name: p.name, short_description: p.short, description: p.description,
      price_cents: p.price_cents, image_url: `/images/${p.slug}.webp`, image_tone: tones[p.slug]!, available: !("available" in p) || p.available !== false,
      featured: p.featured, sort: i, addon_ids: p.addons.map(addonId),
    })),
    settings: {
      whatsapp_number: seed.settings.whatsapp_number, opening_hours: "", accepting_orders: true, preview_mode: true, delivery_enabled: true, pickup_enabled: true,
      delivery_fee_cents: seed.settings.delivery_fee_cents, min_order_cents: seed.settings.min_order_cents,
    },
  };
}

/** Pedidos de exemplo para o painel não abrir vazio. Telefones são fictícios. */
function initialOrders(catalog: Catalog): Order[] {
  const make = (number: number, minutes: number, status: OrderStatus, customer_name: string, entrega: boolean, lines: [number, number, number[]][], notes = ""): Order => {
    const items: OrderItem[] = lines.map(([index, quantity, extra], i) => {
      const p = catalog.products[index]!;
      const addons = extra.map((a) => ({ name: catalog.addons[a]!.name, price_cents: catalog.addons[a]!.price_cents }));
      const unit = p.price_cents + addons.reduce((s, a) => s + a.price_cents, 0);
      return { id: `${number}-${i}`, product_id: p.id, product_name: p.name, unit_price_cents: p.price_cents, addons, quantity, notes: "", line_total_cents: unit * quantity };
    });
    const subtotal = items.reduce((s, i) => s + i.line_total_cents, 0);
    const fee = entrega ? catalog.settings.delivery_fee_cents : 0;
    return {
      id: uid(4, number), number, customer_name, customer_phone: `759000000${String(number).slice(-2)}`, fulfillment: entrega ? "entrega" : "retirada",
      address: entrega ? { street: "Rua de Exemplo", number: String(number), district: "Centro", complement: "" } : null,
      payment_method: entrega ? "pix" : "credito", change_for_cents: null, notes, subtotal_cents: subtotal, delivery_fee_cents: fee,
      total_cents: subtotal + fee, status, created_at: new Date(Date.now() - minutes * 60_000).toISOString(), items,
    };
  };
  return [
    make(104, 3, "recebido", "Cliente Exemplo A", true, [[0, 2, [0, 2]], [11, 2, []]], "Interfone quebrado, ligar ao chegar."),
    make(103, 14, "em_preparo", "Cliente Exemplo B", false, [[3, 1, []], [9, 1, []]]),
    make(102, 27, "saiu_para_entrega", "Cliente Exemplo C", true, [[14, 2, [5]]]),
    make(101, 52, "concluido", "Cliente Exemplo D", false, [[6, 4, []], [10, 2, []]]),
  ];
}

/** Clientes fictícios, com aniversário hoje e nos próximos dias. */
function initialCustomers(): Customer[] {
  const birth = (days: number, year: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return `${year}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const days: [string, string | null][] = [["A", birth(0, 1996)], ["B", birth(0, 1988)], ["C", birth(3, 2000)], ["D", null]];
  return days.map(([letter, birth_date], i) => ({ id: uid(5, i), name: `Cliente Exemplo ${letter}`, phone: `7590000000${4 - i}`, birth_date, birthday_greeted_year: null }));
}

export function createDemoService(): DataService {
  let state: State;
  try {
    state = JSON.parse(safeStorage.getItem(KEY) ?? "null") ?? fresh();
  } catch {
    state = fresh();
  }
  function fresh(): State {
    const catalog = initialCatalog();
    return { catalog, orders: initialOrders(catalog), customers: initialCustomers(), nextNumber: 200 + Math.floor(Math.random() * 700), tokens: {} };
  }
  const watchers = new Set<(kind: "novo" | "mudou") => void>();
  const save = () => safeStorage.setItem(KEY, JSON.stringify(state));
  const copy = <T,>(value: T): T => structuredClone(value);
  const session = (): AdminSession | null => (safeStorage.getItem(SESSION) ? { name: "Administrador", email: "demo@anordestina" } : null);

  function upsert<T extends { id: string; sort: number }>(list: T[], input: Omit<T, "id"> & { id?: string }) {
    const at = list.findIndex((x) => x.id === input.id);
    if (at >= 0) list[at] = { ...list[at]!, ...input } as T;
    else list.push({ ...input, id: crypto.randomUUID() } as unknown as T);
    list.sort((a, b) => a.sort - b.sort);
    save();
  }

  return {
    async getCatalog() {
      await wait();
      return copy(state.catalog);
    },

    // Repete as regras da função create_order do banco.
    async createOrder(input) {
      await wait(500);
      const done = state.orders.find((o) => o.id === state.tokens[input.client_token]);
      if (done) return copy(done);
      const { settings, products, addons } = state.catalog;
      if (!settings.accepting_orders) throw new Error("Não estamos recebendo pedidos agora.");
      const items = input.items.map((line): OrderItem => {
        const p = products.find((x) => x.id === line.product_id);
        if (!p) throw new Error("Um item da sacola saiu do cardápio. Remova e tente de novo.");
        if (!p.available) throw new Error(`${p.name} está indisponível agora. Remova da sacola para continuar.`);
        const chosen = addons.filter((a) => a.active && line.addon_ids.includes(a.id) && p.addon_ids.includes(a.id));
        const unit = p.price_cents + chosen.reduce((s, a) => s + a.price_cents, 0);
        return {
          id: crypto.randomUUID(), product_id: p.id, product_name: p.name, unit_price_cents: p.price_cents,
          addons: chosen.map(({ name, price_cents }) => ({ name, price_cents })), quantity: line.quantity, notes: line.notes, line_total_cents: unit * line.quantity,
        };
      });
      const subtotal = items.reduce((s, i) => s + i.line_total_cents, 0);
      if (subtotal < settings.min_order_cents) throw new Error("O pedido não atingiu o valor mínimo.");
      const fee = input.fulfillment === "entrega" ? settings.delivery_fee_cents : 0;
      const { client_token, items: _, name, phone, ...rest } = input;
      const order: Order = {
        ...rest, customer_name: name, customer_phone: phone, id: crypto.randomUUID(), number: state.nextNumber++, subtotal_cents: subtotal, delivery_fee_cents: fee,
        total_cents: subtotal + fee, status: "recebido", created_at: new Date().toISOString(), items,
      };
      state.orders.unshift(order);
      state.tokens[client_token] = order.id;
      if (!state.customers.some((c) => c.phone === phone)) state.customers.unshift({ id: crypto.randomUUID(), name, phone, birth_date: null, birthday_greeted_year: null });
      save();
      watchers.forEach((w) => w("novo"));
      return copy(order);
    },

    async saveBirthday(clientToken, birthDate) {
      const phone = state.orders.find((o) => o.id === state.tokens[clientToken])?.customer_phone;
      const customer = state.customers.find((c) => c.phone === phone);
      if (customer) customer.birth_date ??= birthDate;
      save();
    },

    async getSession() {
      return session();
    },
    async signIn() {
      await wait();
      safeStorage.setItem(SESSION, "1");
      return session()!;
    },
    async signOut() {
      safeStorage.removeItem(SESSION);
    },

    async listOrders() {
      await wait();
      return copy(state.orders);
    },
    async updateOrderStatus(id, status) {
      await wait(120);
      state.orders.find((o) => o.id === id)!.status = status;
      save();
    },
    watchOrders(onChange) {
      watchers.add(onChange);
      return () => void watchers.delete(onChange);
    },

    async listBirthdays(mds) {
      await wait(120);
      return copy(state.customers.filter((c) => c.birth_date && mds.includes(birthMd(c.birth_date))));
    },
    async listCustomers(query) {
      await wait(120);
      const text = normalize(query), phone = digits(query);
      return copy(state.customers.filter((c) => normalize(c.name).includes(text) || (phone && c.phone.includes(phone))).slice(0, 50));
    },
    async saveCustomer(input) {
      await wait();
      Object.assign(state.customers.find((c) => c.id === input.id)!, input);
      save();
    },
    async markGreeted(id, year) {
      state.customers.find((c) => c.id === id)!.birthday_greeted_year = year;
      save();
    },

    async saveProduct(input) {
      await wait();
      upsert(state.catalog.products, input);
    },
    async deleteProduct(id) {
      await wait();
      state.catalog.products = state.catalog.products.filter((p) => p.id !== id);
      save();
    },
    uploadPhoto: (photo) =>
      new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error("Não foi possível ler a foto."));
        reader.readAsDataURL(photo);
      }),
    async saveCategory(input) {
      await wait();
      if (state.catalog.categories.some((c) => c.slug === input.slug && c.id !== input.id)) throw new Error("Já existe um item com este nome.");
      upsert(state.catalog.categories, input);
    },
    async deleteCategory(id) {
      await wait();
      if (state.catalog.products.some((p) => p.category_id === id)) throw new Error("Há produtos ligados a este item. Mova ou exclua os produtos antes.");
      state.catalog.categories = state.catalog.categories.filter((c) => c.id !== id);
      save();
    },
    async saveAddon(input) {
      await wait();
      upsert(state.catalog.addons, input);
    },
    async deleteAddon(id) {
      await wait();
      state.catalog.addons = state.catalog.addons.filter((a) => a.id !== id);
      for (const p of state.catalog.products) p.addon_ids = p.addon_ids.filter((x) => x !== id);
      save();
    },
    async saveSettings(input) {
      await wait();
      state.catalog.settings = { ...input };
      save();
    },
  };
}
