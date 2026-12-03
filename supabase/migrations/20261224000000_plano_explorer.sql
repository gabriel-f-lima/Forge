-- FORGE · Plano Explorer (R$ 89, o mais básico)
--
-- Rode depois de 20261223000000_funil_site_cliente.sql. Pode rodar mais de uma vez.
--
-- O Explorer fica abaixo do Builder:
--   · Sites com IA: 1 por dia, 3 imagens e 2 gerações de texto por site
--   · Agente: 10 mensagens por dia
--   · Laboratórios: 15 chamadas por dia
--   · Prospecção: 30 buscas por mês
--   · Biblioteca, Stack Builder, Ferramentas, Funil e Cobranças incluídos
-- Não inclui site no ar (hospedagem é um pacote à parte, como no Builder).
-- Gera comissão de afiliado como os outros planos.

do $$
begin
  if to_regprocedure('public.billing_is_plan(text)') is null or to_regprocedure('public.pay_allowed()') is null
     or to_regprocedure('public.lab_quota()') is null or to_regclass('public.affiliate_costs') is null then
    raise exception 'Rode antes todas as migrações até 20261223000000_funil_site_cliente.sql, nessa ordem, e depois esta de novo.';
  end if;
end;
$$;

-- ── Tabelas aceitam o plano novo ─────────────────────────────────────────────

alter table public.payments drop constraint if exists payments_plan_check;
alter table public.payments add constraint payments_plan_check check (plan in ('explorer', 'builder', 'forge'));

alter table public.billing_orders drop constraint if exists billing_orders_product_check;
alter table public.billing_orders add constraint billing_orders_product_check
  check (product in ('explorer', 'builder', 'forge', 'essencial', 'crescimento', 'negocios'));

create or replace function public.billing_is_plan(product text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select product in ('explorer', 'builder', 'forge');
$$;

-- ── Cotas por plano ──────────────────────────────────────────────────────────

create or replace function public.prospect_quota()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when public.is_verified_admin() then 300
    when exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'active' and plan = 'forge') then 300
    when exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'active' and plan = 'builder') then 100
    when exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'active' and plan = 'explorer') then 30
    else 0
  end;
$$;

create or replace function public.site_plan_limits(uid uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when (uid = auth.uid() and public.is_verified_admin())
      or exists (select 1 from public.subscriptions where user_id = uid and status = 'active' and plan = 'forge')
    then jsonb_build_object('plan', 'forge', 'sites_per_day', 3, 'ai_images_per_site', 6, 'ai_text_per_site', 3,
      'max_sites', 100, 'max_images', 400, 'uploads_per_day', 100, 'max_members', 5)
    when exists (select 1 from public.subscriptions where user_id = uid and status = 'active' and plan = 'builder')
    then jsonb_build_object('plan', 'builder', 'sites_per_day', 2, 'ai_images_per_site', 5, 'ai_text_per_site', 3,
      'max_sites', 40, 'max_images', 150, 'uploads_per_day', 50, 'max_members', 3)
    when exists (select 1 from public.subscriptions where user_id = uid and status = 'active' and plan = 'explorer')
    then jsonb_build_object('plan', 'explorer', 'sites_per_day', 1, 'ai_images_per_site', 3, 'ai_text_per_site', 2,
      'max_sites', 15, 'max_images', 60, 'uploads_per_day', 20, 'max_members', 1)
    else jsonb_build_object('plan', null, 'sites_per_day', 0, 'ai_images_per_site', 0, 'ai_text_per_site', 0,
      'max_sites', 0, 'max_images', 0, 'uploads_per_day', 0, 'max_members', 0)
  end || jsonb_build_object('max_published', public.published_allowance(uid));
$$;

create or replace function public.agent_quota()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when public.is_verified_admin() then 75
    when exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'active' and plan = 'forge') then 75
    when exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'active' and plan = 'builder') then 25
    when exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'active' and plan = 'explorer') then 10
    else 0
  end;
