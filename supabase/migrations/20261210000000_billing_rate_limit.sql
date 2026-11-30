-- FORGE · Limite de pedidos: só contam os que chegaram ao Asaas
--
-- Rode depois de 20261209000000_billing_card_ready.sql. Pode rodar mais de uma vez.
--
-- Antes, tentativas que falhavam antes de abrir a cobrança (ex.: dado recusado) também
-- contavam no limite de 10 por hora. Agora: até 10 pedidos com cobrança aberta por hora e até
-- 40 tentativas por hora no total.

do $$
begin
  if to_regprocedure('public.billing_admin_connect(text)') is null then
    raise exception 'Rode antes as migrações de pagamento até a 20261209 e depois esta de novo.';
  end if;
end;
$$;

create or replace function public.billing_order_create(p_user uuid, p_product text, p_method text, p_first integer, p_monthly integer)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  oid uuid;
begin
  -- só contam os pedidos que abriram cobrança no Asaas (tentativas que falharam antes não contam);
  -- teto separado e maior para tentativas no geral, contra robôs
  if (select count(*) from public.billing_orders
       where user_id = p_user and created_at > now() - interval '1 hour'
         and (asaas_checkout_id is not null or asaas_subscription_id is not null)) >= 10
     or (select count(*) from public.billing_orders where user_id = p_user and created_at > now() - interval '1 hour') >= 40 then
    raise exception 'rate_limited';
  end if;
  -- já paga este produto com renovação ativa: evita cobrar duas vezes
  if exists (
    select 1 from public.billing_orders o
    where o.user_id = p_user and o.product = p_product and o.status = 'active'
      and (case when public.billing_is_plan(p_product)
                then exists (select 1 from public.subscriptions s where s.user_id = p_user and s.plan = p_product and s.status = 'active')
                else exists (select 1 from public.hosting_subscriptions h where h.user_id = p_user and h.package = p_product and h.status = 'active') end)
  ) then
    raise exception 'already_active';
  end if;
  insert into public.billing_orders (user_id, product, method, first_cents, monthly_cents)
  values (p_user, p_product, p_method, p_first, p_monthly)
  returning id into oid;
  return oid;
end;
$$;

revoke all on function public.billing_order_create(uuid, text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.billing_order_create(uuid, text, text, integer, integer) to service_role;
