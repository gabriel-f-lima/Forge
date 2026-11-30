-- FORGE · Pagamentos pelo Asaas (cartão com renovação automática e Pix mensal)
--
-- Rode depois de 20261205000000_hosting.sql. Pode rodar mais de uma vez.
--
-- Como funciona:
--   * o servidor cria um pedido (billing_orders) e manda o cliente para a página de
--     pagamento do Asaas (cartão: checkout recorrente; Pix: assinatura Pix mensal);
--   * o webhook do Asaas avisa cada pagamento confirmado e o servidor chama
--     billing_apply_payment, que libera 1 mês a partir de agora (ou emenda no fim do
--     período atual, se for renovação do mesmo produto);
--   * o acesso vale até o fim EXATO do período pago: uma tarefa a cada minuto passa a
--     assinatura para 'past_due' quando o período acaba (o plano para de valer na hora).
--     Os sites publicados ficam no ar mais 7 dias (status 'past_due') e depois saem;
--   * reembolso ou contestação cancela na hora e gera o estorno da comissão do afiliado.
-- Só o servidor (chave service_role, guardada como secret do Worker) chama estas funções.
-- Planos (com a liberação manual sem data de fim) continuam funcionando como antes.

-- depende da hospedagem (hosting_subscriptions): avisa com clareza se a ordem não foi seguida
do $$
begin
  if to_regclass('public.hosting_subscriptions') is null then
    raise exception 'Rode antes a migração 20261205000000_hosting.sql e depois esta de novo.';
  end if;
end;
$$;

create table if not exists public.billing_customers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  asaas_customer_id text not null unique check (char_length(asaas_customer_id) <= 100),
  created_at timestamptz not null default now()
);

create table if not exists public.billing_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  product text not null check (product in ('builder', 'forge', 'essencial', 'crescimento', 'negocios')),
  method text not null check (method in ('card', 'pix')),
  status text not null default 'pending' check (status in ('pending', 'active', 'canceled')),
  first_cents integer not null check (first_cents > 0),
  monthly_cents integer not null check (monthly_cents > 0),
  asaas_checkout_id text unique check (char_length(asaas_checkout_id) <= 100),
  asaas_subscription_id text unique check (char_length(asaas_subscription_id) <= 100),
  -- valor cheio já aplicado na assinatura do Asaas depois do 1º pagamento com desconto
  price_updated boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists billing_orders_user_idx on public.billing_orders (user_id, created_at desc);

-- cada pagamento libera tempo uma única vez (o Asaas pode reenviar o mesmo aviso)
create table if not exists public.billing_applied (
  payment_id text primary key check (char_length(payment_id) <= 100),
  order_id uuid not null references public.billing_orders (id) on delete cascade,
  applied_at timestamptz not null default now()
);

alter table public.billing_customers enable row level security;
alter table public.billing_orders enable row level security;
alter table public.billing_applied enable row level security;
revoke all on table public.billing_customers, public.billing_orders, public.billing_applied from anon, authenticated;

