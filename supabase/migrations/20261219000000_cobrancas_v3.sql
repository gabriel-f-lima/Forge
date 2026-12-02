-- FORGE · Cobranças v3: custo por venda (lucro, margem, ticket médio), venda lançada fora do Asaas,
-- modo "só acompanhar" (sem chave de API: só o webhook) e avisos no celular quando uma venda é paga.
-- Pode rodar mais de uma vez.

do $$
begin
  if not exists (select 1 from pg_proc where proname = 'pay_overview' and prosrc like '%upcoming%') then
    raise exception 'Rode antes as migrações 20261215000000_cobrancas.sql e 20261216000000_cobrancas_v2.sql e depois esta de novo.';
  end if;
end;
$$;

-- ── custo e venda fora do Asaas ──
alter table public.pay_charges add column if not exists cost_cents integer
  check (cost_cents is null or cost_cents between 0 and 100000000);
alter table public.pay_charges drop constraint if exists pay_charges_origin_check;
alter table public.pay_charges add constraint pay_charges_origin_check check (origin in ('forge', 'asaas', 'manual'));

-- ── modo só acompanhar: sem chave guardada ──
alter table public.pay_connections add column if not exists mode text not null default 'full';
alter table public.pay_connections drop constraint if exists pay_connections_mode_check;
alter table public.pay_connections add constraint pay_connections_mode_check check (
  (mode = 'full' and key_cipher is not null and key_hint is not null and environment is not null)
  or (mode = 'watch' and key_cipher is null and key_hint is null)
);
alter table public.pay_connections alter column key_cipher drop not null;
alter table public.pay_connections alter column key_hint drop not null;
alter table public.pay_connections alter column environment drop not null;

