-- FORGE · Conectar os pagamentos pelo painel admin (sem copiar segredo à mão)
--
-- Rode depois de 20261207000000_billing_secret.sql. Pode rodar mais de uma vez.
--
-- A fonte da verdade é o secret BILLING_DB_SECRET do Worker (Cloudflare). No /admin, o botão
-- "Conectar pagamentos ao banco" (só admin com 2 fatores) manda o servidor ensinar ao banco o
-- hash desse segredo. O painel também mostra o último aviso recebido do Asaas.

do $$
begin
  if to_regprocedure('public.billing_secret_ok(text)') is null then
    raise exception 'Rode antes a migração 20261207000000_billing_secret.sql e depois esta de novo.';
  end if;
end;
$$;

create table if not exists billing_private.events_seen (
  id integer primary key default 1 check (id = 1),
  last_type text not null,
  last_at timestamptz not null,
  total bigint not null default 0
);
alter table billing_private.events_seen enable row level security;
revoke all on table billing_private.events_seen from public, anon, authenticated;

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
    when 'ping' then
      return to_jsonb('ok'::text);
    when 'event_seen' then
      insert into billing_private.events_seen (id, last_type, last_at, total)
      values (1, left(coalesce(a ->> 'type', '?'), 60), now(), 1)
      on conflict (id) do update set last_type = excluded.last_type, last_at = now(), total = billing_private.events_seen.total + 1;
      return null;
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

-- Admin com 2 fatores grava o hash do segredo que o servidor tem (o valor não fica no banco).
create or replace function public.billing_admin_connect(p_secret text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  if p_secret is null or length(p_secret) < 32 then
    raise exception 'secret_too_short';
  end if;
  insert into billing_private.secret (id, hash) values (1, encode(sha256(convert_to(p_secret, 'UTF8')), 'hex'))
  on conflict (id) do update set hash = excluded.hash, created_at = now();
end;
$$;

-- Situação dos pagamentos para o painel admin.
create or replace function public.billing_admin_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  return jsonb_build_object(
    'secret_set_at', (select created_at from billing_private.secret where id = 1),
    'last_event_type', (select last_type from billing_private.events_seen where id = 1),
    'last_event_at', (select last_at from billing_private.events_seen where id = 1),
    'events_total', coalesce((select total from billing_private.events_seen where id = 1), 0),
    'orders_pending', (select count(*) from public.billing_orders where status = 'pending'),
    'orders_active', (select count(*) from public.billing_orders where status = 'active'),
    'last_payment_at', (select max(applied_at) from public.billing_applied)
  );
end;
$$;

revoke all on function public.billing_server(text, text, jsonb) from public;
grant execute on function public.billing_server(text, text, jsonb) to anon, authenticated, service_role;
revoke all on function public.billing_admin_connect(text) from public, anon;
revoke all on function public.billing_admin_status() from public, anon;
grant execute on function public.billing_admin_connect(text) to authenticated;
grant execute on function public.billing_admin_status() to authenticated;
