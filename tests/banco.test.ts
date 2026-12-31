// Roda as migrações num Postgres de verdade (PGlite, em memória) e confere as regras de segurança.
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

const sql = (file: string) => readFileSync(new URL(`../supabase/${file}`, import.meta.url), "utf8");
const ADMIN = "aaaaaaaa-0000-4000-8000-000000000001";
const OUTRO = "aaaaaaaa-0000-4000-8000-000000000002";
const BURGER = "00000000-0000-4000-8000-300000000001"; // R$ 34,90
const EMPADA = "00000000-0000-4000-8000-300000000009"; // indisponível
const UMBUZADA = "00000000-0000-4000-8000-300000000010"; // R$ 14,90, sem adicionais
const QUEIJO = "00000000-0000-4000-8000-200000000001"; // R$ 6,50
let db: PGlite;
let audit: { item: string; resultado: string }[];

/** O mínimo do que o Supabase já traz pronto. */
const supabaseStub = `
  create role anon nologin; create role authenticated nologin;
  create schema auth; create schema storage;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  grant usage on schema auth, storage, public to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  grant select, insert, update, delete on storage.objects to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
`;

async function as<T>(role: "anon" | "authenticated", uid: string, run: () => Promise<T>): Promise<T> {
  await db.exec(`select set_config('app.uid', '${uid}', false); set role ${role};`);
  try { return await run(); } finally { await db.exec("reset role; select set_config('app.uid', '', false);"); }
}
const visitor = <T,>(run: () => Promise<T>) => as("anon", "", run);
const admin = <T,>(run: () => Promise<T>) => as("authenticated", ADMIN, run);
const stranger = <T,>(run: () => Promise<T>) => as("authenticated", OUTRO, run);
const affected = async (q: string) => (await db.query(q)).affectedRows;

const base = () => ({
  client_token: crypto.randomUUID(), name: "Ana", phone: "(75) 99999-0000", fulfillment: "retirada", address: null as unknown,
  payment_method: "pix", change_for_cents: null as number | null, notes: "", items: [{ product_id: BURGER, quantity: 2, notes: "", addon_ids: [QUEIJO] }] as object[],
});
const order = async (payload: object) => (await db.query<{ r: any }>("select public.create_order($1::jsonb) as r", [JSON.stringify(payload)])).rows[0]!.r;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(supabaseStub);
  await db.exec(sql("migrations/0001_estrutura.sql"));
  await db.exec(sql("migrations/0002_seguranca.sql"));
  await db.exec(sql("seed.sql"));
  // A atualização entra num banco que já tem cliente e pedido, como o da loja.
  await db.query("select public.create_order($1::jsonb)", [JSON.stringify(base())]);
  await db.exec(sql("migrations/0003_aniversarios.sql"));
  audit = (await db.exec(sql("migrations/0004_protecao.sql"))).at(-1)!.rows as typeof audit;
  await db.exec(`insert into auth.users values ('${ADMIN}', 'admin@x'), ('${OUTRO}', 'outro@x'); insert into public.admin_users (user_id, name) values ('${ADMIN}', 'Admin');`);
});
beforeEach(() => db.exec("delete from public.orders; delete from public.customers; delete from private.order_hits;"));

