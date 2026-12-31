-- A Nordestina · clientes e aniversários
-- Pode rodar com o site no ar: não altera produtos, preços nem pedidos.
begin;

alter table public.customers
  add column birth_date            date check (birth_date >= date '1900-01-01'),
  add column birth_date_at         timestamptz, -- quando a data foi informada
  add column birthday_greeted_year int,         -- último ano em que a loja abriu a conversa de parabéns
  -- mês e dia num número só (25/12 = 1225): encontra os aniversariantes sem ler todos os clientes
  add column birth_md int generated always as ((extract(month from birth_date) * 100 + extract(day from birth_date))::int) stored;
create index customers_birth_md_idx on public.customers (birth_md) where birth_md is not null;
create index customers_last_order_idx on public.customers (last_order_at desc);

-- No painel, a loja corrige nome e data. O telefone não muda: é ele que identifica o cliente.
grant update (name, birth_date, birthday_greeted_year) on public.customers to authenticated;
create policy "admin: editar clientes" on public.customers for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- O cliente informa a data logo após o pedido. O código secreto do pedido prova que é ele.
-- Só preenche se estiver vazia: ninguém troca a data de outra pessoa, e a resposta não revela se já existia.
create function public.save_birthday(p_token uuid, p_birth_date date) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_birth_date is null or p_birth_date < date '1900-01-01' or p_birth_date > current_date then
    raise exception 'Confira a data de nascimento.';
  end if;
  update public.customers c set birth_date = p_birth_date, birth_date_at = now()
    from public.orders o
    where o.client_token = p_token and o.created_at > now() - interval '1 hour'
      and c.id = o.customer_id and c.birth_date is null;
end $$;
revoke all on function public.save_birthday(uuid, date) from public;
grant execute on function public.save_birthday(uuid, date) to anon, authenticated;

commit;
notify pgrst, 'reload schema';
