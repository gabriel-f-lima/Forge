-- Comissão de afiliado sobre o LUCRO de cada mensalidade (substitui "sobre o valor líquido").
--
--   lucro = valor líquido do pagamento (já sem a taxa do Asaas)
--         − custo do plano (IA de texto e imagens no uso máximo do plano, por mês)
--         − parte dos custos fixos do mês (Supabase, Claude, Cloudflare, TomTom...),
--           dividida igualmente entre os clientes que pagaram um plano nos 31 dias
--           anteriores ao pagamento (o próprio pagamento conta);
--   comissão = lucro × taxa do degrau (30/40/50%), em centavos, arredondada para baixo.
--   Lucro zero ou negativo: comissão zero (o afiliado nunca "deve" por um pagamento).
--
-- Os custos ficam numa tabela de configuração que só o admin (com 2 fatores) altera, com
-- registro de quem mudou. Cada comissão grava o líquido, o custo do plano, a parte dos
-- custos fixos e o lucro usados: mudar os custos depois não altera o que já foi calculado.
-- Pode rodar mais de uma vez.

do $$
begin
  if to_regprocedure('public.handle_payment()') is null or to_regclass('public.affiliate_commissions') is null then
    raise exception 'Rode antes a migração 20261203000000_affiliates.sql (e as anteriores) e depois esta de novo.';
  end if;
end;
$$;

-- ── Custos usados no cálculo do lucro ───────────────────────────────────────

create table if not exists public.affiliate_costs (
  id boolean primary key default true check (id),
  -- custo de servir um assinante por mês, em centavos: {"builder": 3000, "forge": 8000}
  plan_costs jsonb not null,
  -- custos fixos do mês, em centavos: [{"name": "Supabase Pro", "cents": 15000}, ...]
  fixed_items jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
alter table public.affiliate_costs enable row level security;
revoke all on public.affiliate_costs from anon, authenticated;

insert into public.affiliate_costs (id, plan_costs, fixed_items)
values (
  true,
  '{"builder": 3000, "forge": 8000}'::jsonb,
  '[{"name": "Supabase Pro", "cents": 15000},
    {"name": "Claude (assinatura)", "cents": 11000},
    {"name": "Cloudflare Workers", "cents": 3000},
    {"name": "TomTom (produção)", "cents": 15000}]'::jsonb
)
on conflict (id) do nothing;

-- o que entrou no cálculo de cada comissão (nulo nas comissões antigas, calculadas sobre o líquido)
alter table public.affiliate_commissions add column if not exists net_cents integer;
alter table public.affiliate_commissions add column if not exists plan_cost_cents integer;
alter table public.affiliate_commissions add column if not exists fixed_share_cents integer;

-- Soma dos custos fixos do mês, em centavos.
create or replace function public.affiliate_fixed_total()
returns integer
language sql
stable
set search_path = ''
as $$
  select coalesce(sum((i ->> 'cents')::int), 0)::int
  from public.affiliate_costs c, jsonb_array_elements(c.fixed_items) i
  where c.id;
$$;

-- Lucro de um pagamento: custo do plano, parte dos custos fixos e o que sobra.
create or replace function public.affiliate_profit(
  p_plan text, p_net integer, p_paid_at timestamptz,
  out plan_cost integer, out fixed_share integer, out profit integer
)
language plpgsql
stable
set search_path = ''
as $$
declare
  payers integer;
begin
  select coalesce((c.plan_costs ->> p_plan)::int, 0) into plan_cost from public.affiliate_costs c where c.id;
  plan_cost := coalesce(plan_cost, 0);
  -- clientes que pagaram um plano nos 31 dias até este pagamento (inclusive ele)
  select count(distinct p.user_id)::int into payers
    from public.payments p
   where p.status = 'received' and p.paid_at > p_paid_at - interval '31 days' and p.paid_at <= p_paid_at;
  fixed_share := ceil(public.affiliate_fixed_total()::numeric / greatest(payers, 1))::int;
  profit := greatest(0, p_net - plan_cost - fixed_share);
end;
$$;

-- ── Comissões automáticas a cada pagamento (agora sobre o lucro) ────────────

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
    rate := public.affiliate_rate(public.affiliate_active_count(aff));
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

-- ── Admin: ver e alterar os custos (2 fatores; fica registrado) ─────────────

create or replace function public.admin_affiliate_costs()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c public.affiliate_costs;
  payers integer;
  total integer;
begin
  perform public.require_admin();
  select * into c from public.affiliate_costs where id;
  select count(distinct user_id)::int into payers
    from public.payments where status = 'received' and paid_at > now() - interval '31 days';
  total := public.affiliate_fixed_total();
  return jsonb_build_object(
    'plan_costs', c.plan_costs,
    'fixed_items', c.fixed_items,
    'fixed_total', total,
    'payers_31d', payers,
    'fixed_share_now', ceil(total::numeric / greatest(payers, 1))::int,
    'updated_at', c.updated_at,
    'updated_by', (select email from auth.users where id = c.updated_by)
  );