describe("visitante", () => {
  it("lê o cardápio completo", async () => {
    const r = await visitor(() => db.query("select * from public.products"));
    expect(r.rows).toHaveLength(16);
  });
  it.each(["orders", "order_items", "customers", "admin_users"])("não lê %s", async (table) => {
    await expect(visitor(() => db.query(`select * from public.${table}`))).rejects.toThrow(/permission denied/);
  });
  it.each([
    "update public.products set price_cents = 1", "delete from public.products", "insert into public.categories (name, slug) values ('Teste', 'teste')",
    "update public.store_settings set whatsapp_number = '5511999999999'", "insert into public.addons (name, price_cents) values ('Teste', 0)",
    "insert into public.orders (client_token, customer_name, customer_phone, fulfillment, payment_method, subtotal_cents, total_cents) values (gen_random_uuid(), 'x', '7599', 'retirada', 'pix', 1, 1)",
  ])("não escreve direto: %s", async (q) => {
    await expect(visitor(() => db.query(q))).rejects.toThrow(/permission denied/);
  });
  it("não chama as funções internas", async () => {
    await expect(visitor(() => db.query("select public.order_receipt(gen_random_uuid())"))).rejects.toThrow(/permission denied/);
    await expect(visitor(() => db.query("select public.set_product_addons(gen_random_uuid(), '{}')"))).rejects.toThrow(/permission denied/);
  });
  it("não envia fotos", async () => {
    await expect(visitor(() => db.query("insert into storage.objects (bucket_id, name) values ('produtos', 'x.webp')"))).rejects.toThrow(/row-level security/);
  });
  it("não vê categoria oculta nem os produtos dela", async () => {
    await db.exec("update public.categories set active = false where slug = 'combos'");
    try {
      expect((await visitor(() => db.query("select * from public.products"))).rows).toHaveLength(14);
      expect((await visitor(() => db.query("select * from public.categories"))).rows).toHaveLength(5);
    } finally { await db.exec("update public.categories set active = true"); }
  });
});

describe("conta logada que não é administradora", () => {
  it("não altera nada nem lê pedidos", async () => {
    await visitor(() => order(base()));
    expect(await stranger(() => affected("update public.products set price_cents = 1"))).toBe(0);
    expect(await stranger(() => affected("update public.orders set status = 'cancelado'"))).toBe(0);
    expect((await stranger(() => db.query("select * from public.orders"))).rows).toHaveLength(0);
    expect((await stranger(() => db.query("select * from public.customers"))).rows).toHaveLength(0);
    await expect(stranger(() => db.query("insert into public.categories (name, slug) values ('Teste', 'teste')"))).rejects.toThrow(/row-level security/);
  });
  it("não vira administradora sozinha", async () => {
    await expect(stranger(() => db.query(`insert into public.admin_users (user_id, name) values ('${OUTRO}', 'x')`))).rejects.toThrow(/permission denied/);
  });
});

describe("administrador", () => {
  it("edita produto e vincula adicionais", async () => {
    expect(await admin(() => affected(`update public.products set description = 'novo' where id = '${BURGER}'`))).toBe(1);
    await admin(() => db.query(`select public.set_product_addons('${UMBUZADA}', array['${QUEIJO}']::uuid[])`));
    expect((await db.query(`select * from public.product_addons where product_id = '${UMBUZADA}'`)).rows).toHaveLength(1);
    await admin(() => db.query(`select public.set_product_addons('${UMBUZADA}', '{}')`));
  });
  it("muda o status, mas não o valor do pedido", async () => {
    await visitor(() => order(base()));
    expect(await admin(() => affected("update public.orders set status = 'em_preparo'"))).toBe(1);
    await expect(admin(() => db.query("update public.orders set total_cents = 1"))).rejects.toThrow(/permission denied/);
  });
  it("não exclui categoria com produtos", async () => {
    await expect(admin(() => db.query("delete from public.categories where slug = 'lanches'"))).rejects.toThrow(/foreign key/);
  });
  it("perde o acesso quando é desativado", async () => {
    await db.exec("update public.admin_users set active = false");
    try { expect(await admin(() => affected("update public.products set price_cents = 1"))).toBe(0); } finally { await db.exec("update public.admin_users set active = true"); }
  });
});

