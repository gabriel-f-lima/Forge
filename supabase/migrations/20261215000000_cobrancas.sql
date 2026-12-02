-- FORGE · Cobranças: a pessoa conecta o próprio Asaas e cobra os clientes dela pela FORGE.
--
-- O dinheiro vai direto para a conta Asaas da pessoa: a FORGE só cria as cobranças (Pix ou
-- cartão, avulsas ou mensais) com a chave dela e mostra o andamento das vendas.
-- A chave de API fica cifrada (AES-GCM, segredo INTEGRATIONS_SECRET do servidor): o banco
-- guarda só o texto cifrado e os 4 últimos caracteres, para a pessoa reconhecer a chave.
-- O webhook que a FORGE cria na conta da pessoa manda um token próprio; o banco guarda só o
-- hash (SHA-256) para conferir e o token cifrado (para mostrar a quem criar o webhook à mão).
-- Desconectar apaga a chave e o histórico guardado aqui (nada muda na conta Asaas).
-- Pode rodar mais de uma vez.

do $$
begin
  if to_regprocedure('public.is_verified_admin()') is null or to_regprocedure('public.hit_rate_limit(text, integer, integer)') is null then
    raise exception 'Rode antes as migrações até a 20261214 e depois esta de novo.';
  end if;
end;
$$;

create table if not exists public.pay_connections (
  user_id uuid primary key references auth.users (id) on delete cascade,
  -- identificador público da conexão (vai no endereço do webhook; não revela a pessoa)
  id uuid not null unique default gen_random_uuid(),
  key_cipher text not null check (char_length(key_cipher) between 20 and 2000),
  key_hint text not null check (char_length(key_hint) = 4),
  environment text not null check (environment in ('production', 'sandbox')),
  account_name text check (account_name is null or char_length(account_name) <= 120),
  webhook_cipher text not null check (char_length(webhook_cipher) between 20 and 2000),
  webhook_hash text not null check (webhook_hash ~ '^[0-9a-f]{64}$'),
  webhook_id text check (webhook_id is null or webhook_id ~ '^[A-Za-z0-9_-]{1,80}$'),
  webhook_last_at timestamptz,
  pix_ok boolean,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pay_charges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('payment', 'subscription')),
  -- forge: criada pela FORGE (ou gerada por uma assinatura criada aqui); asaas: chegou pelo webhook
  origin text not null default 'forge' check (origin in ('forge', 'asaas')),
  asaas_id text not null check (asaas_id ~ '^[A-Za-z0-9_-]{3,80}$'),
  subscription_ref text check (subscription_ref is null or subscription_ref ~ '^[A-Za-z0-9_-]{3,80}$'),
  customer_name text check (customer_name is null or char_length(customer_name) <= 120),
  customer_phone text check (customer_phone is null or customer_phone ~ '^[0-9]{10,13}$'),
  description text check (description is null or char_length(description) <= 200),
  billing_type text not null check (billing_type ~ '^[A-Z_]{2,20}$'),
  value_cents integer not null check (value_cents between 1 and 100000000),
  net_cents integer check (net_cents is null or net_cents between 0 and 100000000),
  due_date date,
  status text not null check (status ~ '^[A-Z_]{2,40}$'),
  invoice_url text check (invoice_url is null or (invoice_url ~ '^https://' and char_length(invoice_url) <= 300)),
  site_id uuid references public.sites (id) on delete set null,
  paid_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, asaas_id)
);
create index if not exists pay_charges_user_idx on public.pay_charges (user_id, created_at desc);
create index if not exists pay_charges_sub_idx on public.pay_charges (user_id, subscription_ref) where subscription_ref is not null;

alter table public.pay_connections enable row level security;
alter table public.pay_charges enable row level security;
revoke all on public.pay_connections, public.pay_charges from anon, authenticated;

-- Cobranças fazem parte dos planos pagos (Builder e Forge) e do admin.
create or replace function public.pay_allowed()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_verified_admin()
    or exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'active' and plan in ('builder', 'forge'));
$$;

