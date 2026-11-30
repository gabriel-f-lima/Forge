-- FORGE · Cartão: cadastro do cliente completo no Asaas (celular e endereço)
--
-- Rode depois de 20261208000000_billing_connect.sql. Pode rodar mais de uma vez.
--
-- O checkout de cartão do Asaas exige celular e endereço no cadastro do cliente. Na 1ª compra
-- no cartão o site pede celular, CEP e número (o servidor completa rua e bairro pelo CEP),
-- grava no Asaas e marca card_ready; nas próximas, não pede de novo. Nada disso fica na FORGE.

do $$
begin
  if to_regprocedure('public.billing_admin_connect(text)') is null then
    raise exception 'Rode antes a migração 20261208000000_billing_connect.sql e depois esta de novo.';
  end if;
end;
$$;

alter table public.billing_customers add column if not exists card_ready boolean not null default false;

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
    when 'customer_full' then
      return (select jsonb_build_object('id', asaas_customer_id, 'card_ready', card_ready)
                from public.billing_customers where user_id = (a ->> 'user')::uuid);
    when 'card_ready' then
      update public.billing_customers set card_ready = true where user_id = (a ->> 'user')::uuid;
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

create or replace function public.billing_my_status()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'has_customer', exists (select 1 from public.billing_customers where user_id = auth.uid()),
    'card_ready', coalesce((select card_ready from public.billing_customers where user_id = auth.uid()), false),
    'plan', (select jsonb_build_object('plan', plan, 'status', status, 'period_end', current_period_end)
               from public.subscriptions where user_id = auth.uid()),
    'hosting', (select jsonb_build_object('package', package, 'status', status, 'period_end', current_period_end)
                  from public.hosting_subscriptions where user_id = auth.uid()),
    'orders', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'product', product, 'method', method) order by created_at), '[]'::jsonb)
                 from public.billing_orders where user_id = auth.uid() and status = 'active')
  );
$$;

revoke all on function public.billing_server(text, text, jsonb) from public;
grant execute on function public.billing_server(text, text, jsonb) to anon, authenticated, service_role;
revoke all on function public.billing_my_status() from public, anon;
grant execute on function public.billing_my_status() to authenticated;
