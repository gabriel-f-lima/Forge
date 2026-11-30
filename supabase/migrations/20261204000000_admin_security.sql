-- FORGE · Admin com 2 fatores de verdade
--
-- Rode depois de 20261203000000_affiliates.sql. Pode rodar mais de uma vez.
--
-- 1. Privilégio de admin (painel, cotas maiores, acesso total) só vale com o código
--    do app autenticador (TOTP) confirmado nas últimas 12 horas. Sem isso, a conta
--    é tratada como uma conta comum.
-- 2. No máximo 5 tentativas de código a cada 15 minutos por admin.
-- 3. Repasse: só pode ser marcado como pago no dia (ou depois) e com o valor que o
--    admin viu na tela; se mudou no meio do caminho (estorno, nova comissão), recusa.

-- ── 2 fatores ────────────────────────────────────────────────────────────────

-- Está na lista de admins E a sessão passou pelo TOTP há no máximo 12 horas
-- (sessão roubada ou esquecida aberta não fica com poder de admin para sempre).
-- avisa com clareza se a ordem das migrações não foi seguida
do $$
begin
  if to_regclass('public.affiliates') is null then
    raise exception 'Rode antes a migração 20261203000000_affiliates.sql e depois esta de novo.';
  end if;
end;
$$;

create or replace function public.is_verified_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
     and coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
     and exists (
       select 1
       from jsonb_array_elements(case when jsonb_typeof(auth.jwt() -> 'amr') = 'array' then auth.jwt() -> 'amr' else '[]'::jsonb end) m
       where m ->> 'method' = 'totp'
         and (m ->> 'timestamp') ~ '^[0-9]{1,12}$'
         and (m ->> 'timestamp')::bigint > extract(epoch from now()) - 12 * 3600
     );
$$;

create or replace function public.require_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.admins where user_id = auth.uid()) then
    raise exception 'forbidden';
  end if;
  if not public.is_verified_admin() then
    raise exception 'mfa_required';
  end if;
end;
$$;

-- Contexto da sessão: 'is_admin' = está na lista (para mostrar a tela do código);
-- 'admin_verified' = pode usar o poder de admin agora.
create or replace function public.account_context()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'plan', (select plan from public.subscriptions where user_id = auth.uid() and status = 'active'),
    'deletion_pending', exists (select 1 from public.account_deletions where user_id = auth.uid()),
    'is_admin', exists (select 1 from public.admins where user_id = auth.uid()),
    'admin_verified', public.is_verified_admin()
  );
$$;

-- Cotas de admin também passam a exigir os 2 fatores.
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
      'max_sites', 100, 'max_images', 400, 'uploads_per_day', 100, 'max_published', 20, 'max_members', 5)
    when exists (select 1 from public.subscriptions where user_id = uid and status = 'active' and plan = 'builder')
    then jsonb_build_object('plan', 'builder', 'sites_per_day', 2, 'ai_images_per_site', 5, 'ai_text_per_site', 3,
      'max_sites', 40, 'max_images', 150, 'uploads_per_day', 50, 'max_published', 5, 'max_members', 3)
    else jsonb_build_object('plan', null, 'sites_per_day', 0, 'ai_images_per_site', 0, 'ai_text_per_site', 0,
      'max_sites', 0, 'max_images', 0, 'uploads_per_day', 0, 'max_published', 0, 'max_members', 0)
  end;
$$;

-- Tentativas de código do admin (o Supabase também limita por IP).
create table if not exists public.admin_mfa_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists admin_mfa_attempts_user_idx on public.admin_mfa_attempts (user_id, created_at);
alter table public.admin_mfa_attempts enable row level security;
revoke all on table public.admin_mfa_attempts from anon, authenticated;

create or replace function public.admin_mfa_attempt()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null or not exists (select 1 from public.admins where user_id = uid) then
    raise exception 'forbidden';
  end if;
  delete from public.admin_mfa_attempts where created_at < now() - interval '1 day';
  if (select count(*) from public.admin_mfa_attempts where user_id = uid and created_at > now() - interval '15 minutes') >= 5 then
    return false;
  end if;
  insert into public.admin_mfa_attempts (user_id) values (uid);
  return true;
end;
$$;

-- ── Repasses ─────────────────────────────────────────────────────────────────

-- Último dia de repasse (1 ou 15) até hoje: o que deve ser pago agora.
create or replace function public.current_payout_date()
returns date
language sql
stable
set search_path = ''
as $$
  select case when extract(day from d) >= 15 then date_trunc('month', d)::date + 14 else date_trunc('month', d)::date end
  from (select public.sp_date() as d) t;
$$;