create or replace function public.billing_is_plan(product text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select product in ('builder', 'forge');
$$;

-- ── Cliente do Asaas ─────────────────────────────────────────────────────

create or replace function public.billing_customer(p_user uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select asaas_customer_id from public.billing_customers where user_id = p_user;
$$;

create or replace function public.billing_set_customer(p_user uuid, p_customer text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.billing_customers (user_id, asaas_customer_id) values (p_user, p_customer)
  on conflict (user_id) do update set asaas_customer_id = excluded.asaas_customer_id;
$$;

-- ── Pedido ───────────────────────────────────────────────────────────────

create or replace function public.billing_order_create(p_user uuid, p_product text, p_method text, p_first integer, p_monthly integer)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  oid uuid;
begin
  if (select count(*) from public.billing_orders where user_id = p_user and created_at > now() - interval '1 hour') >= 10 then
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

create or replace function public.billing_order_link(p_order uuid, p_checkout text, p_subscription text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.billing_orders
     set asaas_checkout_id = coalesce(p_checkout, asaas_checkout_id),
         asaas_subscription_id = coalesce(p_subscription, asaas_subscription_id),
         updated_at = now()
   where id = p_order;
$$;

-- Acha o pedido de um aviso do Asaas: pela assinatura; se ainda não ligada (checkout de
-- cartão), pelo cliente + pedido de cartão pendente com o mesmo valor, e liga os dois.
create or replace function public.billing_resolve(p_subscription text, p_customer text, p_value integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.billing_orders;
  uid uuid;
begin
  if p_subscription is not null then
    select * into o from public.billing_orders where asaas_subscription_id = p_subscription;
    if found then
      return to_jsonb(o);
    end if;
  end if;
  select user_id into uid from public.billing_customers where asaas_customer_id = p_customer;
  if uid is null or p_subscription is null then
    return null;
  end if;
  select * into o from public.billing_orders
   where user_id = uid and method = 'card' and status = 'pending' and asaas_subscription_id is null
     and first_cents = p_value and created_at > now() - interval '2 days'
   order by created_at desc limit 1
   for update;
  if not found then
    return null;
  end if;
  update public.billing_orders set asaas_subscription_id = p_subscription, updated_at = now() where id = o.id returning * into o;
  return to_jsonb(o);
end;
$$;

-- ── Pagamento confirmado ─────────────────────────────────────────────────

create or replace function public.billing_apply_payment(p_order uuid, p_payment text, p_gross integer, p_net integer, p_paid_at timestamptz)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.billing_orders;
  is_plan boolean;
  cur_product text;
  cur_status text;
  cur_end timestamptz;
  cur_sub text;
  new_end timestamptz;
  previous text;
begin
  select * into o from public.billing_orders where id = p_order for update;
  if not found then
    raise exception 'order_not_found';
  end if;
  insert into public.billing_applied (payment_id, order_id) values (p_payment, o.id) on conflict (payment_id) do nothing;
  if not found then
    return jsonb_build_object('applied', false);
  end if;

  is_plan := public.billing_is_plan(o.product);
  if is_plan then
    select plan, status, current_period_end, asaas_subscription_id into cur_product, cur_status, cur_end, cur_sub
      from public.subscriptions where user_id = o.user_id for update;
  else
    select package, status, current_period_end, asaas_subscription_id into cur_product, cur_status, cur_end, cur_sub
      from public.hosting_subscriptions where user_id = o.user_id for update;
  end if;

  -- renovação do mesmo produto ainda dentro do período: emenda no fim; senão, conta de agora
  new_end := (case when cur_product = o.product and cur_end > now() then cur_end else now() end) + interval '1 month';
  -- a assinatura antiga (troca de plano/pacote) precisa ser cancelada no Asaas
  previous := case when cur_sub is not null and cur_sub is distinct from o.asaas_subscription_id
                    and cur_status in ('active', 'past_due') then cur_sub end;

  if is_plan then
    insert into public.subscriptions (user_id, plan, status, asaas_customer_id, asaas_subscription_id, current_period_end, updated_at)
    values (o.user_id, o.product, 'active', public.billing_customer(o.user_id), o.asaas_subscription_id, new_end, now())
    on conflict (user_id) do update
      set plan = excluded.plan, status = 'active', asaas_customer_id = excluded.asaas_customer_id,
          asaas_subscription_id = excluded.asaas_subscription_id, current_period_end = excluded.current_period_end, updated_at = now();
    -- comissão do afiliado (só planos; hospedagem não gera comissão)
    perform public.record_payment(p_payment, o.user_id, o.product, p_gross, p_net, 'received', p_paid_at);
  else
    insert into public.hosting_subscriptions (user_id, package, status, asaas_customer_id, asaas_subscription_id, current_period_end, updated_at)
    values (o.user_id, o.product, 'active', public.billing_customer(o.user_id), o.asaas_subscription_id, new_end, now())
    on conflict (user_id) do update
      set package = excluded.package, status = 'active', asaas_customer_id = excluded.asaas_customer_id,
          asaas_subscription_id = excluded.asaas_subscription_id, current_period_end = excluded.current_period_end, updated_at = now();
  end if;

  update public.billing_orders set status = 'active', updated_at = now() where id = o.id;
  update public.billing_orders set status = 'canceled', updated_at = now()
   where user_id = o.user_id and id <> o.id and status = 'active' and public.billing_is_plan(product) = is_plan;

  return jsonb_build_object(
    'applied', true,
    'product', o.product,
    'period_end', new_end,
    'subscription', o.asaas_subscription_id,
    'previous_subscription', previous,
    'needs_price_update', o.first_cents <> o.monthly_cents and not o.price_updated,
    'monthly_cents', o.monthly_cents
  );
end;
$$;

create or replace function public.billing_price_updated(p_order uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.billing_orders set price_updated = true, updated_at = now() where id = p_order;
$$;

-- ── Reembolso, contestação e fim da assinatura ───────────────────────────

create or replace function public.billing_refund(p_payment text, p_status text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.billing_orders;
begin
  if p_status not in ('refunded', 'chargeback') then
    raise exception 'invalid_status';
  end if;
  select * into o from public.billing_orders where id = (select order_id from public.billing_applied where payment_id = p_payment);
  if not found then
    return null;
  end if;
  -- o gatilho dos pagamentos gera o estorno da comissão
  update public.payments set status = p_status, updated_at = now() where id = p_payment and status = 'received';
  if public.billing_is_plan(o.product) then
    update public.subscriptions set status = 'canceled', current_period_end = now(), updated_at = now()
     where user_id = o.user_id and plan = o.product;
  else
    update public.hosting_subscriptions set status = 'canceled', current_period_end = now(), updated_at = now()
     where user_id = o.user_id and package = o.product;
  end if;
  update public.billing_orders set status = 'canceled', updated_at = now() where id = o.id;
  return jsonb_build_object('subscription', o.asaas_subscription_id);
end;
$$;

-- Assinatura encerrada no Asaas (cancelada pelo cliente ou por nós): para de renovar.
-- O acesso continua até o fim do período já pago.
create or replace function public.billing_subscription_ended(p_subscription text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.billing_orders set status = 'canceled', updated_at = now()
   where asaas_subscription_id = p_subscription and status <> 'canceled';
$$;

-- Assinatura do Asaas de um pedido ativo do próprio usuário (para cancelar a renovação).
create or replace function public.billing_order_subscription(p_user uuid, p_order uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select asaas_subscription_id from public.billing_orders where id = p_order and user_id = p_user and status = 'active';
$$;

-- ── Fim do período (a cada minuto) ───────────────────────────────────────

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
$$;

-- ── O que a página da conta mostra ───────────────────────────────────────

create or replace function public.billing_my_status()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'has_customer', exists (select 1 from public.billing_customers where user_id = auth.uid()),
    'plan', (select jsonb_build_object('plan', plan, 'status', status, 'period_end', current_period_end)
               from public.subscriptions where user_id = auth.uid()),
    'hosting', (select jsonb_build_object('package', package, 'status', status, 'period_end', current_period_end)
                  from public.hosting_subscriptions where user_id = auth.uid()),
    'orders', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'product', product, 'method', method) order by created_at), '[]'::jsonb)
                 from public.billing_orders where user_id = auth.uid() and status = 'active')
  );
$$;

revoke all on function public.billing_is_plan(text) from public, anon, authenticated;
revoke all on function public.billing_customer(uuid) from public, anon, authenticated;
revoke all on function public.billing_set_customer(uuid, text) from public, anon, authenticated;
revoke all on function public.billing_order_create(uuid, text, text, integer, integer) from public, anon, authenticated;
revoke all on function public.billing_order_link(uuid, text, text) from public, anon, authenticated;
revoke all on function public.billing_resolve(text, text, integer) from public, anon, authenticated;
revoke all on function public.billing_apply_payment(uuid, text, integer, integer, timestamptz) from public, anon, authenticated;
revoke all on function public.billing_price_updated(uuid) from public, anon, authenticated;
revoke all on function public.billing_refund(text, text) from public, anon, authenticated;
revoke all on function public.billing_subscription_ended(text) from public, anon, authenticated;
revoke all on function public.billing_order_subscription(uuid, uuid) from public, anon, authenticated;
revoke all on function public.billing_expire() from public, anon, authenticated;
revoke all on function public.billing_my_status() from public, anon;

grant execute on function public.billing_customer(uuid) to service_role;
grant execute on function public.billing_set_customer(uuid, text) to service_role;
grant execute on function public.billing_order_create(uuid, text, text, integer, integer) to service_role;
grant execute on function public.billing_order_link(uuid, text, text) to service_role;
grant execute on function public.billing_resolve(text, text, integer) to service_role;
grant execute on function public.billing_apply_payment(uuid, text, integer, integer, timestamptz) to service_role;
grant execute on function public.billing_price_updated(uuid) to service_role;
grant execute on function public.billing_refund(text, text) to service_role;
grant execute on function public.billing_subscription_ended(text) to service_role;
grant execute on function public.billing_order_subscription(uuid, uuid) to service_role;
grant execute on function public.billing_my_status() to authenticated;

-- Fim do período: a cada minuto. Se falhar, ative o pg_cron em Database → Extensions e rode de novo.
create extension if not exists pg_cron;
select cron.schedule('forge-fim-do-periodo-pago', '* * * * *', $$ select public.billing_expire() $$);