describe("create_order", () => {
  it("calcula com os preços do banco e ignora valores enviados", async () => {
    const r = await visitor(() => order({ ...base(), total_cents: 1, items: [{ product_id: BURGER, quantity: 2, addon_ids: [QUEIJO], unit_price_cents: 1 }] }));
    expect(r).toMatchObject({ subtotal_cents: 8280, delivery_fee_cents: 0, total_cents: 8280, status: "recebido", customer_phone: "75999990000" });
    expect(r.items[0]).toMatchObject({ product_name: "Burger da Casa", quantity: 2, line_total_cents: 8280, addons: [{ name: "Queijo coalho grelhado", price_cents: 650 }] });
    expect(r).not.toHaveProperty("client_token");
  });
  it("cobra a entrega e guarda o endereço", async () => {
    const r = await visitor(() => order({ ...base(), fulfillment: "entrega", address: { street: "Rua A", number: "1", district: "Centro" } }));
    expect(r.total_cents).toBe(8280 + 600);
    expect(r.address).toMatchObject({ street: "Rua A", complement: "" });
  });
  it("reenviar o mesmo pedido não duplica", async () => {
    const p = base();
    const [a, b] = [await visitor(() => order(p)), await visitor(() => order(p))];
    expect(b.number).toBe(a.number);
    expect((await db.query("select * from public.orders")).rows).toHaveLength(1);
  });
  it.each<[string, (p: ReturnType<typeof base>) => object, RegExp]>([
    ["sem endereço na entrega", (p) => ({ ...p, fulfillment: "entrega" }), /endereço/],
    ["produto indisponível", (p) => ({ ...p, items: [{ product_id: EMPADA, quantity: 2, addon_ids: [] }] }), /Empada de Camarão está indisponível/],
    ["adicional de outro produto", (p) => ({ ...p, items: [{ product_id: UMBUZADA, quantity: 2, addon_ids: [QUEIJO] }] }), /adicional/],
    ["quantidade negativa", (p) => ({ ...p, items: [{ product_id: BURGER, quantity: -3, addon_ids: [] }] }), /Quantidade/],
    ["abaixo do mínimo", (p) => ({ ...p, items: [{ product_id: UMBUZADA, quantity: 1, addon_ids: [] }] }), /mínimo/],
    ["sacola vazia", (p) => ({ ...p, items: [] }), /vazia/],
    ["telefone inválido", (p) => ({ ...p, phone: "123" }), /telefone/],
    ["troco menor que o total", (p) => ({ ...p, payment_method: "dinheiro", change_for_cents: 100 }), /troco/],
  ])("recusa %s", async (_, change, message) => {
    await expect(visitor(() => order(change(base())))).rejects.toThrow(message);
  });
  it("recusa com a loja fechada", async () => {
    await db.exec("update public.store_settings set accepting_orders = false");
    try { await expect(visitor(() => order(base()))).rejects.toThrow(/recebendo pedidos/); } finally { await db.exec("update public.store_settings set accepting_orders = true"); }
  });
  it("freia pedidos em série do mesmo telefone", async () => {
    for (let i = 0; i < 5; i++) await visitor(() => order(base()));
    await expect(visitor(() => order(base()))).rejects.toThrow(/Muitos pedidos/);
  });
  it("excluir o produto preserva o pedido antigo", async () => {
    await visitor(() => order(base()));
    await db.exec("begin");
    await db.exec(`delete from public.products where id = '${BURGER}'`);
    const { rows } = await db.query<{ product_name: string; product_id: null }>("select product_name, product_id from public.order_items");
    await db.exec("rollback");
    expect(rows[0]).toEqual({ product_name: "Burger da Casa", product_id: null });
  });
});

