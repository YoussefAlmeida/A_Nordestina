import type { AddonInput, Catalog, CategoryInput, Order, OrderInput, OrderStatus, ProductInput, StoreSettings } from "@/types";

export interface AdminSession {
  name: string;
  email: string;
}

/** Contrato único de dados. As telas não sabem se falam com o Supabase ou com a demonstração. */
export interface DataService {
  getCatalog(): Promise<Catalog>;
  createOrder(input: OrderInput): Promise<Order>;

  getSession(): Promise<AdminSession | null>;
  signIn(email: string, password: string): Promise<AdminSession>;
  signOut(): Promise<void>;

  listOrders(): Promise<Order[]>;
  updateOrderStatus(id: string, status: OrderStatus): Promise<void>;
  /** Avisa quando entra ou muda um pedido. Devolve a função de cancelar. */
  watchOrders(onChange: (kind: "novo" | "mudou") => void): () => void;

  saveProduct(input: ProductInput): Promise<void>;
  deleteProduct(id: string): Promise<void>;
  uploadPhoto(photo: Blob): Promise<string>;
  saveCategory(input: CategoryInput): Promise<void>;
  deleteCategory(id: string): Promise<void>;
  saveAddon(input: AddonInput): Promise<void>;
  deleteAddon(id: string): Promise<void>;
  saveSettings(input: StoreSettings): Promise<void>;
}