-- Limite de pedidos ao Asaas por pessoa (protege a conta dela e o servidor da FORGE de abuso).
-- connect: 10 por hora · charge: 60 por hora · other (cancelar, Pix, conferir, webhook): 300 por hora.
create or replace function public.pay_rate(p_action text)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select case p_action
    when 'connect' then public.hit_rate_limit('pay:connect', 10, 3600)
    when 'charge' then public.hit_rate_limit('pay:charge', 60, 3600)
    else public.hit_rate_limit('pay:other', 300, 3600)
  end;
$$;

-- Totais do painel: recebido no mês (bruto e líquido), a receber, vencido e receita mensal das assinaturas.
create or replace function public.pay_totals(p_user uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with today as (select (now() at time zone 'America/Sao_Paulo')::date as d)
  select jsonb_build_object(
    'received_month', coalesce(sum(value_cents) filter (where kind = 'payment' and status in ('RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH')
                       and paid_on >= date_trunc('month', (select d from today))::date), 0),
    'received_month_net', coalesce(sum(coalesce(net_cents, value_cents)) filter (where kind = 'payment' and status in ('RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH')
                       and paid_on >= date_trunc('month', (select d from today))::date), 0),
    'pending', coalesce(sum(value_cents) filter (where kind = 'payment' and status in ('PENDING', 'AWAITING_RISK_ANALYSIS')), 0),
    'overdue', coalesce(sum(value_cents) filter (where kind = 'payment' and status = 'OVERDUE'), 0),
    'mrr', coalesce(sum(value_cents) filter (where kind = 'subscription' and status = 'ACTIVE'), 0),
    'active_subscriptions', count(*) filter (where kind = 'subscription' and status = 'ACTIVE')
  )
  from public.pay_charges
  where user_id = p_user;
$$;

-- Tudo da tela de Cobranças: conexão (sem segredos), totais, gráfico de 6 meses, cobranças e sites.
create or replace function public.pay_overview()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with conn as (select * from public.pay_connections where user_id = auth.uid()),
  months as (
    select to_char(d, 'YYYY-MM') as month, d::date as start, (d + interval '1 month')::date as stop
    from generate_series(
      date_trunc('month', (now() at time zone 'America/Sao_Paulo'))::date - interval '5 months',
      date_trunc('month', (now() at time zone 'America/Sao_Paulo'))::date,
      interval '1 month'
    ) d
  )
  select case when not public.pay_allowed() then null else jsonb_build_object(
    'connection', (select jsonb_build_object(
        'id', id, 'key_hint', key_hint, 'environment', environment, 'account_name', account_name,
        'webhook', webhook_id is not null, 'webhook_last_at', webhook_last_at, 'pix_ok', pix_ok, 'created_at', created_at
      ) from conn),
    'totals', public.pay_totals(auth.uid()),
    'months', (select coalesce(jsonb_agg(jsonb_build_object(
        'month', m.month,
        'received', coalesce((select sum(c.value_cents) from public.pay_charges c where c.user_id = auth.uid() and c.kind = 'payment'
                     and c.status in ('RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH') and c.paid_on >= m.start and c.paid_on < m.stop), 0),
        'pending', coalesce((select sum(c.value_cents) from public.pay_charges c where c.user_id = auth.uid() and c.kind = 'payment'
                     and c.status in ('PENDING', 'AWAITING_RISK_ANALYSIS') and c.due_date >= m.start and c.due_date < m.stop), 0),
        'overdue', coalesce((select sum(c.value_cents) from public.pay_charges c where c.user_id = auth.uid() and c.kind = 'payment'
                     and c.status = 'OVERDUE' and c.due_date >= m.start and c.due_date < m.stop), 0)
      ) order by m.month), '[]'::jsonb) from months m),
    'charges', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', c.id, 'kind', c.kind, 'origin', c.origin, 'asaas_id', c.asaas_id, 'subscription_ref', c.subscription_ref,
        'customer_name', c.customer_name, 'customer_phone', c.customer_phone, 'description', c.description,
        'billing_type', c.billing_type, 'value_cents', c.value_cents, 'net_cents', c.net_cents, 'due_date', c.due_date,
        'status', c.status, 'invoice_url', c.invoice_url, 'site_id', c.site_id, 'site_name', s.name, 'paid_on', c.paid_on,
        'created_at', c.created_at
      ) order by c.created_at desc), '[]'::jsonb)
      from (select * from public.pay_charges where user_id = auth.uid() order by created_at desc limit 100) c
      left join public.sites s on s.id = c.site_id),
    'sites', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name) order by updated_at desc), '[]'::jsonb)
      from (select id, name, updated_at from public.sites where owner_id = auth.uid() order by updated_at desc limit 50) x)
  ) end;
