import { createClient, type PostgrestError } from "@supabase/supabase-js";
import type { Address, Catalog, Customer, Order, Product, StoreSettings } from "@/types";
import type { AdminSession, DataService } from "./types";

function fail(error: PostgrestError): never {
  // P0001 = mensagens escritas por nós na função create_order, já em português.
  if (error.code === "P0001") throw new Error(error.message);
  if (error.code === "23503") throw new Error("Há produtos ligados a este item. Mova ou exclua os produtos antes.");
  if (error.code === "23505") throw new Error("Já existe um item com este nome.");
  if (error.code === "42501") throw new Error("Seu acesso não permite esta ação. Entre de novo no painel.");
  if (["42703", "PGRST202", "PGRST204"].includes(error.code)) throw new Error("O banco precisa da atualização de aniversários (arquivo 0003).");
  console.error(error.code, error.message);
  throw new Error("Não foi possível falar com o servidor. Confira a internet e tente de novo.");
}

const customerFields = "id,name,phone,birth_date,birthday_greeted_year";

export function createSupabaseService(config: { url: string; key: string }): DataService {
  const db = createClient(config.url, config.key);

  async function check(query: PromiseLike<{ error: PostgrestError | null }>) {
    const { error } = await query;
    if (error) fail(error);
  }

  /** Update/delete barrado pelas políticas não dá erro, só não afeta linhas. Aqui isso vira aviso. */
  async function mustAffect(query: PromiseLike<{ data: unknown[] | null; error: PostgrestError | null }>) {
    const { data, error } = await query;
    if (error) fail(error);
    if (!data?.length) throw new Error("Nada foi alterado. Entre de novo no painel e repita.");
  }

  async function adminOf(userId: string, email: string): Promise<AdminSession | null> {
    const { data, error } = await db.from("admin_users").select("name").eq("user_id", userId).eq("active", true).maybeSingle();
    if (error) fail(error);
    return data ? { name: data.name as string, email } : null;
  }

  return {
    async getCatalog(): Promise<Catalog> {
      const [categories, products, addons, settings] = await Promise.all([
        db.from("categories").select("id,name,slug,icon,sort,active").order("sort"),
        db.from("products").select("id,category_id,name,short_description,description,price_cents,image_url,image_tone,available,featured,sort,product_addons(addon_id)").order("sort"),
        db.from("addons").select("id,name,price_cents,active,sort").order("sort"),
        db.from("store_settings").select("whatsapp_number,opening_hours,accepting_orders,preview_mode,delivery_enabled,pickup_enabled,delivery_fee_cents,min_order_cents").single(),
      ]);
      for (const r of [categories, products, addons, settings]) if (r.error) fail(r.error);
      return {
        categories: categories.data!,
        products: products.data!.map(({ product_addons, ...p }) => ({ ...p, addon_ids: product_addons.map((l) => l.addon_id) })) as Product[],
        addons: addons.data!,
        settings: settings.data as StoreSettings,
      };
    },

    async createOrder(input) {
      const { data, error } = await db.rpc("create_order", { payload: input });
      if (error) fail(error);
      return data as Order;
    },

    saveBirthday: (clientToken, birthDate) => check(db.rpc("save_birthday", { p_token: clientToken, p_birth_date: birthDate })),

    async getSession() {
      const { data } = await db.auth.getSession();
      const user = data.session?.user;
      return user ? adminOf(user.id, user.email ?? "") : null;
    },

    async signIn(email, password) {
      const { data, error } = await db.auth.signInWithPassword({ email, password });
      if (error) {
        throw new Error(error.status === 400 ? "E-mail ou senha incorretos." : "Não foi possível entrar agora. Tente de novo em instantes.");
      }
      const admin = await adminOf(data.user.id, data.user.email ?? "");
      if (!admin) {
        await db.auth.signOut();
        throw new Error("Esta conta não tem acesso ao painel.");
      }
      return admin;
    },

    async signOut() {
      await db.auth.signOut();
    },

    async listOrders() {
      const { data, error } = await db.from("orders").select("*, items:order_items(*)").order("created_at", { ascending: false }).limit(200);
      if (error) fail(error);
      return data.map((o) => ({ ...o, address: o.address as Address | null })) as Order[];
    },

    updateOrderStatus: (id, status) => mustAffect(db.from("orders").update({ status }).eq("id", id).select("id")),

    watchOrders(onChange) {
      const channel = db
        .channel("pedidos")
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "orders" }, () => onChange("novo"))
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders" }, () => onChange("mudou"))
        .subscribe();
      return () => void db.removeChannel(channel);
    },

    async listBirthdays(mds) {
      const { data, error } = await db.from("customers").select(customerFields).in("birth_md", mds).order("name");
      if (error) fail(error);
      return data as Customer[];
    },

    async listCustomers(query) {
      let request = db.from("customers").select(customerFields).order("last_order_at", { ascending: false }).limit(50);
      // Só letras, números e espaço chegam ao filtro: vírgula e parêntese têm significado especial nele.
      const text = query.replace(/[^\p{L}\p{N} ]/gu, " ").trim();
      const phone = query.replace(/\D/g, "");
      if (text) request = request.or([`name.ilike."%${text}%"`, ...(phone ? [`phone.like."%${phone}%"`] : [])].join(","));
      const { data, error } = await request;
      if (error) fail(error);
      return data as Customer[];
    },

    saveCustomer: ({ id, ...fields }) => mustAffect(db.from("customers").update(fields).eq("id", id).select("id")),
    markGreeted: (id, year) => mustAffect(db.from("customers").update({ birthday_greeted_year: year }).eq("id", id).select("id")),

    async saveProduct({ id, addon_ids, ...fields }) {
      const query = id ? db.from("products").update(fields).eq("id", id) : db.from("products").insert(fields);
      const { data, error } = await query.select("id").maybeSingle();
      if (error) fail(error);
      if (!data) throw new Error("Nada foi alterado. Entre de novo no painel e repita.");
      await check(db.rpc("set_product_addons", { p_product: data.id, p_addons: addon_ids }));
    },

    deleteProduct: (id) => mustAffect(db.from("products").delete().eq("id", id).select("id")),

    async uploadPhoto(photo) {
      const path = `${crypto.randomUUID()}.${photo.type === "image/webp" ? "webp" : "jpg"}`;
      const { error } = await db.storage.from("produtos").upload(path, photo, { contentType: photo.type, cacheControl: "31536000" });
      if (error) throw new Error("A foto não foi enviada. Confira a internet e tente de novo.");
      return db.storage.from("produtos").getPublicUrl(path).data.publicUrl;
    },

    saveCategory: ({ id, ...fields }) =>
      mustAffect((id ? db.from("categories").update(fields).eq("id", id) : db.from("categories").insert(fields)).select("id")),
    deleteCategory: (id) => mustAffect(db.from("categories").delete().eq("id", id).select("id")),
    saveAddon: ({ id, ...fields }) =>
      mustAffect((id ? db.from("addons").update(fields).eq("id", id) : db.from("addons").insert(fields)).select("id")),
    deleteAddon: (id) => mustAffect(db.from("addons").delete().eq("id", id).select("id")),
    saveSettings: (input) => mustAffect(db.from("store_settings").update(input).eq("id", 1).select("id")),
  };
}