-- Trocar "só acompanhar" por chave completa: o upsert passa a conexão para o modo completo.
create or replace function public.pay_connect(
  p_key_cipher text, p_key_hint text, p_environment text, p_account_name text,
  p_webhook_cipher text, p_webhook_hash text, p_pix_ok boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old text;
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if not public.pay_allowed() then raise exception 'plan_required'; end if;
  select webhook_id into v_old from public.pay_connections where user_id = auth.uid();
  insert into public.pay_connections as c (user_id, key_cipher, key_hint, environment, account_name, webhook_cipher, webhook_hash, pix_ok)
  values (auth.uid(), p_key_cipher, p_key_hint, p_environment, nullif(left(trim(coalesce(p_account_name, '')), 120), ''), p_webhook_cipher, p_webhook_hash, p_pix_ok)
  on conflict (user_id) do update set
    key_cipher = excluded.key_cipher, key_hint = excluded.key_hint, environment = excluded.environment,
    account_name = excluded.account_name, webhook_cipher = excluded.webhook_cipher, webhook_hash = excluded.webhook_hash,
    webhook_id = null, webhook_last_at = null, pix_ok = excluded.pix_ok, mode = 'full', updated_at = now()
  returning c.id into v_id;
  return jsonb_build_object('id', v_id, 'previous_webhook_id', v_old);
end;
$$;

create or replace function public.pay_secret()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('id', id, 'key_cipher', key_cipher, 'webhook_cipher', webhook_cipher, 'webhook_id', webhook_id, 'environment', environment, 'mode', mode)
  from public.pay_connections where user_id = auth.uid();
$$;

-- Limites por pessoa: + resumo por IA (10 por dia) e teste do aviso no celular (10 por hora).
create or replace function public.pay_rate(p_action text)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select case p_action
    when 'connect' then public.hit_rate_limit('pay:connect', 10, 3600)
    when 'charge' then public.hit_rate_limit('pay:charge', 60, 3600)
    when 'summary' then public.hit_rate_limit('pay:summary', 10, 86400)
    when 'push_test' then public.hit_rate_limit('pay:push_test', 10, 3600)
    else public.hit_rate_limit('pay:other', 300, 3600)
  end;
$$;
revoke all on function public.pay_rate(text) from public, anon;
grant execute on function public.pay_rate(text) to authenticated;

-- Totais com custo: lucro = líquido recebido − custos; ticket médio = recebido ÷ vendas.
create or replace function public.pay_totals(p_user uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with today as (select (now() at time zone 'America/Sao_Paulo')::date as d),
  paid as (
    select * from public.pay_charges
    where user_id = p_user and kind = 'payment' and status in ('RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH')
      and paid_on >= date_trunc('month', (select d from today))::date
  )
  select jsonb_build_object(
    'received_month', coalesce((select sum(value_cents) from paid), 0),
    'received_month_net', coalesce((select sum(coalesce(net_cents, value_cents)) from paid), 0),
    'count_month', (select count(*) from paid),
    'cost_month', coalesce((select sum(cost_cents) from paid), 0),
    'costed_month', (select count(*) from paid where cost_cents is not null),
    'manual_month', coalesce((select sum(value_cents) from paid where origin = 'manual'), 0),
    'pending', coalesce(sum(value_cents) filter (where kind = 'payment' and status in ('PENDING', 'AWAITING_RISK_ANALYSIS')), 0),
    'overdue', coalesce(sum(value_cents) filter (where kind = 'payment' and status = 'OVERDUE'), 0),
    'mrr', coalesce(sum(value_cents) filter (where kind = 'subscription' and status = 'ACTIVE'), 0),
    'active_subscriptions', count(*) filter (where kind = 'subscription' and status = 'ACTIVE')
  )
  from public.pay_charges
  where user_id = p_user;
$$;
revoke all on function public.pay_totals(uuid) from public, anon, authenticated;

create or replace function public.pay_overview()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with conn as (select * from public.pay_connections where user_id = auth.uid()),
  today as (select (now() at time zone 'America/Sao_Paulo')::date as d),
  months as (
    select to_char(d, 'YYYY-MM') as month, d::date as start, (d + interval '1 month')::date as stop
    from generate_series(
      date_trunc('month', (select d from today))::date - interval '11 months',
      date_trunc('month', (select d from today))::date,
      interval '1 month'
    ) d
  ),
  mine as (select * from public.pay_charges where user_id = auth.uid())
  select case when not public.pay_allowed() then null else jsonb_build_object(
    'connection', (select jsonb_build_object(
        'id', id, 'mode', mode, 'key_hint', key_hint, 'environment', environment, 'account_name', account_name,
        'webhook', webhook_id is not null, 'webhook_last_at', webhook_last_at, 'pix_ok', pix_ok, 'created_at', created_at
      ) from conn),
    'totals', public.pay_totals(auth.uid()),
    -- 12 meses (o mais antigo primeiro): recebido pela data do pagamento; a receber e vencido pelo vencimento
    'months', (select coalesce(jsonb_agg(jsonb_build_object(
        'month', m.month,
        'received', coalesce((select sum(c.value_cents) from mine c where c.kind = 'payment'
                     and c.status in ('RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH') and c.paid_on >= m.start and c.paid_on < m.stop), 0),
        'received_net', coalesce((select sum(coalesce(c.net_cents, c.value_cents)) from mine c where c.kind = 'payment'
                     and c.status in ('RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH') and c.paid_on >= m.start and c.paid_on < m.stop), 0),
        'count', (select count(*) from mine c where c.kind = 'payment'
                     and c.status in ('RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH') and c.paid_on >= m.start and c.paid_on < m.stop),
        'pending', coalesce((select sum(c.value_cents) from mine c where c.kind = 'payment'
                     and c.status in ('PENDING', 'AWAITING_RISK_ANALYSIS') and c.due_date >= m.start and c.due_date < m.stop), 0),
        'overdue', coalesce((select sum(c.value_cents) from mine c where c.kind = 'payment'
                     and c.status = 'OVERDUE' and c.due_date >= m.start and c.due_date < m.stop), 0)
      ) order by m.month), '[]'::jsonb) from months m),
    -- o que vence nos próximos 30 dias (inclui hoje), do mais próximo ao mais distante
    'upcoming', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', c.id, 'asaas_id', c.asaas_id, 'customer_name', c.customer_name, 'customer_phone', c.customer_phone,
        'description', c.description, 'value_cents', c.value_cents, 'due_date', c.due_date, 'billing_type', c.billing_type,
        'invoice_url', c.invoice_url, 'subscription_ref', c.subscription_ref
      ) order by c.due_date, c.created_at), '[]'::jsonb)
      from (select * from mine where kind = 'payment' and status in ('PENDING', 'AWAITING_RISK_ANALYSIS')
              and due_date between (select d from today) and (select d from today) + 30
            order by due_date, created_at limit 8) c),
    'upcoming_total', coalesce((select sum(value_cents) from mine where kind = 'payment' and status in ('PENDING', 'AWAITING_RISK_ANALYSIS')
              and due_date between (select d from today) and (select d from today) + 30), 0),
    -- atrasadas (para o lembrete no WhatsApp), da mais antiga
    'late', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', c.id, 'asaas_id', c.asaas_id, 'customer_name', c.customer_name, 'customer_phone', c.customer_phone,
        'description', c.description, 'value_cents', c.value_cents, 'due_date', c.due_date, 'billing_type', c.billing_type,
        'invoice_url', c.invoice_url, 'subscription_ref', c.subscription_ref
      ) order by c.due_date), '[]'::jsonb)
      from (select * from mine where kind = 'payment' and status = 'OVERDUE' order by due_date limit 8) c),
    'charges', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', c.id, 'kind', c.kind, 'origin', c.origin, 'asaas_id', c.asaas_id, 'subscription_ref', c.subscription_ref,
        'customer_name', c.customer_name, 'customer_phone', c.customer_phone, 'description', c.description,
        'billing_type', c.billing_type, 'value_cents', c.value_cents, 'net_cents', c.net_cents, 'due_date', c.due_date,
        'status', c.status, 'invoice_url', c.invoice_url, 'site_id', c.site_id, 'site_name', s.name, 'paid_on', c.paid_on,
        'cost_cents', c.cost_cents, 'created_at', c.created_at
      ) order by c.created_at desc), '[]'::jsonb)
      from (select * from mine order by created_at desc limit 100) c
      left join public.sites s on s.id = c.site_id),
    'sites', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name) order by updated_at desc), '[]'::jsonb)
      from (select id, name, updated_at from public.sites where owner_id = auth.uid() order by updated_at desc limit 50) x)
  ) end;
