-- A Nordestina · segurança
-- Regra geral: o visitante só LÊ o cardápio. Escrever, só administrador.
-- Pedidos entram por uma única porta: a função create_order, que recalcula tudo.

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.admin_users a
    where a.user_id = (select auth.uid()) and a.active
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

alter table public.admin_users    enable row level security;
alter table public.categories     enable row level security;
alter table public.products       enable row level security;
alter table public.addons         enable row level security;
alter table public.product_addons enable row level security;
alter table public.customers      enable row level security;
alter table public.orders         enable row level security;
alter table public.order_items    enable row level security;
alter table public.store_settings enable row level security;

-- Privilégios explícitos: nada depende dos padrões do projeto.
revoke all on all tables in schema public from anon, authenticated;
grant select on public.categories, public.products, public.addons, public.product_addons, public.store_settings to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.addons, public.product_addons to authenticated;
grant update on public.store_settings to authenticated;
grant select on public.customers, public.orders, public.order_items, public.admin_users to authenticated;
-- O administrador muda o status do pedido, mas não altera valores nem itens.
grant update (status) on public.orders to authenticated;

-- Leitura pública do cardápio
create policy "cardapio: ler categorias" on public.categories for select to anon, authenticated using (active or (select public.is_admin()));
create policy "cardapio: ler produtos" on public.products for select to anon, authenticated using (
  (select public.is_admin()) or exists (select 1 from public.categories c where c.id = category_id and c.active));
create policy "cardapio: ler adicionais" on public.addons for select to anon, authenticated using (active or (select public.is_admin()));
create policy "cardapio: ler vinculos" on public.product_addons for select to anon, authenticated using (true);
create policy "cardapio: ler configuracoes" on public.store_settings for select to anon, authenticated using (true);

