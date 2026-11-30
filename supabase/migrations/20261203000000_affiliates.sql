-- Programa de afiliados: origem de toda conta, cadastro do afiliado, pagamentos,
-- comissões em degraus, repasses (dias 1 e 15) e admin com 2 fatores.
--
-- Regras de dinheiro (tudo em centavos, arredondando para baixo):
--   * comissão sobre o valor LÍQUIDO de cada mensalidade recebida de um indicado
--     (recorrente enquanto a assinatura existir);
--   * 30%; 40% a partir de 3 assinaturas ATIVAS de indicados; 50% a partir de 10.
--     A taxa fica gravada em cada comissão (mudanças futuras não alteram o passado);
--   * carência de 7 dias (garantia de reembolso) antes de entrar num repasse;
--   * reembolso/contestação gera estorno (negativo): se a comissão ainda não foi paga,
--     os dois se anulam no mesmo repasse; se já foi paga, desconta no próximo;
--   * repasses nos dias 1 e 15: entra tudo que ficou disponível até 00:00 do dia;
--   * afiliado suspenso não recebe repasse; banido não gera novas comissões;
--   * indicar a si mesmo não gera comissão; conta só é atribuída a um link nas
--     primeiras 2 horas de vida (não dá para "puxar" contas antigas).
-- Admin: todas as funções de admin exigem 2 fatores (aal2) e só leem dados,
-- exceto marcar/desmarcar um repasse como pago (com registro de auditoria).
-- Pode rodar mais de uma vez. Se rodar de novo, rode também a 20261204 em seguida:
-- ela endurece as regras de admin definidas aqui.

-- ── Tabelas ───────────────────────────────────────────────────────────────

-- avisa com clareza se a ordem das migrações não foi seguida
do $$
begin
  if to_regclass('public.sites') is null or to_regprocedure('public.hit_rate_limit(text, integer, integer)') is null then
    raise exception 'Rode antes a migração 20261202000000_sites.sql (e as anteriores) e depois esta de novo.';
  end if;
end;
$$;

