-- FORGE · Pagamentos sem a chave secreta do Supabase
--
-- Rode depois de 20261206000000_billing.sql. Pode rodar mais de uma vez.
--
-- O servidor (webhook do Asaas, pedido e cancelamento) fala com o banco pela chave
-- publishable, como o resto do site, e prova quem é com um segredo próprio que SÓ abre as
-- funções de pagamento (billing_server). O banco guarda apenas o hash (SHA-256) do segredo.
--
-- Depois de rodar, gere o segredo UMA vez no SQL Editor e copie o resultado para o Worker:
--   select public.billing_new_secret();
--   npx wrangler secret put BILLING_DB_SECRET --name forge
-- Rodar billing_new_secret() de novo troca o segredo (o antigo para de funcionar na hora).

do $$
begin
  if to_regprocedure('public.billing_apply_payment(uuid, text, integer, integer, timestamp with time zone)') is null then
    raise exception 'Rode antes a migração 20261206000000_billing.sql e depois esta de novo.';
  end if;
end;
$$;

create schema if not exists billing_private;
revoke all on schema billing_private from public, anon, authenticated;

create table if not exists billing_private.secret (
  id integer primary key default 1 check (id = 1),
  hash text not null check (hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);
alter table billing_private.secret enable row level security;
revoke all on table billing_private.secret from public, anon, authenticated;

create or replace function public.billing_secret_ok(p_secret text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_secret is not null and length(p_secret) >= 32 and exists (
    select 1 from billing_private.secret
    where hash = encode(sha256(convert_to(p_secret, 'UTF8')), 'hex')
  );
$$;

-- Gera um segredo novo (2 UUIDs aleatórios = 244 bits), guarda só o hash e devolve o valor uma vez.
-- Só o dono do banco (SQL Editor) pode chamar.
create or replace function public.billing_new_secret()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v text := 'fbs_' || replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
begin
  insert into billing_private.secret (id, hash) values (1, encode(sha256(convert_to(v, 'UTF8')), 'hex'))
  on conflict (id) do update set hash = excluded.hash, created_at = now();
  return v;
end;
$$;

-- Porta única do servidor para as funções de pagamento. Sem o segredo, nada acontece.
create or replace function public.billing_server(p_secret text, p_action text, p_args jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  a jsonb := coalesce(p_args, '{}'::jsonb);
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'billing_forbidden';
  end if;
  case p_action
    when 'customer' then
      return to_jsonb(public.billing_customer((a ->> 'user')::uuid));
    when 'set_customer' then
      perform public.billing_set_customer((a ->> 'user')::uuid, a ->> 'customer');
      return null;
    when 'order_create' then
      return to_jsonb(public.billing_order_create((a ->> 'user')::uuid, a ->> 'product', a ->> 'method', (a ->> 'first')::integer, (a ->> 'monthly')::integer));
    when 'order_link' then
      perform public.billing_order_link((a ->> 'order')::uuid, a ->> 'checkout', a ->> 'subscription');
      return null;
    when 'resolve' then
      return public.billing_resolve(a ->> 'subscription', a ->> 'customer', (a ->> 'value')::integer);
    when 'apply_payment' then
      return public.billing_apply_payment((a ->> 'order')::uuid, a ->> 'payment', (a ->> 'gross')::integer, (a ->> 'net')::integer, (a ->> 'paid_at')::timestamptz);
    when 'price_updated' then
      perform public.billing_price_updated((a ->> 'order')::uuid);
      return null;
    when 'refund' then
      return public.billing_refund(a ->> 'payment', a ->> 'status');
    when 'subscription_ended' then
      perform public.billing_subscription_ended(a ->> 'subscription');
      return null;
    when 'order_subscription' then
      return to_jsonb(public.billing_order_subscription((a ->> 'user')::uuid, (a ->> 'order')::uuid));
    else
      raise exception 'billing_unknown_action';
  end case;
end;
$$;

revoke all on function public.billing_secret_ok(text) from public, anon, authenticated;
revoke all on function public.billing_new_secret() from public, anon, authenticated, service_role;
revoke all on function public.billing_server(text, text, jsonb) from public;
-- o servidor chama com a chave publishable (anon) ou com a sessão do usuário; o segredo é a barreira
grant execute on function public.billing_server(text, text, jsonb) to anon, authenticated, service_role;
