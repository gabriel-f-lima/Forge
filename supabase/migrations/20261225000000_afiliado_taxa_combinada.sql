-- Porcentagem mínima combinada com um afiliado (ex.: começar direto com 50%).
--
-- affiliates.min_rate (40 ou 50; vazio = escada normal 30/40/50). A taxa usada é a MAIOR entre
-- a combinada e a da escada: quem começa com 50% continua com 50%; quem tem 40% garantido sobe
-- para 50% ao chegar em 10 assinaturas ativas. Vale para os pagamentos recebidos a partir da
-- mudança (comissões já calculadas não mudam). Só o admin (com 2 fatores) altera, e fica
-- registrado no histórico do afiliado.

alter table public.affiliates add column if not exists min_rate integer;
alter table public.affiliates drop constraint if exists affiliates_min_rate_check;
alter table public.affiliates add constraint affiliates_min_rate_check check (min_rate is null or min_rate in (40, 50));

-- Taxa de um afiliado agora: a maior entre a combinada e a da escada.
create or replace function public.affiliate_rate_for(aff uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select greatest(
    coalesce((select a.min_rate from public.affiliates a where a.user_id = aff), 0),
    public.affiliate_rate(public.affiliate_active_count(aff))
  )
$$;

-- Comissão de cada pagamento usa a taxa do afiliado (com a combinada).
create or replace function public.handle_payment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  aff uuid;
  aff_status text;
  rate integer;
  calc record;
  original public.affiliate_commissions;
begin
  select o.affiliate_id into aff from public.account_origins o where o.user_id = new.user_id;
  if aff is null or aff = new.user_id then
    return new;
  end if;

  if new.status = 'received' then
    if tg_op = 'UPDATE' then
      if old.status = 'received' then
        return new;
      end if;
    end if;
    select status into aff_status from public.affiliates where user_id = aff;
    if aff_status is null or aff_status = 'banned' then
      return new;
    end if;
    rate := public.affiliate_rate_for(aff);
    select * into calc from public.affiliate_profit(new.plan, new.net_cents, new.paid_at);
    insert into public.affiliate_commissions
      (affiliate_id, payment_id, kind, rate, base_cents, amount_cents, available_at, net_cents, plan_cost_cents, fixed_share_cents)
    values (aff, new.id, 'commission', rate, calc.profit, floor(calc.profit * rate / 100.0)::int, new.paid_at + interval '7 days',
            new.net_cents, calc.plan_cost, calc.fixed_share)
    on conflict (payment_id, kind) do nothing;
  elsif new.status in ('refunded', 'chargeback') and tg_op = 'UPDATE' then
    select * into original from public.affiliate_commissions where payment_id = new.id and kind = 'commission';
    if found then
      -- comissão ainda não paga: o estorno cai no mesmo repasse (os dois se anulam);
      -- já paga: desconta do próximo repasse.
      insert into public.affiliate_commissions
        (affiliate_id, payment_id, kind, rate, base_cents, amount_cents, available_at, net_cents, plan_cost_cents, fixed_share_cents)
      values (original.affiliate_id, new.id, 'reversal', original.rate, original.base_cents, -original.amount_cents,
              case when original.payout_id is null then original.available_at else now() end,
              original.net_cents, original.plan_cost_cents, original.fixed_share_cents)
      on conflict (payment_id, kind) do nothing;
    end if;
  end if;
  return new;
end;
$$;

-- Resumo (painel do afiliado e admin): taxa com a combinada e o mínimo combinado.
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
    'rate', public.affiliate_rate_for(aff),
    'min_rate', (select a.min_rate from public.affiliates a where a.user_id = aff),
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

-- Admin: define ou tira a porcentagem combinada (2 fatores; fica no histórico do afiliado).
create or replace function public.admin_set_affiliate_min_rate(aff uuid, p_rate integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  a public.affiliates;
begin
  perform public.require_admin();
  if p_rate is not null and p_rate not in (40, 50) then
    raise exception 'invalid_rate';
  end if;
  select * into a from public.affiliates where user_id = aff for update;
  if a.user_id is null then
    raise exception 'not_found';
  end if;
  if a.min_rate is distinct from p_rate then
    update public.affiliates set min_rate = p_rate, updated_at = now() where user_id = aff;
    insert into public.affiliate_events (affiliate_id, actor, action, detail)
    values (aff, auth.uid(), 'min_rate_updated', jsonb_build_object('before', a.min_rate, 'after', p_rate));
  end if;
  return jsonb_build_object('min_rate', p_rate, 'rate', public.affiliate_rate_for(aff));
end;
$$;

-- ── Permissões ───────────────────────────────────────────────────────────────

revoke all on function public.affiliate_rate_for(uuid) from public, anon, authenticated;
revoke all on function public.handle_payment() from public, anon, authenticated;
revoke all on function public.affiliate_summary(uuid, date) from public, anon, authenticated;
revoke all on function public.admin_set_affiliate_min_rate(uuid, integer) from public, anon;
grant execute on function public.admin_set_affiliate_min_rate(uuid, integer) to authenticated;

-- avisa a API do Supabase da função nova (sem isso, às vezes demora a aparecer)
notify pgrst, 'reload schema';