end;
$$;

create or replace function public.admin_set_affiliate_costs(p_plan_costs jsonb, p_fixed_items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  item jsonb;
  clean jsonb := '[]'::jsonb;
  builder integer;
  forge integer;
  before public.affiliate_costs;
begin
  perform public.require_admin();
  if jsonb_typeof(p_plan_costs) is distinct from 'object' or jsonb_typeof(p_fixed_items) is distinct from 'array' then
    raise exception 'invalid_costs';
  end if;
  begin
    builder := (p_plan_costs ->> 'builder')::int;
    forge := (p_plan_costs ->> 'forge')::int;
  exception when others then
    raise exception 'invalid_costs';
  end;
  if builder is null or forge is null or builder not between 0 and 1000000 or forge not between 0 and 1000000 then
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

  select * into before from public.affiliate_costs where id;
  update public.affiliate_costs
     set plan_costs = jsonb_build_object('builder', builder, 'forge', forge), fixed_items = clean,
         updated_at = now(), updated_by = auth.uid()
   where id;
  insert into public.affiliate_events (affiliate_id, actor, action, detail)
  values (null, auth.uid(), 'costs_updated', jsonb_build_object(
    'before', jsonb_build_object('plan_costs', before.plan_costs, 'fixed_items', before.fixed_items),
    'after', jsonb_build_object('plan_costs', jsonb_build_object('builder', builder, 'forge', forge), 'fixed_items', clean)));
  return public.admin_affiliate_costs();
end;
$$;

-- Detalhe do afiliado no admin: cada comissão mostra líquido, custos e lucro.
create or replace function public.admin_affiliate_detail(aff uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  a public.affiliates;
begin
  perform public.require_admin();
  select * into a from public.affiliates where user_id = aff;
  if a.user_id is null then
    raise exception 'not_found';
  end if;
  return jsonb_build_object(
    'user_id', a.user_id, 'code', a.code, 'full_name', a.full_name, 'status', a.status,
    'phone', a.phone, 'email', a.email, 'pix_type', a.pix_type, 'pix_key', a.pix_key,
    'social_network', a.social_network, 'social_url', a.social_url, 'terms_version', a.terms_version,
    'accepted_at', a.accepted_at, 'created_at', a.created_at, 'updated_at', a.updated_at,
    'account_email', (select email from auth.users where id = aff),
    'summary', public.affiliate_summary(aff, public.next_payout_date()),
    'commissions', (select coalesce(jsonb_agg(jsonb_build_object(
        'kind', c.kind, 'rate', c.rate, 'base_cents', c.base_cents, 'amount_cents', c.amount_cents,
        'net_cents', coalesce(c.net_cents, c.base_cents), 'plan_cost_cents', coalesce(c.plan_cost_cents, 0),
        'fixed_share_cents', coalesce(c.fixed_share_cents, 0),
        'plan', pm.plan, 'paid_at', pm.paid_at, 'available_at', c.available_at, 'paid', c.payout_id is not null,
        'in_hold', c.payout_id is null and c.available_at > now()
      ) order by c.created_at desc), '[]'::jsonb)
      from (select * from public.affiliate_commissions where affiliate_id = aff order by created_at desc limit 100) c
      join public.payments pm on pm.id = c.payment_id),
    'payouts', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'period', period, 'amount_cents', amount_cents,
        'paid_at', paid_at, 'pix_key', pix_key, 'pix_type', pix_type) order by period desc), '[]'::jsonb)
      from public.affiliate_payouts where affiliate_id = aff),
    'events', (select coalesce(jsonb_agg(jsonb_build_object('action', action, 'detail', detail, 'created_at', created_at) order by created_at desc), '[]'::jsonb)
      from (select * from public.affiliate_events where affiliate_id = aff order by created_at desc limit 30) e)
  );
end;
$$;

-- Nova versão dos termos (comissão sobre o lucro).
create or replace function public.affiliate_terms_version()
returns text language sql immutable set search_path = '' as $$ select '2026-12-01' $$;

-- ── Permissões ─────────────────────────────────────────────────────────────

revoke all on function public.affiliate_fixed_total() from public, anon, authenticated;
revoke all on function public.affiliate_profit(text, integer, timestamptz) from public, anon, authenticated;
revoke all on function public.handle_payment() from public, anon, authenticated;
revoke all on function public.affiliate_terms_version() from public, anon, authenticated;
revoke all on function public.admin_affiliate_costs() from public, anon;
grant execute on function public.admin_affiliate_costs() to authenticated;
revoke all on function public.admin_set_affiliate_costs(jsonb, jsonb) from public, anon;
grant execute on function public.admin_set_affiliate_costs(jsonb, jsonb) to authenticated;
revoke all on function public.admin_affiliate_detail(uuid) from public, anon;
grant execute on function public.admin_affiliate_detail(uuid) to authenticated;
