// Gera supabase/seed.sql a partir de src/data/cardapio.json (fonte única do cardápio de demonstração).
import { readFileSync, writeFileSync } from "node:fs";
const d = JSON.parse(readFileSync(new URL("../src/data/cardapio.json", import.meta.url), "utf8"));
const id = (kind, i) => `00000000-0000-4000-8000-${String(kind)}${String(i + 1).padStart(11, "0")}`;
const q = (s) => `'${String(s).replaceAll("'", "''")}'`;
const cat = Object.fromEntries(d.categories.map((c, i) => [c.slug, id(1, i)]));
const add = Object.fromEntries(d.addons.map((a, i) => [a.slug, id(2, i)]));
const rows = (list) => list.map((r) => `  (${r.join(", ")})`).join(",\n");
writeFileSync(new URL("../supabase/seed.sql", import.meta.url), `-- GERADO por "npm run seed:gerar". Produtos e preços FICTÍCIOS, só para demonstração.
insert into public.categories (id, name, slug, icon, sort) values
${rows(d.categories.map((c, i) => [q(cat[c.slug]), q(c.name), q(c.slug), q(c.icon), i]))};

insert into public.addons (id, name, price_cents, sort) values
${rows(d.addons.map((a, i) => [q(add[a.slug]), q(a.name), a.price_cents, i]))};

insert into public.products (id, category_id, name, short_description, description, price_cents, image_url, image_tone, available, featured, sort) values
${rows(d.products.map((p, i) => [q(id(3, i)), q(cat[p.category]), q(p.name), q(p.short), q(p.description), p.price_cents, q(`/images/${p.slug}.webp`), q(d.tones[p.slug]), p.available !== false, p.featured, i]))};

insert into public.product_addons (product_id, addon_id) values
${rows(d.products.flatMap((p, i) => p.addons.map((a) => [q(id(3, i)), q(add[a])])))};

update public.store_settings set whatsapp_number = ${q(d.settings.whatsapp_number)}, preview_mode = true, delivery_fee_cents = ${d.settings.delivery_fee_cents}, min_order_cents = ${d.settings.min_order_cents} where id = 1;
`);
console.log("supabase/seed.sql atualizado");