-- Escrita só para administradores
do $$
declare t text;
begin
  foreach t in array array['categories', 'products', 'addons', 'product_addons'] loop
    execute format('create policy "admin: inserir" on public.%I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format('create policy "admin: editar" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format('create policy "admin: excluir" on public.%I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end $$;
create policy "admin: editar configuracoes" on public.store_settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Dados pessoais e pedidos: só administradores leem
create policy "admin: ler clientes" on public.customers for select to authenticated using ((select public.is_admin()));
create policy "admin: ler pedidos" on public.orders for select to authenticated using ((select public.is_admin()));
create policy "admin: ler itens" on public.order_items for select to authenticated using ((select public.is_admin()));
create policy "admin: mudar status" on public.orders for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin: ler a propria ficha" on public.admin_users for select to authenticated using (user_id = (select auth.uid()));

-- Vincula adicionais a um produto de uma vez só (roda com as permissões de quem chama)
create function public.set_product_addons(p_product uuid, p_addons uuid[]) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.product_addons where product_id = p_product;
  insert into public.product_addons (product_id, addon_id)
    select p_product, a from unnest(p_addons) as a;
end $$;
revoke all on function public.set_product_addons(uuid, uuid[]) from public, anon;
grant execute on function public.set_product_addons(uuid, uuid[]) to authenticated;

-- Porta única de entrada de pedidos.
-- O navegador manda só ids e quantidades; preço, taxa e total saem do banco.
create function public.create_order(payload jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_token    uuid := (payload ->> 'client_token')::uuid;
  v_name     text := btrim(coalesce(payload ->> 'name', ''));
  v_phone    text := regexp_replace(coalesce(payload ->> 'phone', ''), '\D', '', 'g');
  v_type     public.fulfillment_type := (payload ->> 'fulfillment')::public.fulfillment_type;
  v_pay      public.payment_type := (payload ->> 'payment_method')::public.payment_type;
  v_notes    text := left(btrim(coalesce(payload ->> 'notes', '')), 400);
  v_change   int  := (payload ->> 'change_for_cents')::int;
  v_items    jsonb := payload -> 'items';
  v_addr     jsonb;
  v_cfg      public.store_settings;
  v_order    public.orders;
  v_customer uuid;
  v_subtotal int := 0;
  v_fee      int := 0;
  v_item     jsonb;
  v_product  public.products;
  v_ids      uuid[];
  v_addons   jsonb;
  v_extra    int;
  v_found    int;
  v_qty      int;
  v_lines    jsonb := '[]';
begin
  if v_token is null then raise exception 'Pedido sem identificação. Atualize a página e tente de novo.'; end if;

  -- Mesmo envio repetido devolve o pedido já criado.
  select * into v_order from public.orders where client_token = v_token;
  if found then return public.order_receipt(v_order.id); end if;

  select * into v_cfg from public.store_settings where id = 1;
  if not v_cfg.accepting_orders then raise exception 'Não estamos recebendo pedidos agora.'; end if;
  if char_length(v_name) not between 2 and 80 then raise exception 'Informe seu nome.'; end if;
  if v_phone !~ '^[1-9][0-9]{9,10}$' then raise exception 'Informe um telefone com DDD.'; end if;
  if v_type is null or v_pay is null then raise exception 'Escolha entrega ou retirada e a forma de pagamento.'; end if;
  if v_type = 'entrega' and not v_cfg.delivery_enabled then raise exception 'A entrega está indisponível agora.'; end if;
  if v_type = 'retirada' and not v_cfg.pickup_enabled then raise exception 'A retirada está indisponível agora.'; end if;
  if jsonb_typeof(v_items) is distinct from 'array' or jsonb_array_length(v_items) not between 1 and 40 then
    raise exception 'Sua sacola está vazia.';
  end if;

  if (select count(*) from public.orders where customer_phone = v_phone and created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'Muitos pedidos seguidos com este telefone. Aguarde alguns minutos.';
  end if;

  if v_type = 'entrega' then
    v_addr := jsonb_build_object(
      'street',     left(btrim(coalesce(payload #>> '{address,street}', '')), 120),
      'number',     left(btrim(coalesce(payload #>> '{address,number}', '')), 20),
      'district',   left(btrim(coalesce(payload #>> '{address,district}', '')), 80),
      'complement', left(btrim(coalesce(payload #>> '{address,complement}', '')), 120));
    if v_addr ->> 'street' = '' or v_addr ->> 'number' = '' or v_addr ->> 'district' = '' then
      raise exception 'Complete o endereço de entrega.';
    end if;
    v_fee := v_cfg.delivery_fee_cents;
  end if;

  for v_item in select * from jsonb_array_elements(v_items) loop
    select p.* into v_product from public.products p join public.categories c on c.id = p.category_id and c.active
      where p.id = (v_item ->> 'product_id')::uuid;
    if not found then raise exception 'Um item da sacola saiu do cardápio. Remova e tente de novo.'; end if;
    if not v_product.available then raise exception '% está indisponível agora. Remova da sacola para continuar.', v_product.name; end if;

    v_qty := (v_item ->> 'quantity')::int;
    if v_qty is null or v_qty not between 1 and 50 then raise exception 'Quantidade inválida em %.', v_product.name; end if;

    select coalesce(array_agg(distinct x::uuid), '{}') into v_ids
      from jsonb_array_elements_text(coalesce(v_item -> 'addon_ids', '[]')) as x;
    select count(*), coalesce(sum(a.price_cents), 0),
           coalesce(jsonb_agg(jsonb_build_object('name', a.name, 'price_cents', a.price_cents) order by a.sort), '[]')
      into v_found, v_extra, v_addons
      from public.addons a join public.product_addons pa on pa.addon_id = a.id and pa.product_id = v_product.id
      where a.id = any (v_ids) and a.active;
    if v_found <> cardinality(v_ids) then raise exception 'Um adicional de % não está mais disponível.', v_product.name; end if;

    v_lines := v_lines || jsonb_build_object(
      'product_id', v_product.id, 'product_name', v_product.name, 'unit_price_cents', v_product.price_cents,
      'addons', v_addons, 'quantity', v_qty, 'notes', left(btrim(coalesce(v_item ->> 'notes', '')), 200),
      'line_total_cents', (v_product.price_cents + v_extra) * v_qty);
    v_subtotal := v_subtotal + (v_product.price_cents + v_extra) * v_qty;
  end loop;

  if v_subtotal < v_cfg.min_order_cents then raise exception 'O pedido não atingiu o valor mínimo.'; end if;
  if v_pay <> 'dinheiro' then v_change := null; end if;
  if v_change is not null and v_change < v_subtotal + v_fee then raise exception 'O troco precisa ser para um valor maior que o total.'; end if;

  insert into public.customers (name, phone) values (v_name, v_phone)
    on conflict (phone) do update set last_order_at = now()
    returning id into v_customer;

  insert into public.orders (client_token, customer_id, customer_name, customer_phone, fulfillment, address,
      payment_method, change_for_cents, notes, subtotal_cents, delivery_fee_cents, total_cents)
    values (v_token, v_customer, v_name, v_phone, v_type, v_addr, v_pay, v_change, v_notes, v_subtotal, v_fee, v_subtotal + v_fee)
    returning * into v_order;

  insert into public.order_items (order_id, product_id, product_name, unit_price_cents, addons, quantity, notes, line_total_cents)
    select v_order.id, l.product_id, l.product_name, l.unit_price_cents, l.addons, l.quantity, l.notes, l.line_total_cents
    from jsonb_to_recordset(v_lines) as l(product_id uuid, product_name text, unit_price_cents int, addons jsonb,
      quantity int, notes text, line_total_cents int);

  return public.order_receipt(v_order.id);
end $$;

-- Comprovante devolvido ao cliente (só a create_order pode chamar)
create function public.order_receipt(p_order uuid) returns jsonb
language sql stable set search_path = '' as $$
  select to_jsonb(o) - 'client_token' - 'customer_id' || jsonb_build_object('items',
    (select coalesce(jsonb_agg(to_jsonb(i) - 'order_id'), '[]') from public.order_items i where i.order_id = o.id))
  from public.orders o where o.id = p_order;
$$;

revoke all on function public.order_receipt(uuid) from public, anon, authenticated;
revoke all on function public.create_order(jsonb) from public;
grant execute on function public.create_order(jsonb) to anon, authenticated;

-- Fotos dos produtos: todo mundo vê, só admin envia
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('produtos', 'produtos', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
  on conflict (id) do nothing;
create policy "fotos: admin ve" on storage.objects for select to authenticated using (bucket_id = 'produtos' and (select public.is_admin()));
create policy "fotos: admin envia" on storage.objects for insert to authenticated with check (bucket_id = 'produtos' and (select public.is_admin()));
create policy "fotos: admin troca" on storage.objects for update to authenticated using (bucket_id = 'produtos' and (select public.is_admin()));
create policy "fotos: admin apaga" on storage.objects for delete to authenticated using (bucket_id = 'produtos' and (select public.is_admin()));

-- Pedido novo aparece no painel na hora (respeita as políticas acima)
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.orders;
  end if;
end $$;