create table if not exists public.affiliates (
  user_id uuid primary key references auth.users (id) on delete cascade,
  code text not null unique check (code ~ '^[a-z0-9][a-z0-9-]{1,22}[a-z0-9]$' and code !~ '--'),
  full_name text not null check (char_length(full_name) between 5 and 120),
  phone text not null check (phone ~ '^55[0-9]{10,11}$'),
  email text not null check (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  pix_type text not null check (pix_type in ('cpf', 'phone', 'email', 'random')),
  pix_key text not null check (char_length(pix_key) between 5 and 120),
  social_network text not null check (social_network in ('instagram', 'tiktok', 'youtube', 'facebook', 'x', 'kwai', 'linkedin', 'outra')),
  social_url text not null check (char_length(social_url) <= 300 and social_url ~ '^https://'),
  status text not null default 'active' check (status in ('active', 'suspended', 'banned')),
  terms_version text not null,
  accepted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.account_origins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  topic text not null default 'dono',
  affiliate_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  attributed_at timestamptz
);
create index if not exists account_origins_affiliate_idx on public.account_origins (affiliate_id);

-- Pagamentos recebidos (preenchido pelo webhook do meio de pagamento).
create table if not exists public.payments (
  id text primary key check (char_length(id) <= 100),
  user_id uuid references auth.users (id) on delete set null,
  plan text not null check (plan in ('builder', 'forge')),
  gross_cents integer not null check (gross_cents >= 0),
  net_cents integer not null check (net_cents >= 0 and net_cents <= gross_cents),
  status text not null check (status in ('received', 'refunded', 'chargeback')),
  paid_at timestamptz not null,
  updated_at timestamptz not null default now()
);
create index if not exists payments_user_idx on public.payments (user_id);

create table if not exists public.affiliate_payouts (
  id uuid primary key default gen_random_uuid(),
  affiliate_id uuid references auth.users (id) on delete set null,
  period date not null check (extract(day from period) in (1, 15)),
  amount_cents integer not null check (amount_cents > 0),
  -- o que foi pago e para onde (fica mesmo se a conta for apagada)
  affiliate_name text not null,
  pix_type text not null,
  pix_key text not null,
  paid_at timestamptz not null default now(),
  paid_by uuid references auth.users (id) on delete set null,
  unique (affiliate_id, period)
);

create table if not exists public.affiliate_commissions (
  id uuid primary key default gen_random_uuid(),
  affiliate_id uuid not null references auth.users (id) on delete cascade,
  payment_id text not null references public.payments (id) on delete cascade,
  kind text not null check (kind in ('commission', 'reversal')),
  rate integer not null check (rate in (30, 40, 50)),
  base_cents integer not null,
  amount_cents integer not null,
  available_at timestamptz not null,
  payout_id uuid references public.affiliate_payouts (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (payment_id, kind)
);
create index if not exists affiliate_commissions_aff_idx on public.affiliate_commissions (affiliate_id, payout_id);

-- Auditoria: nunca apagada (marcar/desmarcar repasse, alterar dados de pagamento).
create table if not exists public.affiliate_events (
  id bigint generated always as identity primary key,
  affiliate_id uuid,
  actor uuid,
  action text not null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.affiliates enable row level security;
alter table public.account_origins enable row level security;
alter table public.payments enable row level security;
alter table public.affiliate_payouts enable row level security;
alter table public.affiliate_commissions enable row level security;
alter table public.affiliate_events enable row level security;
revoke all on table public.affiliates, public.account_origins, public.payments, public.affiliate_payouts,
  public.affiliate_commissions, public.affiliate_events from anon, authenticated;

-- ── Origem de toda conta (padrão: "dono") ────────────────────────────────

create or replace function public.handle_new_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.account_origins (user_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists forge_account_origin on auth.users;
create trigger forge_account_origin after insert on auth.users
  for each row execute function public.handle_new_account();

-- contas que já existiam entram como "dono"
insert into public.account_origins (user_id, created_at)
select id, created_at from auth.users
on conflict do nothing;

-- ── Auxiliares internas ───────────────────────────────────────────────────

create or replace function public.affiliate_terms_version()
returns text language sql immutable set search_path = '' as $$ select '2026-11-29' $$;

create or replace function public.sp_date()
returns date language sql stable set search_path = '' as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;

-- 00:00 de um dia no horário de Brasília
create or replace function public.sp_midnight(d date)
returns timestamptz language sql immutable set search_path = '' as $$ select d::timestamp at time zone 'America/Sao_Paulo' $$;

-- Próximo dia de repasse (1 ou 15); no próprio dia, é hoje.
create or replace function public.next_payout_date()
returns date
language sql
stable
set search_path = ''
as $$
  select case
    when extract(day from d) in (1, 15) then d
    when extract(day from d) < 15 then date_trunc('month', d)::date + 14
    else (date_trunc('month', d) + interval '1 month')::date
  end
  from (select public.sp_date() as d) t;
$$;

create or replace function public.valid_cpf(cpf text)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  d int[];
  s int;
  r int;
begin
  if cpf !~ '^[0-9]{11}$' or cpf ~ '^(.)\1{10}$' then
    return false;
  end if;
  d := regexp_split_to_array(cpf, '')::int[];
  s := 0;
  for i in 1..9 loop s := s + d[i] * (11 - i); end loop;
  r := (s * 10) % 11;
  if r = 10 then r := 0; end if;
  if r <> d[10] then return false; end if;
  s := 0;
  for i in 1..10 loop s := s + d[i] * (12 - i); end loop;
  r := (s * 10) % 11;
  if r = 10 then r := 0; end if;
  return r = d[11];
end;
$$;

-- Chave PIX no formato do tipo escolhido (já normalizada).
create or replace function public.valid_pix(kind text, pix text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case kind
    when 'cpf' then public.valid_cpf(pix)
    when 'phone' then pix ~ '^\+55[0-9]{10,11}$'
    when 'email' then char_length(pix) <= 77 and pix ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    when 'random' then pix ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    else false
  end;
$$;

create or replace function public.valid_social(network text, url text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select url ~ '^https://[^\s/]+\.[^\s/]+(/.*)?$' and char_length(url) <= 300 and case network
    when 'instagram' then url ~ '^https://(www\.)?instagram\.com/'
    when 'tiktok' then url ~ '^https://(www\.|vm\.)?tiktok\.com/'
    when 'youtube' then url ~ '^https://(www\.|m\.)?(youtube\.com|youtu\.be)/'
    when 'facebook' then url ~ '^https://(www\.|m\.)?(facebook\.com|fb\.com)/'
    when 'x' then url ~ '^https://(www\.)?(x\.com|twitter\.com)/'
    when 'kwai' then url ~ '^https://(www\.)?(kwai\.com|kw\.ai)/'
    when 'linkedin' then url ~ '^https://(www\.|br\.)?linkedin\.com/'
    when 'outra' then true
    else false
  end;
$$;

-- Assinaturas ativas de indicados (define o degrau).
create or replace function public.affiliate_active_count(aff uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::int
  from public.subscriptions s join public.account_origins o on o.user_id = s.user_id
  where o.affiliate_id = aff and s.status = 'active' and s.user_id <> aff;
$$;

create or replace function public.affiliate_rate(active_count integer)
returns integer language sql immutable set search_path = '' as $$
  select case when active_count >= 10 then 50 when active_count >= 3 then 40 else 30 end
$$;

-- Login recente (código por e-mail ou Google há no máximo N segundos).
create or replace function public.recently_authenticated(max_age integer)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1 from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) as m
    where (m ->> 'timestamp')::bigint > extract(epoch from now()) - max_age
  );
$$;

-- Admin: precisa estar na tabela de admins E ter passado pelos 2 fatores (aal2).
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
  if coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' then
    raise exception 'mfa_required';
  end if;
end;
$$;

-- ── Comissões automáticas a cada pagamento ───────────────────────────────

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
    insert into public.affiliate_commissions (affiliate_id, payment_id, kind, rate, base_cents, amount_cents, available_at)
    values (aff, new.id, 'commission', rate, new.net_cents, floor(new.net_cents * rate / 100.0)::int, new.paid_at + interval '7 days')
    on conflict (payment_id, kind) do nothing;
  elsif new.status in ('refunded', 'chargeback') and tg_op = 'UPDATE' then
    select * into original from public.affiliate_commissions where payment_id = new.id and kind = 'commission';
    if found then
      -- comissão ainda não paga: o estorno cai no mesmo repasse (os dois se anulam);
      -- já paga: desconta do próximo repasse.
      insert into public.affiliate_commissions (affiliate_id, payment_id, kind, rate, base_cents, amount_cents, available_at)
      values (original.affiliate_id, new.id, 'reversal', original.rate, original.base_cents, -original.amount_cents,
              case when original.payout_id is null then original.available_at else now() end)
      on conflict (payment_id, kind) do nothing;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists forge_payment_commission on public.payments;
create trigger forge_payment_commission after insert or update of status on public.payments
  for each row execute function public.handle_payment();

-- Para o webhook do meio de pagamento (só service_role; nunca o navegador).
create or replace function public.record_payment(p_id text, p_user uuid, p_plan text, p_gross integer, p_net integer, p_status text, p_paid_at timestamptz)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.payments (id, user_id, plan, gross_cents, net_cents, status, paid_at)
  values (p_id, p_user, p_plan, p_gross, p_net, p_status, p_paid_at)
  on conflict (id) do update set status = excluded.status, updated_at = now();
end;
$$;

-- ── Atribuição pelo link (/r/<tópico>) ───────────────────────────────────

create or replace function public.attribute_account(ref_code text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  aff uuid;
  clean text := lower(trim(ref_code));
begin
  if uid is null or clean is null or clean !~ '^[a-z0-9][a-z0-9-]{1,22}[a-z0-9]$' then
    return false;
  end if;
  select user_id into aff from public.affiliates where code = clean and status = 'active';
  if aff is null or aff = uid then
    return false;
  end if;
  update public.account_origins o
     set topic = clean, affiliate_id = aff, attributed_at = now()
   where o.user_id = uid and o.affiliate_id is null and o.topic = 'dono'
     and exists (select 1 from auth.users u where u.id = uid and u.created_at > now() - interval '2 hours');
  return found;
end;
$$;

-- ── Cadastro e dados do afiliado ─────────────────────────────────────────

create or replace function public.check_affiliate_fields(p_name text, p_phone text, p_email text, p_pix_type text, p_pix_key text, p_network text, p_social text)
returns void
language plpgsql
immutable
set search_path = ''
as $$
begin
  if p_name is null or char_length(p_name) not between 5 and 120 or p_name !~ '^\S+(\s+\S+)+$' then
    raise exception 'invalid_name';
  end if;
  if p_phone !~ '^55[0-9]{10,11}$' then
    raise exception 'invalid_phone';
  end if;
  if char_length(p_email) > 254 or p_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'invalid_email';
  end if;
  if not public.valid_pix(p_pix_type, p_pix_key) then
    raise exception 'invalid_pix';
  end if;
  if not public.valid_social(p_network, p_social) then
    raise exception 'invalid_social';
  end if;
end;
$$;

create or replace function public.affiliate_register(
  p_code text, p_name text, p_phone text, p_email text, p_pix_type text, p_pix_key text,
  p_network text, p_social text, p_terms_version text, p_confirmations text[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  clean_code text := lower(trim(p_code));
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if exists (select 1 from public.affiliates where user_id = uid) then
    raise exception 'already_affiliate';
  end if;
  if p_terms_version is distinct from public.affiliate_terms_version() then
    raise exception 'terms_outdated';
  end if;
  -- as quatro confirmações obrigatórias, todas marcadas
  if p_confirmations is null or not (p_confirmations @> array['nome_titular', 'pix_correto', 'rede_social', 'regras']) then
    raise exception 'confirmations_required';
  end if;
  if clean_code is null or clean_code !~ '^[a-z0-9][a-z0-9-]{1,22}[a-z0-9]$' or clean_code ~ '--'
     or clean_code in ('dono', 'admin', 'forge', 'api', 'www', 'suporte', 'contato', 'oficial', 'afiliados', 'planos') then
    raise exception 'invalid_code';
  end if;
  if exists (select 1 from public.affiliates where code = clean_code) then
    raise exception 'code_taken';
  end if;
  perform public.check_affiliate_fields(p_name, p_phone, p_email, p_pix_type, p_pix_key, p_network, p_social);
  if not public.hit_rate_limit('affiliate_register', 10, 86400) then
    raise exception 'rate_limited';
  end if;
  insert into public.affiliates (user_id, code, full_name, phone, email, pix_type, pix_key, social_network, social_url, terms_version)
  values (uid, clean_code, regexp_replace(trim(p_name), '\s+', ' ', 'g'), p_phone, lower(p_email), p_pix_type, p_pix_key, p_network, p_social, p_terms_version);
  insert into public.affiliate_events (affiliate_id, actor, action, detail)
  values (uid, uid, 'registered', jsonb_build_object('code', clean_code, 'terms', p_terms_version));
end;
$$;

-- Alterar dados de pagamento exige login recente (código por e-mail nos últimos 10 min).
create or replace function public.affiliate_update(
  p_name text, p_phone text, p_email text, p_pix_type text, p_pix_key text, p_network text, p_social text, p_confirmations text[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  before public.affiliates;
begin
  select * into before from public.affiliates where user_id = uid;
  if before.user_id is null then
    raise exception 'forbidden';
  end if;
  if not public.recently_authenticated(600) then
    raise exception 'reauthentication_required';
  end if;
  if p_confirmations is null or not (p_confirmations @> array['nome_titular', 'pix_correto', 'rede_social']) then
    raise exception 'confirmations_required';
  end if;
  perform public.check_affiliate_fields(p_name, p_phone, p_email, p_pix_type, p_pix_key, p_network, p_social);
  if not public.hit_rate_limit('affiliate_update', 5, 86400) then
    raise exception 'rate_limited';
  end if;
  update public.affiliates
     set full_name = regexp_replace(trim(p_name), '\s+', ' ', 'g'), phone = p_phone, email = lower(p_email),
         pix_type = p_pix_type, pix_key = p_pix_key, social_network = p_network, social_url = p_social, updated_at = now()
   where user_id = uid;
  insert into public.affiliate_events (affiliate_id, actor, action, detail)
  values (uid, uid, 'profile_updated', jsonb_build_object(
    'pix_changed', before.pix_key is distinct from p_pix_key or before.pix_type is distinct from p_pix_type,
    'name_changed', before.full_name is distinct from p_name));
end;
$$;

-- ── Números (afiliado e admin usam a mesma conta) ────────────────────────

-- Resumo de um afiliado para um dia de repasse.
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

create or replace function public.affiliate_dashboard()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me public.affiliates;
begin
  select * into me from public.affiliates where user_id = auth.uid();
  if me.user_id is null then
    return null;
  end if;
  return jsonb_build_object(
    'code', me.code, 'status', me.status, 'full_name', me.full_name, 'email', me.email, 'phone', me.phone,
    'pix_type', me.pix_type,
    -- chave mascarada no painel do afiliado (o admin vê completa para pagar)
    'pix_masked', left(me.pix_key, 3) || repeat('•', greatest(char_length(me.pix_key) - 6, 3)) || right(me.pix_key, 3),
    'social_network', me.social_network, 'social_url', me.social_url, 'created_at', me.created_at,
    'summary', public.affiliate_summary(me.user_id, public.next_payout_date()),
    'payouts', (select coalesce(jsonb_agg(jsonb_build_object('period', period, 'amount_cents', amount_cents, 'paid_at', paid_at) order by period desc), '[]'::jsonb)
                from (select * from public.affiliate_payouts where affiliate_id = me.user_id order by period desc limit 24) p)
  );
end;
$$;

-- ── Admin (2 fatores obrigatórios) ────────────────────────────────────────

create or replace function public.admin_affiliates(period date default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  p date := coalesce(period, public.next_payout_date());
begin
  perform public.require_admin();
  if extract(day from p) not in (1, 15) then
    raise exception 'invalid_period';
  end if;
  return jsonb_build_object(
    'period', p,
    'next_period', public.next_payout_date(),
    'origins', jsonb_build_object(
      'dono_30d', (select count(*) from public.account_origins where affiliate_id is null and created_at >= public.sp_midnight(public.sp_date() - 29)),
      'affiliates_30d', (select count(*) from public.account_origins where affiliate_id is not null and created_at >= public.sp_midnight(public.sp_date() - 29))),
    'affiliates', (
      select coalesce(jsonb_agg(row order by (row ->> 'due_cents')::int desc, row ->> 'full_name'), '[]'::jsonb)
      from (
        select jsonb_build_object(
          'user_id', a.user_id, 'code', a.code, 'full_name', a.full_name, 'status', a.status,
          'phone', a.phone, 'email', a.email, 'created_at', a.created_at,
          'payout', (select jsonb_build_object('id', po.id, 'amount_cents', po.amount_cents, 'paid_at', po.paid_at)
                     from public.affiliate_payouts po where po.affiliate_id = a.user_id and po.period = p)
        ) || public.affiliate_summary(a.user_id, p) as row
        from public.affiliates a
      ) t
    )
  );
end;
$$;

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

-- A única ação do admin: marcar o repasse de um dia como pago (ou desfazer em até 7 dias).
create or replace function public.admin_mark_payout(aff uuid, period date)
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
  if extract(day from period) not in (1, 15) or period > public.next_payout_date() then
    raise exception 'invalid_period';
  end if;
  select * into a from public.affiliates where user_id = aff for update;
  if a.user_id is null then
    raise exception 'not_found';
  end if;
  if a.status <> 'active' then
    raise exception 'affiliate_blocked';
  end if;
  if exists (select 1 from public.affiliate_payouts where affiliate_id = aff and affiliate_payouts.period = admin_mark_payout.period) then
    raise exception 'already_paid';
  end if;
  select coalesce(sum(amount_cents), 0) into total from public.affiliate_commissions
   where affiliate_id = aff and payout_id is null and available_at <= public.sp_midnight(admin_mark_payout.period);
  if total <= 0 then
    raise exception 'nothing_to_pay';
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

create or replace function public.admin_unmark_payout(payout uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.affiliate_payouts;
begin
  perform public.require_admin();
  select * into p from public.affiliate_payouts where id = payout for update;
  if p.id is null then
    raise exception 'not_found';
  end if;
  if p.paid_at < now() - interval '7 days' then
    raise exception 'too_late';
  end if;
  delete from public.affiliate_payouts where id = payout;
  insert into public.affiliate_events (affiliate_id, actor, action, detail)
  values (p.affiliate_id, auth.uid(), 'payout_unmarked', jsonb_build_object('period', p.period, 'amount_cents', p.amount_cents));
end;
$$;

-- Funções de admin que já existiam passam a exigir 2 fatores (aal2).
create or replace function public.admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  perform public.require_admin();

  return jsonb_build_object(
    'users_total', (select count(*) from auth.users),
    'users_7d', (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'users_30d', (select count(*) from auth.users where created_at > now() - interval '30 days'),
    'active_7d', (select count(*) from auth.users where last_sign_in_at > now() - interval '7 days'),
    'providers', (
      select coalesce(jsonb_object_agg(provider, n), '{}'::jsonb)
      from (
        select coalesce(raw_app_meta_data ->> 'provider', 'email') as provider, count(*) as n
        from auth.users group by 1
      ) t
    ),
    'signups_daily', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'count', coalesce(s.n, 0)) order by d.day), '[]'::jsonb)
      from (select (today - g)::date as day from generate_series(0, 29) as g) d
      left join (
        select (created_at at time zone 'America/Sao_Paulo')::date as day, count(*) as n
        from auth.users
        where created_at > now() - interval '31 days'
        group by 1
      ) s on s.day = d.day
    ),
    'subscriptions', (
      select coalesce(jsonb_agg(jsonb_build_object('plan', plan, 'status', status, 'count', n)), '[]'::jsonb)
      from (select plan, status, count(*) as n from public.subscriptions group by 1, 2) t
    ),
    'deletions_pending', (select count(*) from public.account_deletions),
    'recent_users', (
      select coalesce(jsonb_agg(to_jsonb(u) order by u.created_at desc), '[]'::jsonb)
      from (
        select
          au.email,
          coalesce(au.raw_app_meta_data ->> 'provider', 'email') as provider,
          au.created_at,
          au.last_sign_in_at,
          s.plan,
          (d.user_id is not null) as deletion_pending
        from auth.users au
        left join public.subscriptions s on s.user_id = au.id and s.status = 'active'
        left join public.account_deletions d on d.user_id = au.id
        order by au.created_at desc
        limit 20
      ) u
    )
  );
end;
$$;

create or replace function public.admin_unpublish_site(site_slug text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  update public.sites set published_version_id = null, published_at = null where slug = lower(trim(site_slug));
  return found;
end;
$$;

create or replace function public.admin_published_sites()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  return (
    select coalesce(jsonb_agg(t order by t.published_at desc), '[]'::jsonb)
    from (
      select s.slug, s.name, u.email as owner, s.published_at
      from public.sites s join auth.users u on u.id = s.owner_id
      where s.published_version_id is not null
      order by s.published_at desc
      limit 50
    ) t
  );
end;
$$;

-- ── Permissões ─────────────────────────────────────────────────────────────

do $$
declare
  fn text;
begin
  foreach fn in array array[
    'handle_new_account()', 'affiliate_terms_version()', 'sp_date()', 'sp_midnight(date)', 'next_payout_date()',
    'valid_cpf(text)', 'valid_pix(text, text)', 'valid_social(text, text)', 'affiliate_active_count(uuid)',
    'affiliate_rate(integer)', 'recently_authenticated(integer)', 'require_admin()', 'handle_payment()',
    'record_payment(text, uuid, text, integer, integer, text, timestamptz)',
    'check_affiliate_fields(text, text, text, text, text, text, text)', 'affiliate_summary(uuid, date)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', fn);
  end loop;
  foreach fn in array array[
    'attribute_account(text)',
    'affiliate_register(text, text, text, text, text, text, text, text, text, text[])',
    'affiliate_update(text, text, text, text, text, text, text, text[])',
    'affiliate_dashboard()', 'admin_affiliates(date)', 'admin_affiliate_detail(uuid)',
    'admin_mark_payout(uuid, date)', 'admin_unmark_payout(uuid)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', fn);
    execute format('grant execute on function public.%s to authenticated', fn);
  end loop;
end $$;

grant execute on function public.record_payment(text, uuid, text, integer, integer, text, timestamptz) to service_role;