describe("aniversário", () => {
  const save = (token: string, date: string) => db.query("select public.save_birthday($1, $2)", [token, date]);
  const birth = async () => (await db.query<any>("select birth_date::text as d, birth_md as md from public.customers")).rows[0];
  it("cliente informa uma vez e a data não é trocada depois", async () => {
    const p = base();
    await visitor(() => order(p));
    await visitor(() => save(p.client_token, "1998-12-25"));
    expect(await birth()).toEqual({ d: "1998-12-25", md: 1225 });
    const again = base();
    await visitor(() => order(again));
    await visitor(() => save(again.client_token, "2000-01-01"));
    expect((await birth()).d).toBe("1998-12-25");
  });
  it("código de pedido desconhecido ou antigo não grava nada", async () => {
    const p = base();
    await visitor(() => order(p));
    await visitor(() => save(crypto.randomUUID(), "1998-12-25"));
    await db.exec("update public.orders set created_at = now() - interval '2 hours'");
    await visitor(() => save(p.client_token, "1998-12-25"));
    expect((await birth()).d).toBeNull();
  });
  it.each(["1800-01-01", "2999-01-01"])("recusa a data %s", async (d) => {
    await expect(visitor(() => save(crypto.randomUUID(), d))).rejects.toThrow(/data de nascimento/);
  });
  it("só o administrador lê e corrige, e o telefone não muda", async () => {
    await visitor(() => order(base()));
    const change = "update public.customers set birth_date = '1990-02-28', birthday_greeted_year = 2026";
    await expect(visitor(() => db.query(change))).rejects.toThrow(/permission denied/);
    await expect(visitor(() => db.query("select birth_date from public.customers"))).rejects.toThrow(/permission denied/);
    expect(await stranger(() => affected(change))).toBe(0);
    expect(await admin(() => affected(change))).toBe(1);
    await expect(admin(() => db.query("update public.customers set phone = '75911112222'"))).rejects.toThrow(/permission denied/);
  });
});

describe("proteção", () => {
  const from = (ip: string) => db.query("select set_config('request.headers', $1, false)", [JSON.stringify({ "x-forwarded-for": `${ip}, 10.0.0.1` })]);
  it("a conferência aponta tudo OK", () => {
    expect(audit.filter((a) => a.resultado !== "OK").map((a) => a.item)).toEqual(["Administradores ativos (esperado: 1)"]); // só a contagem, que não é OK/REVER
  });
  it("trocar de telefone não fura o limite, e outra conexão continua pedindo", async () => {
    const go = (i: number) => visitor(() => order({ ...base(), phone: `7590000${String(i).padStart(4, "0")}` }));
    await from("200.1.1.1");
    for (let i = 0; i < 15; i++) await go(i);
    await expect(go(99)).rejects.toThrow(/desta conexão/);
    await from("200.2.2.2");
    await go(100);
    await db.query("select set_config('request.headers', '', false)");
  });
  it("teto geral por 10 minutos", async () => {
    await db.exec("alter table public.orders disable trigger orders_limit; insert into public.orders (client_token, customer_name, customer_phone, fulfillment, payment_method, subtotal_cents, total_cents) select gen_random_uuid(), 'x', '7599', 'retirada', 'pix', 1, 1 from generate_series(1, 100); alter table public.orders enable trigger orders_limit;");
    await expect(visitor(() => order(base()))).rejects.toThrow(/muitos pedidos agora/);
  });
  it("ninguém de fora enxerga o controle interno", async () => {
    for (const who of [visitor, stranger, admin]) await expect(who(() => db.query("select * from private.order_hits"))).rejects.toThrow(/permission denied/);
  });
  it("tabela nova nasce fechada", async () => {
    await db.exec("create table public.nova (id int); create function public.nova_f() returns int language sql as 'select 1';");
    try {
      await expect(visitor(() => db.query("select * from public.nova"))).rejects.toThrow(/permission denied/);
      await expect(stranger(() => db.query("select * from public.nova"))).rejects.toThrow(/permission denied/);
      await expect(visitor(() => db.query("select public.nova_f()"))).rejects.toThrow(/permission denied/);
    } finally { await db.exec("drop table public.nova; drop function public.nova_f();"); }
  });
  it.each(["admin_users", "customers", "orders", "order_items", "store_settings", "products"])("conta comum não grava em %s", async (t) => {
    expect(await stranger(() => affected(`delete from public.${t}`)).catch((e) => String(e))).toSatisfy((r: unknown) => r === 0 || /permission denied/.test(String(r)));
  });
});
