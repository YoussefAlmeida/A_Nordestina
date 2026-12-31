export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string;
  sort: number;
  active: boolean;
}

export interface Addon {
  id: string;
  name: string;
  price_cents: number;
  active: boolean;
  sort: number;
}

export interface Product {
  id: string;
  category_id: string;
  name: string;
  short_description: string;
  description: string;
  price_cents: number;
  image_url: string | null;
  /** Cor do fundo da foto; o card inteiro assume esse tom. */
  image_tone: string;
  available: boolean;
  featured: boolean;
  sort: number;
  addon_ids: string[];
}

export interface StoreSettings {
  whatsapp_number: string;
  opening_hours: string;
  accepting_orders: boolean;
  /** Mostra a faixa "versão de apresentação" e pede aos buscadores para não indexar. */
  preview_mode: boolean;
  delivery_enabled: boolean;
  pickup_enabled: boolean;
  delivery_fee_cents: number;
  min_order_cents: number;
}

export interface Catalog {
  categories: Category[];
  products: Product[];
  addons: Addon[];
  settings: StoreSettings;
}

export type Fulfillment = "entrega" | "retirada";
export type PaymentMethod = "pix" | "credito" | "debito" | "dinheiro";
export type OrderStatus = "recebido" | "em_preparo" | "pronto" | "saiu_para_entrega" | "concluido" | "cancelado";

export interface Address {
  street: string;
  number: string;
  district: string;
  complement: string;
}

export interface OrderInput {
  client_token: string;
  name: string;
  phone: string;
  fulfillment: Fulfillment;
  address: Address | null;
  payment_method: PaymentMethod;
  change_for_cents: number | null;
  notes: string;
  items: { product_id: string; quantity: number; notes: string; addon_ids: string[] }[];
}

export interface OrderItem {
  id: string;
  product_id: string | null;
  product_name: string;
  unit_price_cents: number;
  addons: { name: string; price_cents: number }[];
  quantity: number;
  notes: string;
  line_total_cents: number;
}

export interface Order {
  id: string;
  number: number;
  customer_name: string;
  customer_phone: string;
  fulfillment: Fulfillment;
  address: Address | null;
  payment_method: PaymentMethod;
  change_for_cents: number | null;
  notes: string;
  subtotal_cents: number;
  delivery_fee_cents: number;
  total_cents: number;
  status: OrderStatus;
  created_at: string;
  items: OrderItem[];
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  /** AAAA-MM-DD, ou null se o cliente não informou. */
  birth_date: string | null;
  birthday_greeted_year: number | null;
}

export type CustomerInput = Pick<Customer, "id" | "name" | "birth_date">;
export type ProductInput = Omit<Product, "id"> & { id?: string };
export type CategoryInput = Omit<Category, "id"> & { id?: string };
export type AddonInput = Omit<Addon, "id"> & { id?: string };
