-- A Nordestina · reforço de segurança
-- Pode rodar com o site no ar: não altera produtos, preços, clientes nem pedidos.
begin;

-- 1) Freio contra enxurrada de pedidos falsos trocando de telefone.
--    Esquema "private" não é publicado na API: ninguém de fora chega nele.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table private.order_hits (origin text not null, at timestamptz not null default now());
create index order_hits_idx on private.order_hits (origin, at);
alter table private.order_hits enable row level security;

create function private.limit_orders() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_headers json := nullif(current_setting('request.headers', true), '')::json;
  v_ip      text := coalesce(v_headers ->> 'cf-connecting-ip', btrim(split_part(v_headers ->> 'x-forwarded-for', ',', 1)), '');
  v_origin  text := encode(sha256(convert_to(v_ip, 'UTF8')), 'hex'); -- nunca guarda o endereço em si
begin
  delete from private.order_hits where at < now() - interval '1 hour';
  if v_ip <> '' then
    perform pg_advisory_xact_lock(hashtext(v_origin)); -- envios simultâneos não furam o limite
    if (select count(*) from private.order_hits where origin = v_origin and at > now() - interval '10 minutes') >= 15 then
      raise exception 'Muitos pedidos seguidos desta conexão. Aguarde alguns minutos ou chame a loja no WhatsApp.';
    end if;
  end if;
  if (select count(*) from public.orders where created_at > now() - interval '10 minutes') >= 100 then
    raise exception 'Estamos com muitos pedidos agora. Aguarde alguns minutos ou chame a loja no WhatsApp.';
  end if;
  insert into private.order_hits (origin) values (v_origin);
  return new;
end $$;
revoke all on function private.limit_orders() from public, anon, authenticated;
create trigger orders_limit before insert on public.orders for each row execute function private.limit_orders();

-- 2) O que for criado no futuro nasce fechado. Sem isto, uma tabela nova ficaria aberta na API.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;

commit;

-- 3) Conferência: tudo deve aparecer como OK.
with checks(item, bad) as (
  select 'Todas as tabelas com proteção por linha (RLS)', (select count(*) from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r','p') and not c.relrowsecurity)
  union all select 'Visitante não lê clientes, pedidos, itens nem administradores', (select count(*) from unnest(array['customers','orders','order_items','admin_users']) t where has_any_column_privilege('anon', 'public.' || t, 'select'))
  union all select 'Visitante não grava em nenhuma tabela', (select count(*) from pg_class c, unnest(array['insert','update','delete','truncate']) p where c.relnamespace = 'public'::regnamespace and c.relkind in ('r','p') and has_table_privilege('anon', c.oid, p))
  union all select 'Visitante só chama as 3 funções previstas', (select count(*) from pg_proc f where f.pronamespace = 'public'::regnamespace and f.prorettype <> 'trigger'::regtype and has_function_privilege('anon', f.oid, 'execute') and f.proname not in ('create_order','save_birthday','is_admin'))
  union all select 'Nenhuma view exposta na API', (select count(*) from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('v','m'))
  union all select 'Fotos: só administrador envia, troca ou apaga', (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname not like 'fotos: admin%')
  union all select 'Conta logada sem acesso ao painel', (select count(*) from auth.users u where not exists (select 1 from public.admin_users a where a.user_id = u.id and a.active))
)
select item, case when bad = 0 then 'OK' else 'REVER: ' || bad end as resultado from checks
union all select 'Administradores ativos (esperado: 1)', count(*)::text from public.admin_users where active;