$$;

create or replace function public.lab_quota()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when public.is_verified_admin() then 120
    when exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'active' and plan = 'forge') then 120
    when exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'active' and plan = 'builder') then 40
    when exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'active' and plan = 'explorer') then 15
    else 0
  end;
$$;

-- Cobranças e Funil fazem parte de todos os planos pagos.
create or replace function public.pay_allowed()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_verified_admin()
    or exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'active' and plan in ('explorer', 'builder', 'forge'));
$$;

-- ── Afiliados ────────────────────────────────────────────────────────────────

-- custo estimado de servir um assinante Explorer por mês (IA + prospecção), em centavos
update public.affiliate_costs set plan_costs = plan_costs || '{"explorer": 1500}'::jsonb
 where id and not (plan_costs ? 'explorer');

create or replace function public.affiliate_summary(aff uuid, period date)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with origins as (
    select o.user_id, o.created_at from public.account_origins o where o.affiliate_id = aff and o.user_id <> aff
  ),
  subs as (
    select s.plan, s.status from public.subscriptions s join origins o on o.user_id = s.user_id
  ),
  first_pay as (
    select p.user_id, min(p.paid_at) as first_at from public.payments p join origins o on o.user_id = p.user_id
    where p.status = 'received' group by p.user_id
  ),
  -- ganhos por período contam pela data do pagamento (o estorno anula a comissão no mesmo período)
  comm as (
    select c.*, coalesce(p.paid_at, c.created_at) as earned_at
    from public.affiliate_commissions c left join public.payments p on p.id = c.payment_id
    where c.affiliate_id = aff
  ),
  bounds as (
    select public.sp_midnight(public.sp_date()) as today,
           public.sp_midnight(public.sp_date() - 6) as week,
           public.sp_midnight(public.sp_date() - 29) as month,
           public.sp_midnight(period) as cutoff
  )
  select jsonb_build_object(
    'active_referred', public.affiliate_active_count(aff),
    'rate', public.affiliate_rate(public.affiliate_active_count(aff)),
    'signups', jsonb_build_object(
      'today', (select count(*) from origins, bounds where created_at >= bounds.today),
      'week', (select count(*) from origins, bounds where created_at >= bounds.week),
      'month', (select count(*) from origins, bounds where created_at >= bounds.month),
      'total', (select count(*) from origins)),
    'plans', jsonb_build_object(
      'today', (select count(*) from first_pay, bounds where first_at >= bounds.today),
      'week', (select count(*) from first_pay, bounds where first_at >= bounds.week),
      'month', (select count(*) from first_pay, bounds where first_at >= bounds.month),
      'total', (select count(*) from first_pay)),
    'subscriptions', jsonb_build_object(
      'explorer', jsonb_build_object(
        'active', (select count(*) from subs where plan = 'explorer' and status = 'active'),
        'pending', (select count(*) from subs where plan = 'explorer' and status = 'past_due'),
        'canceled', (select count(*) from subs where plan = 'explorer' and status = 'canceled')),
      'builder', jsonb_build_object(
        'active', (select count(*) from subs where plan = 'builder' and status = 'active'),
        'pending', (select count(*) from subs where plan = 'builder' and status = 'past_due'),
        'canceled', (select count(*) from subs where plan = 'builder' and status = 'canceled')),
      'forge', jsonb_build_object(
        'active', (select count(*) from subs where plan = 'forge' and status = 'active'),
        'pending', (select count(*) from subs where plan = 'forge' and status = 'past_due'),
        'canceled', (select count(*) from subs where plan = 'forge' and status = 'canceled'))),
    'earnings', jsonb_build_object(
      'today', (select coalesce(sum(amount_cents), 0) from comm, bounds where comm.earned_at >= bounds.today),
      'week', (select coalesce(sum(amount_cents), 0) from comm, bounds where comm.earned_at >= bounds.week),
      'month', (select coalesce(sum(amount_cents), 0) from comm, bounds where comm.earned_at >= bounds.month),
      'total', (select coalesce(sum(amount_cents), 0) from comm)),
    'period', period,
    'due_cents', (select coalesce(sum(amount_cents), 0) from comm, bounds where payout_id is null and available_at <= bounds.cutoff),
    'pending_cents', (select coalesce(sum(amount_cents), 0) from comm, bounds where payout_id is null and available_at > bounds.cutoff),
    'paid_cents', (select coalesce(sum(amount_cents), 0) from public.affiliate_payouts where affiliate_id = aff)
  );
