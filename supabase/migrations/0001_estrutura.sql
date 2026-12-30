-- A Nordestina · estrutura do banco
-- Valores em centavos (int) para nunca haver erro de arredondamento.

create table public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 80),
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 2 and 40),
  slug       text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  icon       text not null default 'prato',
  sort       int  not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.products (
  id                uuid primary key default gen_random_uuid(),
  category_id       uuid not null references public.categories (id) on delete restrict,
  name              text not null check (char_length(name) between 2 and 80),
  short_description text not null default '' check (char_length(short_description) <= 120),
  description       text not null default '' check (char_length(description) <= 800),
  price_cents       int  not null check (price_cents > 0 and price_cents <= 1000000),
  image_url         text,
  image_tone        text not null default '#482316' check (image_tone ~ '^#[0-9a-fA-F]{6}$'),
  available         boolean not null default true,
  featured          boolean not null default false,
  sort              int not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index products_category_idx on public.products (category_id, sort);

create table public.addons (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 2 and 60),
  price_cents int  not null check (price_cents >= 0 and price_cents <= 100000),
  active      boolean not null default true,
  sort        int not null default 0,
  created_at  timestamptz not null default now()
);

create table public.product_addons (
  product_id uuid not null references public.products (id) on delete cascade,
  addon_id   uuid not null references public.addons (id) on delete cascade,
  primary key (product_id, addon_id)
);
create index product_addons_addon_idx on public.product_addons (addon_id);

create table public.customers (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  phone         text not null unique check (phone ~ '^[0-9]{10,11}$'),
  created_at    timestamptz not null default now(),
  last_order_at timestamptz not null default now()
);

create type public.order_status as enum
  ('recebido', 'em_preparo', 'pronto', 'saiu_para_entrega', 'concluido', 'cancelado');
create type public.fulfillment_type as enum ('entrega', 'retirada');
create type public.payment_type as enum ('pix', 'credito', 'debito', 'dinheiro');

create table public.orders (
  id                 uuid primary key default gen_random_uuid(),
  number             bigint generated always as identity (start with 101),
  client_token       uuid not null unique, -- evita pedido duplicado em toque duplo ou reenvio
  customer_id        uuid references public.customers (id) on delete set null,
  customer_name      text not null,
  customer_phone     text not null,
  fulfillment        public.fulfillment_type not null,
  address            jsonb,
  payment_method     public.payment_type not null,
  change_for_cents   int,
  notes              text not null default '',
  subtotal_cents     int not null,
  delivery_fee_cents int not null default 0,
  total_cents        int not null,
  status             public.order_status not null default 'recebido',
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  check (fulfillment = 'retirada' or address is not null)
);
create index orders_created_idx on public.orders (created_at desc);
create index orders_phone_idx on public.orders (customer_phone, created_at desc);
create index orders_customer_idx on public.orders (customer_id);

-- Nome e preço são copiados: editar ou excluir um produto não altera pedidos antigos.
create table public.order_items (
  id               uuid primary key default gen_random_uuid(),
  order_id         uuid not null references public.orders (id) on delete cascade,
  product_id       uuid references public.products (id) on delete set null,
  product_name     text not null,
  unit_price_cents int  not null,
  addons           jsonb not null default '[]',
  quantity         int  not null check (quantity between 1 and 50),
  notes            text not null default '',
  line_total_cents int  not null
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);

create table public.store_settings (
  id                 int primary key default 1 check (id = 1),
  whatsapp_number    text not null default '' check (whatsapp_number = '' or whatsapp_number ~ '^55[0-9]{10,11}$'),
  opening_hours      text not null default '' check (char_length(opening_hours) <= 120),
  accepting_orders   boolean not null default true,
  preview_mode       boolean not null default true,
  delivery_enabled   boolean not null default true,
  pickup_enabled     boolean not null default true,
  delivery_fee_cents int not null default 0 check (delivery_fee_cents between 0 and 100000),
  min_order_cents    int not null default 0 check (min_order_cents between 0 and 1000000),
  updated_at         timestamptz not null default now()
);
insert into public.store_settings (id) values (1);

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger products_touch before update on public.products for each row execute function public.touch_updated_at();
create trigger orders_touch before update on public.orders for each row execute function public.touch_updated_at();
create trigger settings_touch before update on public.store_settings for each row execute function public.touch_updated_at();