$$;

-- Resumo para o Painel (leve): conectado e totais.
create or replace function public.pay_summary()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when not public.pay_allowed() then null else jsonb_build_object(
    'connected', exists (select 1 from public.pay_connections where user_id = auth.uid()),
    'totals', public.pay_totals(auth.uid())
  ) end;
$$;

-- Textos cifrados da própria conexão. Só o servidor (com INTEGRATIONS_SECRET) consegue abrir.
-- Não exige plano: quem perdeu o plano ainda consegue desconectar.
create or replace function public.pay_secret()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('id', id, 'key_cipher', key_cipher, 'webhook_cipher', webhook_cipher, 'webhook_id', webhook_id, 'environment', environment)
  from public.pay_connections where user_id = auth.uid();
$$;

-- Conecta (ou troca a chave). Mantém o mesmo id público; devolve o webhook antigo para o servidor apagar.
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
    webhook_id = null, webhook_last_at = null, pix_ok = excluded.pix_ok, updated_at = now()
  returning c.id into v_id;
  return jsonb_build_object('id', v_id, 'previous_webhook_id', v_old);
end;
$$;

create or replace function public.pay_set_webhook(p_webhook_id text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.pay_connections set webhook_id = p_webhook_id, updated_at = now() where user_id = auth.uid();
$$;

create or replace function public.pay_set_pix(p_pix_ok boolean)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.pay_connections set pix_ok = p_pix_ok, updated_at = now() where user_id = auth.uid();
$$;

-- Desconecta: apaga a chave e o histórico guardado na FORGE.
create or replace function public.pay_disconnect()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.pay_charges where user_id = auth.uid();
  delete from public.pay_connections where user_id = auth.uid();
$$;

-- Guarda uma cobrança (ou assinatura) que o servidor acabou de criar no Asaas da pessoa.
-- Se o aviso do Asaas chegou antes, completa a linha com os dados do cliente.
create or replace function public.pay_charge_save(p jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_site uuid := nullif(p->>'site_id', '')::uuid;
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if not public.pay_allowed() then raise exception 'plan_required'; end if;
  if not exists (select 1 from public.pay_connections where user_id = auth.uid()) then raise exception 'not_connected'; end if;
  if v_site is not null and public.site_role(v_site) is null then v_site := null; end if;
  insert into public.pay_charges as c (
    user_id, kind, origin, asaas_id, subscription_ref, customer_name, customer_phone, description,
    billing_type, value_cents, due_date, status, invoice_url, site_id
  ) values (
    auth.uid(), p->>'kind', 'forge', p->>'asaas_id', nullif(p->>'subscription_ref', ''), nullif(left(p->>'customer_name', 120), ''),
    nullif(p->>'customer_phone', ''), nullif(left(p->>'description', 200), ''), p->>'billing_type', (p->>'value_cents')::integer,
    nullif(p->>'due_date', '')::date, coalesce(nullif(p->>'status', ''), 'PENDING'), nullif(p->>'invoice_url', ''), v_site
  )
  on conflict (user_id, asaas_id) do update set
    origin = 'forge', kind = excluded.kind, subscription_ref = coalesce(excluded.subscription_ref, c.subscription_ref),
    customer_name = excluded.customer_name, customer_phone = excluded.customer_phone,
    description = coalesce(excluded.description, c.description), site_id = excluded.site_id,
    invoice_url = coalesce(c.invoice_url, excluded.invoice_url), updated_at = now()
  returning c.id into v_id;
  return v_id;
end;
$$;

-- Atualiza a situação de cobranças da própria pessoa (conferência ao abrir a tela e cancelamentos).
create or replace function public.pay_charge_sync(p_items jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item jsonb;
  v_n integer := 0;
begin
  if auth.uid() is null or jsonb_typeof(p_items) <> 'array' then return 0; end if;
  for v_item in select * from jsonb_array_elements(p_items) limit 50 loop
    if coalesce(v_item->>'status', '') !~ '^[A-Z_]{2,40}$' then continue; end if;
    update public.pay_charges set
      status = v_item->>'status',
      net_cents = coalesce(nullif(v_item->>'net_cents', '')::integer, net_cents),
      paid_on = coalesce(nullif(v_item->>'paid_on', '')::date, paid_on),
      invoice_url = coalesce(nullif(v_item->>'invoice_url', ''), invoice_url),
      updated_at = now()
    where user_id = auth.uid() and asaas_id = v_item->>'asaas_id';
    if found then v_n := v_n + 1; end if;
  end loop;
  return v_n;
end;
$$;

-- Aviso do Asaas da pessoa (chamado pela rota do webhook, sem sessão). Só vale com o token certo
-- daquela conexão. Devolve false para token errado; dado estranho é ignorado (true), para o Asaas
-- não reenviar sem fim.
create or replace function public.pay_webhook(p_conn uuid, p_token text, p_event text, p_data jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_id text := p_data->>'id';
  v_sub text := nullif(p_data->>'subscription', '');
  v_status text;
  v_value integer;
  v_parent public.pay_charges;
begin
  if p_conn is null or coalesce(p_token, '') = '' or char_length(p_token) > 255 then return false; end if;
  select user_id into v_user from public.pay_connections
  where id = p_conn and webhook_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
  if v_user is null then return false; end if;
  update public.pay_connections set webhook_last_at = now() where user_id = v_user;

  if coalesce(v_id, '') !~ '^[A-Za-z0-9_-]{3,80}$' or jsonb_typeof(p_data) <> 'object' then return true; end if;
  if v_sub is not null and v_sub !~ '^[A-Za-z0-9_-]{3,80}$' then v_sub := null; end if;
  v_value := round(coalesce((p_data->>'value')::numeric, 0) * 100)::integer;

  if p_event like 'PAYMENT\_%' then
    v_status := case when p_event = 'PAYMENT_DELETED' or (p_data->>'deleted')::boolean then 'DELETED' else p_data->>'status' end;
    if coalesce(v_status, '') !~ '^[A-Z_]{2,40}$' then return true; end if;
    if exists (select 1 from public.pay_charges where user_id = v_user and asaas_id = v_id) then
      update public.pay_charges set
        status = v_status,
        value_cents = case when v_value between 1 and 100000000 then v_value else value_cents end,
        net_cents = coalesce(round((p_data->>'netValue')::numeric * 100)::integer, net_cents),
        due_date = coalesce(nullif(p_data->>'dueDate', '')::date, due_date),
        paid_on = coalesce(nullif(p_data->>'clientPaymentDate', '')::date, nullif(p_data->>'paymentDate', '')::date, paid_on),
        invoice_url = coalesce(case when p_data->>'invoiceUrl' ~ '^https://' then left(p_data->>'invoiceUrl', 300) end, invoice_url),
        updated_at = now()
      where user_id = v_user and asaas_id = v_id;
      return true;
    end if;
    if v_value not between 1 and 100000000 then return true; end if;
    -- cobrança nova: se veio de uma assinatura criada na FORGE, herda cliente, descrição e site
    if v_sub is not null then
      select * into v_parent from public.pay_charges where user_id = v_user and asaas_id = v_sub and kind = 'subscription';
    end if;
    insert into public.pay_charges (
      user_id, kind, origin, asaas_id, subscription_ref, customer_name, customer_phone, description, billing_type,
      value_cents, net_cents, due_date, status, invoice_url, site_id, paid_on
    ) values (
      v_user, 'payment', coalesce(v_parent.origin, 'asaas'), v_id, v_sub, v_parent.customer_name, v_parent.customer_phone,
      coalesce(v_parent.description, nullif(left(p_data->>'description', 200), '')),
      case when p_data->>'billingType' ~ '^[A-Z_]{2,20}$' then p_data->>'billingType' else 'UNDEFINED' end,
      v_value, round((p_data->>'netValue')::numeric * 100)::integer, nullif(p_data->>'dueDate', '')::date, v_status,
      case when p_data->>'invoiceUrl' ~ '^https://' then left(p_data->>'invoiceUrl', 300) end, v_parent.site_id,
      coalesce(nullif(p_data->>'clientPaymentDate', '')::date, nullif(p_data->>'paymentDate', '')::date)
    )
    on conflict (user_id, asaas_id) do nothing;
    return true;
  end if;

  if p_event like 'SUBSCRIPTION\_%' then
    v_status := case
      when p_event = 'SUBSCRIPTION_DELETED' or (p_data->>'deleted')::boolean then 'DELETED'
      when p_event = 'SUBSCRIPTION_INACTIVATED' then 'INACTIVE'
      else p_data->>'status' end;
    if coalesce(v_status, '') !~ '^[A-Z_]{2,40}$' then return true; end if;
    if exists (select 1 from public.pay_charges where user_id = v_user and asaas_id = v_id) then
      update public.pay_charges set
        status = v_status,
        value_cents = case when v_value between 1 and 100000000 then v_value else value_cents end,
        due_date = coalesce(nullif(p_data->>'nextDueDate', '')::date, due_date),
        updated_at = now()
      where user_id = v_user and asaas_id = v_id;
    elsif v_value between 1 and 100000000 then
      insert into public.pay_charges (user_id, kind, origin, asaas_id, description, billing_type, value_cents, due_date, status)
      values (
        v_user, 'subscription', 'asaas', v_id, nullif(left(p_data->>'description', 200), ''),
        case when p_data->>'billingType' ~ '^[A-Z_]{2,20}$' then p_data->>'billingType' else 'UNDEFINED' end,
        v_value, nullif(p_data->>'nextDueDate', '')::date, v_status
      )
      on conflict (user_id, asaas_id) do nothing;
    end if;
    return true;
  end if;
  return true;
exception
  -- data ou número fora do formato: ignora o aviso (não derruba o webhook)
  when invalid_text_representation or invalid_datetime_format or datetime_field_overflow or numeric_value_out_of_range or check_violation then
    return true;
end;
$$;

revoke all on function public.pay_allowed() from public, anon, authenticated;
revoke all on function public.pay_totals(uuid) from public, anon, authenticated;
revoke all on function public.pay_rate(text) from public, anon;
grant execute on function public.pay_rate(text) to authenticated;
revoke all on function public.pay_overview() from public, anon;
grant execute on function public.pay_overview() to authenticated;
revoke all on function public.pay_summary() from public, anon;
grant execute on function public.pay_summary() to authenticated;
revoke all on function public.pay_secret() from public, anon;
grant execute on function public.pay_secret() to authenticated;
revoke all on function public.pay_connect(text, text, text, text, text, text, boolean) from public, anon;
grant execute on function public.pay_connect(text, text, text, text, text, text, boolean) to authenticated;
revoke all on function public.pay_set_webhook(text) from public, anon;
grant execute on function public.pay_set_webhook(text) to authenticated;
revoke all on function public.pay_set_pix(boolean) from public, anon;
grant execute on function public.pay_set_pix(boolean) to authenticated;
revoke all on function public.pay_disconnect() from public, anon;
grant execute on function public.pay_disconnect() to authenticated;
revoke all on function public.pay_charge_save(jsonb) from public, anon;
grant execute on function public.pay_charge_save(jsonb) to authenticated;
revoke all on function public.pay_charge_sync(jsonb) from public, anon;
grant execute on function public.pay_charge_sync(jsonb) to authenticated;
-- o webhook chega sem sessão: a prova é o token da conexão
revoke all on function public.pay_webhook(uuid, text, text, jsonb) from public;
grant execute on function public.pay_webhook(uuid, text, text, jsonb) to anon, authenticated;