$$;

revoke all on function public.pay_overview() from public, anon;
grant execute on function public.pay_overview() to authenticated;

-- Custo de uma venda (o que você gastou para entregar). Nulo apaga o custo.
create or replace function public.pay_charge_cost(p_id uuid, p_cost integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if not public.pay_allowed() then raise exception 'plan_required'; end if;
  if p_cost is not null and p_cost not between 0 and 100000000 then raise exception 'invalid_cost'; end if;
  update public.pay_charges set cost_cents = p_cost, updated_at = now()
  where id = p_id and user_id = auth.uid() and kind = 'payment';
  if not found then raise exception 'not_found'; end if;
end;
$$;

-- Venda feita fora do Asaas (dinheiro, outra maquininha): entra como recebida na data informada.
create or replace function public.pay_manual_add(p jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_value integer;
  v_cost integer;
  v_day date;
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if not public.pay_allowed() then raise exception 'plan_required'; end if;
  if not exists (select 1 from public.pay_connections where user_id = auth.uid()) then raise exception 'not_connected'; end if;
  begin
    v_value := (p->>'value_cents')::integer;
    v_cost := nullif(p->>'cost_cents', '')::integer;
    v_day := coalesce(nullif(p->>'paid_on', '')::date, v_today);
  exception when others then
    raise exception 'invalid_manual';
  end;
  if v_value is null or v_value not between 1 and 100000000 or (v_cost is not null and v_cost not between 0 and 100000000)
     or v_day > v_today or v_day < v_today - 366
     or char_length(coalesce(p->>'description', '')) not between 1 and 200
     or char_length(coalesce(p->>'customer_name', '')) > 120 then
    raise exception 'invalid_manual';
  end if;
  if not public.hit_rate_limit('pay_manual', 120, 3600) then raise exception 'rate_limited'; end if;
  insert into public.pay_charges (user_id, kind, origin, asaas_id, customer_name, description, billing_type, value_cents, net_cents, status, paid_on, cost_cents)
  values (
    auth.uid(), 'payment', 'manual', 'manual_' || replace(gen_random_uuid()::text, '-', ''),
    nullif(trim(p->>'customer_name'), ''), trim(p->>'description'), 'MANUAL', v_value, v_value, 'RECEIVED_IN_CASH', v_day, v_cost
  )
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.pay_manual_delete(p_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.pay_charges where id = p_id and user_id = auth.uid() and origin = 'manual';
$$;

-- Só acompanhar: conexão sem chave; as vendas chegam pelo webhook criado à mão no Asaas.
create or replace function public.pay_watch_connect(p_webhook_cipher text, p_webhook_hash text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if not public.pay_allowed() then raise exception 'plan_required'; end if;
  if exists (select 1 from public.pay_connections where user_id = auth.uid()) then raise exception 'already_connected'; end if;
  if not public.pay_rate('connect') then raise exception 'rate_limited'; end if;
  insert into public.pay_connections (user_id, mode, webhook_cipher, webhook_hash)
  values (auth.uid(), 'watch', p_webhook_cipher, p_webhook_hash)
  returning id into v_id;
  return jsonb_build_object('id', v_id);
end;
$$;

-- ── avisos no celular (Web Push) ──
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- https; 127.0.0.1 só para o serviço falso dos testes (o servidor ainda confere o host)
  endpoint text not null unique check ((endpoint ~ '^https://' or endpoint ~ '^http://127\.0\.0\.1:[0-9]+/') and char_length(endpoint) <= 800),
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{16,32}$'),
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user on public.push_subscriptions (user_id);
-- avisos esperando envio: só existem por instantes (o servidor pega e apaga)
create table if not exists public.push_outbox (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) <= 80),
  body text not null check (char_length(body) <= 200),
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
alter table public.push_outbox enable row level security;
revoke all on public.push_subscriptions, public.push_outbox from anon, authenticated;

create or replace function public.push_subscribe(p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if (select count(*) from public.push_subscriptions where user_id = auth.uid()) >= 10
     and not exists (select 1 from public.push_subscriptions where endpoint = p_endpoint) then
    raise exception 'too_many_devices';
  end if;
  if not public.hit_rate_limit('push_subscribe', 30, 3600) then raise exception 'rate_limited'; end if;
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth) values (auth.uid(), p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, created_at = now();
end;
$$;

create or replace function public.push_unsubscribe(p_endpoint text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_subscriptions where endpoint = p_endpoint and user_id = auth.uid();
$$;

-- Aparelhos da própria conta (para o "Enviar teste").
create or replace function public.push_my_devices()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('endpoint', endpoint, 'p256dh', p256dh, 'auth', auth)), '[]'::jsonb)
  from public.push_subscriptions where user_id = auth.uid();
$$;

-- O webhook (com o token certo) pega os avisos pendentes da conta e os aparelhos para enviar.
-- Sem aviso pendente, não devolve aparelho nenhum.
create or replace function public.push_claim(p_conn uuid, p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_msgs jsonb;
begin
  if p_conn is null or coalesce(p_token, '') = '' or char_length(p_token) > 255 then return null; end if;
  select user_id into v_user from public.pay_connections
  where id = p_conn and webhook_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
  if v_user is null then return null; end if;
  with gone as (
    delete from public.push_outbox where user_id = v_user returning title, body, created_at
  )
  select coalesce(jsonb_agg(jsonb_build_object('title', title, 'body', body) order by created_at), '[]'::jsonb) into v_msgs
  from gone where created_at > now() - interval '10 minutes';
  if jsonb_array_length(v_msgs) = 0 then return null; end if;
  return jsonb_build_object(
    'messages', v_msgs,
    'devices', (select coalesce(jsonb_agg(jsonb_build_object('endpoint', endpoint, 'p256dh', p256dh, 'auth', auth)), '[]'::jsonb)
                from public.push_subscriptions where user_id = v_user)
  );
end;
$$;

-- Aparelho que o serviço de push disse que não existe mais (404/410): o webhook apaga.
create or replace function public.push_forget(p_conn uuid, p_token text, p_endpoint text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_subscriptions s
  using public.pay_connections c
  where c.id = p_conn and c.webhook_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex')
    and s.user_id = c.user_id and s.endpoint = p_endpoint;
$$;

-- Venda paga vira aviso pendente (gatilho: funciona para o webhook e para a conferência).
create or replace function public.pay_notify_paid()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.kind = 'payment' and new.origin <> 'manual' and new.status in ('RECEIVED', 'CONFIRMED')
     and (tg_op = 'INSERT' or old.status is distinct from new.status and old.status not in ('RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH'))
     and exists (select 1 from public.push_subscriptions where user_id = new.user_id) then
    insert into public.push_outbox (user_id, title, body)
    values (
      new.user_id,
      'Pagamento recebido',
      left('R$ ' || replace(replace(replace(to_char(new.value_cents / 100.0, 'FM999G999G990D00'), ',', '#'), '.', ','), '#', '.')
        || coalesce(' · ' || new.customer_name, '') || coalesce(' · ' || new.description, ''), 200)
    );
  end if;
  return new;
end;
$$;
drop trigger if exists pay_notify_paid on public.pay_charges;
create trigger pay_notify_paid after insert or update of status on public.pay_charges
  for each row execute function public.pay_notify_paid();

revoke all on function public.pay_notify_paid() from public, anon, authenticated;
revoke all on function public.pay_charge_cost(uuid, integer) from public, anon;
revoke all on function public.pay_manual_add(jsonb) from public, anon;
revoke all on function public.pay_manual_delete(uuid) from public, anon;
revoke all on function public.pay_watch_connect(text, text) from public, anon;
revoke all on function public.push_subscribe(text, text, text) from public, anon;
revoke all on function public.push_unsubscribe(text) from public, anon;
revoke all on function public.push_my_devices() from public, anon;
grant execute on function public.pay_charge_cost(uuid, integer) to authenticated;
grant execute on function public.pay_manual_add(jsonb) to authenticated;
grant execute on function public.pay_manual_delete(uuid) to authenticated;
grant execute on function public.pay_watch_connect(text, text) to authenticated;
grant execute on function public.push_subscribe(text, text, text) to authenticated;
grant execute on function public.push_unsubscribe(text) to authenticated;
grant execute on function public.push_my_devices() to authenticated;
-- o webhook usa a chave pública (anon), conferindo o token da conexão
revoke all on function public.push_claim(uuid, text) from public;
revoke all on function public.push_forget(uuid, text, text) from public;
grant execute on function public.push_claim(uuid, text) to anon, authenticated;
grant execute on function public.push_forget(uuid, text, text) to anon, authenticated;