create or replace function public.admin_affiliates(period date default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  p date := coalesce(period, public.current_payout_date());
  since timestamptz := public.sp_midnight(public.sp_date() - 29);
begin
  perform public.require_admin();
  if extract(day from p) not in (1, 15) or p > public.next_payout_date() then
    raise exception 'invalid_period';
  end if;
  return jsonb_build_object(
    'period', p,
    'current_period', public.current_payout_date(),
    'next_period', public.next_payout_date(),
    'origins', jsonb_build_object(
      'dono_30d', (select count(*) from public.account_origins where affiliate_id is null and created_at >= since),
      'affiliates_30d', (select count(*) from public.account_origins where affiliate_id is not null and created_at >= since)),
    'finance', jsonb_build_object(
      'net_30d', (select coalesce(sum(net_cents), 0) from public.payments where status = 'received' and paid_at >= since),
      'refunded_30d', (select coalesce(sum(net_cents), 0) from public.payments where status in ('refunded', 'chargeback') and updated_at >= since),
      'commissions_30d', (select coalesce(sum(c.amount_cents), 0) from public.affiliate_commissions c
                            join public.payments pm on pm.id = c.payment_id where pm.paid_at >= since)),
    'affiliates', (
      select coalesce(jsonb_agg(row order by jsonb_typeof(row -> 'payout') = 'object', (row ->> 'due_cents')::int desc, row ->> 'full_name'), '[]'::jsonb)
      from (
        select jsonb_build_object(
          'user_id', a.user_id, 'code', a.code, 'full_name', a.full_name, 'status', a.status,
          'phone', a.phone, 'email', a.email, 'pix_type', a.pix_type, 'pix_key', a.pix_key, 'created_at', a.created_at,
          -- receita líquida das mensalidades dos indicados (estornos descontados)
          'revenue_cents', (select coalesce(sum(case when c.kind = 'commission' then c.base_cents else -c.base_cents end), 0)
                            from public.affiliate_commissions c where c.affiliate_id = a.user_id),
          'payout', (select jsonb_build_object('id', po.id, 'amount_cents', po.amount_cents, 'paid_at', po.paid_at)
                     from public.affiliate_payouts po where po.affiliate_id = a.user_id and po.period = p)
        ) || public.affiliate_summary(a.user_id, p) as row
        from public.affiliates a
      ) t
    )
  );
end;
$$;

-- A única ação do admin. p_expected = valor que estava na tela (centavos).
drop function if exists public.admin_mark_payout(uuid, date);
create or replace function public.admin_mark_payout(aff uuid, period date, p_expected integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  a public.affiliates;
  total integer;
  new_id uuid;
begin
  perform public.require_admin();
  if extract(day from period) not in (1, 15) or period > public.sp_date() then
    raise exception 'invalid_period';
  end if;
  select * into a from public.affiliates where user_id = aff for update;
  if a.user_id is null then
    raise exception 'not_found';
  end if;
  if a.status <> 'active' then
    raise exception 'affiliate_blocked';
  end if;
  if exists (select 1 from public.affiliate_payouts po where po.affiliate_id = aff and po.period = admin_mark_payout.period) then
    raise exception 'already_paid';
  end if;
  select coalesce(sum(amount_cents), 0) into total from public.affiliate_commissions
   where affiliate_id = aff and payout_id is null and available_at <= public.sp_midnight(admin_mark_payout.period);
  if total <= 0 then
    raise exception 'nothing_to_pay';
  end if;
  if p_expected is distinct from total then
    raise exception 'amount_changed';
  end if;
  insert into public.affiliate_payouts (affiliate_id, period, amount_cents, affiliate_name, pix_type, pix_key, paid_by)
  values (aff, admin_mark_payout.period, total, a.full_name, a.pix_type, a.pix_key, auth.uid())
  returning id into new_id;
  update public.affiliate_commissions set payout_id = new_id
   where affiliate_id = aff and payout_id is null and available_at <= public.sp_midnight(admin_mark_payout.period);
  insert into public.affiliate_events (affiliate_id, actor, action, detail)
  values (aff, auth.uid(), 'payout_marked', jsonb_build_object('period', admin_mark_payout.period, 'amount_cents', total, 'pix_key', a.pix_key));
  return jsonb_build_object('id', new_id, 'amount_cents', total);
end;
$$;

-- ── Permissões ───────────────────────────────────────────────────────────────

revoke all on function public.is_verified_admin() from public, anon, authenticated;
revoke all on function public.current_payout_date() from public, anon, authenticated;
revoke all on function public.admin_mfa_attempt() from public, anon;
grant execute on function public.admin_mfa_attempt() to authenticated;
revoke all on function public.admin_mark_payout(uuid, date, integer) from public, anon;
grant execute on function public.admin_mark_payout(uuid, date, integer) to authenticated;