$$;

-- Custos dos planos no admin: agora com o Explorer também.
create or replace function public.admin_set_affiliate_costs(p_plan_costs jsonb, p_fixed_items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  item jsonb;
  clean jsonb := '[]'::jsonb;
  explorer integer;
  builder integer;
  forge integer;
  costs jsonb;
  before public.affiliate_costs;
begin
  perform public.require_admin();
  if jsonb_typeof(p_plan_costs) is distinct from 'object' or jsonb_typeof(p_fixed_items) is distinct from 'array' then
    raise exception 'invalid_costs';
  end if;
  select * into before from public.affiliate_costs where id;
  begin
    -- sem o Explorer no pedido (tela antiga), mantém o valor guardado
    explorer := coalesce((p_plan_costs ->> 'explorer')::int, (before.plan_costs ->> 'explorer')::int, 0);
    builder := (p_plan_costs ->> 'builder')::int;
    forge := (p_plan_costs ->> 'forge')::int;
  exception when others then
    raise exception 'invalid_costs';
  end;
  if explorer is null or builder is null or forge is null
     or explorer not between 0 and 1000000 or builder not between 0 and 1000000 or forge not between 0 and 1000000 then
    raise exception 'invalid_costs';
  end if;
  if jsonb_array_length(p_fixed_items) > 20 then
    raise exception 'invalid_costs';
  end if;
  for item in select * from jsonb_array_elements(p_fixed_items) loop
    if jsonb_typeof(item -> 'name') is distinct from 'string' or char_length(trim(item ->> 'name')) not between 1 and 60
       or jsonb_typeof(item -> 'cents') is distinct from 'number' or (item ->> 'cents') !~ '^[0-9]{1,8}$' then
      raise exception 'invalid_costs';
    end if;
    clean := clean || jsonb_build_array(jsonb_build_object('name', trim(item ->> 'name'), 'cents', (item ->> 'cents')::int));
  end loop;

  costs := jsonb_build_object('explorer', explorer, 'builder', builder, 'forge', forge);
  update public.affiliate_costs
     set plan_costs = costs, fixed_items = clean, updated_at = now(), updated_by = auth.uid()
   where id;
  insert into public.affiliate_events (affiliate_id, actor, action, detail)
  values (null, auth.uid(), 'costs_updated', jsonb_build_object(
    'before', jsonb_build_object('plan_costs', before.plan_costs, 'fixed_items', before.fixed_items),
    'after', jsonb_build_object('plan_costs', costs, 'fixed_items', clean)));
  return public.admin_affiliate_costs();
end;
$$;

-- ── Permissões (as mesmas de antes) ──────────────────────────────────────────

revoke all on function public.billing_is_plan(text) from public, anon, authenticated;
revoke all on function public.prospect_quota() from public, anon;
grant execute on function public.prospect_quota() to authenticated;
revoke all on function public.site_plan_limits(uuid) from public, anon, authenticated;
revoke all on function public.agent_quota() from public, anon, authenticated;
revoke all on function public.lab_quota() from public, anon, authenticated;
revoke all on function public.pay_allowed() from public, anon, authenticated;
revoke all on function public.affiliate_summary(uuid, date) from public, anon, authenticated;
revoke all on function public.admin_set_affiliate_costs(jsonb, jsonb) from public, anon;
grant execute on function public.admin_set_affiliate_costs(jsonb, jsonb) to authenticated;
