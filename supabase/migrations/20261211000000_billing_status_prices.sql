-- FORGE · Valores na página da conta e limpeza de pedidos abandonados
--
-- Rode depois de 20261210000000_billing_rate_limit.sql. Pode rodar mais de uma vez.
--
-- A conta passa a mostrar o valor do 1º pagamento e da renovação (aviso do desconto só no
-- 1º mês). A tarefa de cada minuto também apaga tentativas que não abriram cobrança e encerra
-- checkouts de cartão nunca pagos. (Pix nunca pago: o webhook cancela a assinatura no Asaas
-- quando a 1ª cobrança vence.)

do $$
begin
  if to_regprocedure('public.billing_admin_connect(text)') is null then
    raise exception 'Rode antes as migrações de pagamento até a 20261210 e depois esta de novo.';
  end if;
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
    'orders', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'product', product, 'method', method,
                 'first_cents', first_cents, 'monthly_cents', monthly_cents, 'created_at', created_at) order by created_at), '[]'::jsonb)
                 from public.billing_orders where user_id = auth.uid() and status = 'active')
  );
$$;

create or replace function public.billing_expire()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.subscriptions set status = 'past_due', updated_at = now()
   where status = 'active' and current_period_end is not null and current_period_end <= now();
  update public.subscriptions set status = 'canceled', updated_at = now()
   where status = 'past_due' and current_period_end is not null and current_period_end <= now() - interval '7 days';
  update public.hosting_subscriptions set status = 'past_due', updated_at = now()
   where status = 'active' and current_period_end is not null and current_period_end <= now();
  update public.hosting_subscriptions set status = 'canceled', updated_at = now()
   where status = 'past_due' and current_period_end is not null and current_period_end <= now() - interval '7 days';
  -- tentativas que não chegaram a abrir cobrança no Asaas: some depois de 1 dia
  delete from public.billing_orders
   where status = 'pending' and asaas_checkout_id is null and asaas_subscription_id is null and created_at < now() - interval '1 day';
  -- checkout de cartão aberto e nunca pago (o link expira em 1 hora): encerra depois de 2 dias
  update public.billing_orders set status = 'canceled', updated_at = now()
   where status = 'pending' and method = 'card' and asaas_subscription_id is null and created_at < now() - interval '2 days';
$$;

revoke all on function public.billing_my_status() from public, anon;
grant execute on function public.billing_my_status() to authenticated;
revoke all on function public.billing_expire() from public, anon, authenticated;
