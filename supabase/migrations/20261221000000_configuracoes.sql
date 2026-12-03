-- FORGE · Configurações: perfil, entradas recentes, avisos, meus dados, recibos, arrependimento e suporte
--
-- Rode depois de 20261220000000_funil.sql. Pode rodar mais de uma vez.
--
-- O que entra:
--   * profiles: o nome de exibição da pessoa (a plataforma nunca mostra o e-mail no lugar do nome);
--   * account_signins + settings_sessions(): entradas recentes (navegador e começo do IP anotados no login,
--     porque o login passa pelo servidor) e quantos aparelhos seguem conectados;
--   * notify_prefs: quais avisos no celular a pessoa quer (venda paga, cobrança vencida);
--   * my_data_export(): tudo o que a FORGE guarda da pessoa, em JSON, sem chaves nem segredos;
--   * settings_plan(): plano, uso do mês, recibos e se ainda dá para desistir (7 dias);
--   * arrependimento: o servidor estorna no Asaas e encerra o plano na hora (billing_server);
--   * support_tickets: formulário de suporte (com a tela e o navegador, se a pessoa deixar) e
--     resposta pelo admin.
-- Como o resto do banco: tabelas fechadas (RLS sem políticas) e acesso só pelas funções.

do $$
begin
  if to_regclass('public.crm_leads') is null then
    raise exception 'Rode antes a migração 20261220000000_funil.sql e depois esta de novo.';
  end if;
end;
$$;

-- ── Tabelas ──────────────────────────────────────────────────────────────

create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) between 2 and 60),
  updated_at timestamptz not null default now()
);

-- entradas recentes: o servidor anota no login o navegador e só o começo do IP (as 20 últimas)
create table if not exists public.account_signins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  session_id uuid,
  user_agent text check (char_length(user_agent) <= 300),
  ip_prefix text check (char_length(ip_prefix) <= 60),
  method text not null check (method in ('email', 'google')),
  created_at timestamptz not null default now()
);
create index if not exists account_signins_user_idx on public.account_signins (user_id, created_at desc);

create table if not exists public.notify_prefs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  sale_paid boolean not null default true,
  charge_overdue boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  topic text not null check (topic in ('duvida', 'problema', 'cobranca', 'sugestao', 'outro')),
  message text not null check (char_length(message) between 10 and 4000),
  page text check (char_length(page) <= 200),
  browser text check (char_length(browser) <= 300),
  status text not null default 'aberto' check (status in ('aberto', 'respondido', 'fechado')),
  reply text check (char_length(reply) <= 4000),
  replied_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists support_tickets_user_idx on public.support_tickets (user_id, created_at desc);
create index if not exists support_tickets_status_idx on public.support_tickets (status, created_at);

-- recibos: valor e data de cada pagamento do plano (os antigos ficam sem e usam o valor do pedido)
alter table public.billing_applied add column if not exists gross_cents integer check (gross_cents >= 0);
alter table public.billing_applied add column if not exists paid_at timestamptz;

-- arrependimento (art. 49 do CDC): um pedido por vez; 'pending' enquanto o servidor estorna no Asaas
create table if not exists public.billing_withdrawals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  orders uuid[] not null,
  payments text[] not null,
  cents integer not null check (cents >= 0),
  status text not null default 'pending' check (status in ('pending', 'done')),
  requested_at timestamptz not null default now(),
  done_at timestamptz
);
create index if not exists billing_withdrawals_user_idx on public.billing_withdrawals (user_id, requested_at desc);

alter table public.profiles enable row level security;
alter table public.account_signins enable row level security;
alter table public.notify_prefs enable row level security;
alter table public.support_tickets enable row level security;
alter table public.billing_withdrawals enable row level security;
revoke all on table public.profiles, public.account_signins, public.notify_prefs, public.support_tickets, public.billing_withdrawals from anon, authenticated;

-- ── Perfil ───────────────────────────────────────────────────────────────

-- Contexto da conta (uma consulta por página): agora também com o nome de exibição.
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
    'admin_verified', public.is_verified_admin(),
    'display_name', (select display_name from public.profiles where user_id = auth.uid())
  );
$$;

-- Nome de exibição: 2 a 60 letras, sem e-mail nem endereço de site. Vazio apaga.
create or replace function public.profile_save(p_name text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  v text := nullif(regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g'), '');
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if not public.hit_rate_limit('profile:save', 30, 3600) then
    raise exception 'rate_limited';
  end if;
  if v is not null and (char_length(v) < 2 or char_length(v) > 60 or v ~ '@' or v ~* '(https?://|www\.)' or v !~ '[[:alpha:]]') then
    raise exception 'invalid_name';
  end if;
  insert into public.profiles (user_id, display_name, updated_at) values (uid, v, now())
  on conflict (user_id) do update set display_name = excluded.display_name, updated_at = now();
  return v;
end;
$$;

-- ── Segurança: aparelhos com sessão aberta ───────────────────────────────

-- Anota uma entrada (chamado pelo servidor logo depois do login, já com a sessão nova).
-- O IP chega cortado pela metade; o banco confere de novo e guarda só isso.
create or replace function public.signin_record(p_ua text, p_ip text, p_method text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  sid uuid := nullif(auth.jwt() ->> 'session_id', '')::uuid;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if p_method not in ('email', 'google') then
    raise exception 'invalid_method';
  end if;
  if p_ip is not null and p_ip !~ '^[0-9a-f]{1,4}([.:][0-9a-f]{1,4})?[.:](x\.x|…)$' then
    p_ip := null;
  end if;
  if not public.hit_rate_limit('signin:record', 30, 3600) then
    return;
  end if;
  if sid is not null and exists (select 1 from public.account_signins where user_id = uid and session_id = sid) then
    return;
  end if;
  insert into public.account_signins (user_id, session_id, user_agent, ip_prefix, method)
  values (uid, sid, nullif(left(btrim(coalesce(p_ua, '')), 300), ''), p_ip, p_method);
  delete from public.account_signins where user_id = uid and id not in (
    select id from public.account_signins where user_id = uid order by created_at desc limit 20);
end;
$$;

-- Entradas recentes e aparelhos conectados, só da própria pessoa. "Este aparelho" vem do
-- session_id do token; "conectado" vem de auth.sessions (só leitura). Se o banco não deixar
-- ler auth.sessions, a tela mostra as entradas sem dizer quais seguem conectadas.
create or replace function public.settings_sessions()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  current_sid uuid := nullif(auth.jwt() ->> 'session_id', '')::uuid;
  active uuid[];
  readable boolean := true;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  begin
    select coalesce(array_agg(s.id), '{}') into active
      from auth.sessions s where s.user_id = uid and (s.not_after is null or s.not_after > now());
  exception when others then
    readable := false;
    active := '{}';
  end;
  return jsonb_build_object(
    'available', readable,
    'others', case when readable then (select count(*) from unnest(active) a where a is distinct from current_sid) end,
    'signins', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'current', i.session_id is not null and i.session_id = current_sid,
               'active', case when readable then i.session_id = any (active) end,
               'user_agent', i.user_agent, 'ip', i.ip_prefix, 'method', i.method, 'created_at', i.created_at
             ) order by i.created_at desc), '[]'::jsonb)
        from (select * from public.account_signins where user_id = uid order by created_at desc limit 10) i
    ),
    'last_sign_in_at', (select last_sign_in_at from auth.users where id = uid)
  );
end;
$$;

-- ── Avisos no celular ────────────────────────────────────────────────────

create or replace function public.notify_prefs_get()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'sale_paid', coalesce((select sale_paid from public.notify_prefs where user_id = auth.uid()), true),
    'charge_overdue', coalesce((select charge_overdue from public.notify_prefs where user_id = auth.uid()), false),
    'devices', (select count(*) from public.push_subscriptions where user_id = auth.uid())
  );
$$;

create or replace function public.notify_prefs_save(p_sale_paid boolean, p_charge_overdue boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if not public.hit_rate_limit('notify:save', 60, 3600) then
    raise exception 'rate_limited';
  end if;
  insert into public.notify_prefs (user_id, sale_paid, charge_overdue, updated_at)
  values (uid, coalesce(p_sale_paid, true), coalesce(p_charge_overdue, false), now())
  on conflict (user_id) do update set sale_paid = excluded.sale_paid, charge_overdue = excluded.charge_overdue, updated_at = now();
  return public.notify_prefs_get();
end;
$$;

-- Venda paga (e, se a pessoa quiser, cobrança vencida) vira aviso pendente. Respeita as escolhas.
create or replace function public.pay_notify_paid()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  prefs public.notify_prefs;
  money text;
begin
  if new.kind <> 'payment' or new.origin = 'manual'
     or not exists (select 1 from public.push_subscriptions where user_id = new.user_id) then
    return new;
  end if;
  select * into prefs from public.notify_prefs where user_id = new.user_id;
  money := 'R$ ' || replace(replace(replace(to_char(new.value_cents / 100.0, 'FM999G999G990D00'), ',', '#'), '.', ','), '#', '.');
  if new.status in ('RECEIVED', 'CONFIRMED')
     and (tg_op = 'INSERT' or old.status is distinct from new.status and old.status not in ('RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH'))
     and coalesce(prefs.sale_paid, true) then
    insert into public.push_outbox (user_id, title, body)
    values (new.user_id, 'Pagamento recebido',
      left(money || coalesce(' · ' || new.customer_name, '') || coalesce(' · ' || new.description, ''), 200));
  elsif new.status = 'OVERDUE' and tg_op = 'UPDATE' and old.status is distinct from 'OVERDUE'
     and coalesce(prefs.charge_overdue, false) then
    insert into public.push_outbox (user_id, title, body)
    values (new.user_id, 'Cobrança vencida',
      left(money || coalesce(' · ' || new.customer_name, '') || coalesce(' · ' || new.description, ''), 200));
  end if;
  return new;
end;
$$;

-- ── Meus dados (LGPD, art. 18) ───────────────────────────────────────────

-- Tudo o que a FORGE guarda da pessoa. Fica de fora o que é segredo ou de outra pessoa:
-- chave e webhook do Asaas (cifrados), aparelhos de aviso (endereço do navegador) e
-- identificadores internos do Asaas. No máximo 3 por hora.
create or replace function public.my_data_export()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if not public.hit_rate_limit('data:export', 3, 3600) then
    raise exception 'rate_limited';
  end if;
  return jsonb_build_object(
    'gerado_em', now(),
    'conta', (select jsonb_build_object('id', u.id, 'email', u.email, 'criada_em', u.created_at, 'ultimo_login', u.last_sign_in_at)
                from auth.users u where u.id = uid),
    'perfil', (select to_jsonb(p) - 'user_id' from public.profiles p where p.user_id = uid),
    'avisos', public.notify_prefs_get(),
    'entradas_recentes', (select coalesce(jsonb_agg(jsonb_build_object('em', i.created_at, 'navegador', i.user_agent, 'ip', i.ip_prefix, 'como', i.method)
                            order by i.created_at desc), '[]'::jsonb) from public.account_signins i where i.user_id = uid),
    'assinatura', (select to_jsonb(s) - 'user_id' - 'asaas_customer_id' - 'asaas_subscription_id' from public.subscriptions s where s.user_id = uid),
    'hospedagem', (select to_jsonb(h) - 'user_id' - 'asaas_customer_id' - 'asaas_subscription_id' from public.hosting_subscriptions h where h.user_id = uid),
    'pedidos', (select coalesce(jsonb_agg(to_jsonb(o) - 'user_id' - 'asaas_checkout_id' - 'asaas_subscription_id' order by o.created_at), '[]'::jsonb)
                  from public.billing_orders o where o.user_id = uid),
    'pagamentos', (select coalesce(jsonb_agg(jsonb_build_object('id', a.payment_id, 'produto', o.product, 'valor_centavos', a.gross_cents,
                     'pago_em', coalesce(a.paid_at, a.applied_at)) order by a.applied_at), '[]'::jsonb)
                     from public.billing_applied a join public.billing_orders o on o.id = a.order_id where o.user_id = uid),
    'arrependimentos', (select coalesce(jsonb_agg(to_jsonb(w) - 'user_id' order by w.requested_at), '[]'::jsonb)
                          from public.billing_withdrawals w where w.user_id = uid),
    'sites', (select coalesce(jsonb_agg(to_jsonb(s) - 'owner_id' order by s.created_at), '[]'::jsonb) from public.sites s where s.owner_id = uid),
    'imagens_dos_sites', (select coalesce(jsonb_agg(to_jsonb(i) - 'owner_id' order by i.created_at), '[]'::jsonb) from public.site_images i where i.owner_id = uid),
    'conversas_do_agente', (select coalesce(jsonb_agg(jsonb_build_object('titulo', c.title, 'criada_em', c.created_at,
                              'mensagens', (select coalesce(jsonb_agg(jsonb_build_object('quem', m.role, 'texto', m.content, 'em', m.created_at) order by m.created_at), '[]'::jsonb)
                                             from public.agent_messages m where m.conversation_id = c.id)) order by c.created_at), '[]'::jsonb)
                              from public.agent_conversations c where c.user_id = uid),
    'laboratorios', jsonb_build_object(
      'rodadas', (select coalesce(jsonb_agg(to_jsonb(r) - 'user_id' order by r.created_at), '[]'::jsonb) from public.lab_runs r where r.user_id = uid),
      'concluidos', (select coalesce(jsonb_agg(to_jsonb(p) - 'user_id'), '[]'::jsonb) from public.lab_progress p where p.user_id = uid)),
    'prospeccao', jsonb_build_object(
      'uso_por_mes', (select coalesce(jsonb_agg(to_jsonb(u) - 'user_id' order by u.month), '[]'::jsonb) from public.prospect_usage u where u.user_id = uid),
      'buscas_salvas', (select coalesce(jsonb_agg(to_jsonb(q) - 'user_id' order by q.created_at), '[]'::jsonb) from public.prospect_saved_queries q where q.user_id = uid)),
    'cobrancas', jsonb_build_object(
      'conexao', (select jsonb_build_object('conta', c.account_name, 'ambiente', c.environment, 'final_da_chave', c.key_hint, 'ligada_em', c.created_at)
                    from public.pay_connections c where c.user_id = uid),
      'vendas', (select coalesce(jsonb_agg(to_jsonb(ch) - 'user_id' order by ch.created_at), '[]'::jsonb) from public.pay_charges ch where ch.user_id = uid)),
    'funil', jsonb_build_object(
      'clientes', (select coalesce(jsonb_agg(to_jsonb(l) - 'owner_id' order by l.created_at), '[]'::jsonb) from public.crm_leads l where l.owner_id = uid),
      'tarefas', (select coalesce(jsonb_agg(to_jsonb(t) - 'owner_id' order by t.created_at), '[]'::jsonb) from public.crm_tasks t where t.owner_id = uid),
      'notas', (select coalesce(jsonb_agg(to_jsonb(n) - 'owner_id' order by n.created_at), '[]'::jsonb) from public.crm_notes n where n.owner_id = uid),
      'historico', (select coalesce(jsonb_agg(to_jsonb(e) order by e.created_at), '[]'::jsonb)
                      from public.crm_events e join public.crm_leads l on l.id = e.lead_id where l.owner_id = uid)),
    'afiliado', (select to_jsonb(a) - 'user_id' from public.affiliates a where a.user_id = uid),
    'origem_da_conta', (select to_jsonb(o) - 'user_id' - 'affiliate_id' from public.account_origins o where o.user_id = uid),
    'suporte', (select coalesce(jsonb_agg(to_jsonb(t) - 'user_id' order by t.created_at), '[]'::jsonb) from public.support_tickets t where t.user_id = uid)
  );
end;
$$;

-- ── Plano: uso do mês, recibos e arrependimento ──────────────────────────

-- Pedidos que ainda dá para desistir: ativos e com o 1º pagamento há menos de 7 dias.
-- Quem já desistiu nos últimos 12 meses resolve pelo suporte (evita o vai e volta).
create or replace function public.billing_withdrawal_options(p_user uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with firsts as (
    select o.id, o.product, o.method, o.first_cents, o.asaas_subscription_id, min(a.applied_at) as first_at
      from public.billing_orders o join public.billing_applied a on a.order_id = o.id
     where o.user_id = p_user and o.status = 'active'
     group by o.id
  ), open as (
    select f.*, (select coalesce(sum(coalesce(a.gross_cents, f.first_cents)), 0) from public.billing_applied a where a.order_id = f.id) as cents
      from firsts f where f.first_at > now() - interval '7 days'
  )
  select jsonb_build_object(
    'blocked', exists (select 1 from public.billing_withdrawals where user_id = p_user and status = 'done' and done_at > now() - interval '12 months'),
    'pending', exists (select 1 from public.billing_withdrawals where user_id = p_user and status = 'pending'),
    'orders', coalesce((select jsonb_agg(jsonb_build_object('order', id, 'product', product, 'method', method, 'cents', cents,
                          'deadline', first_at + interval '7 days') order by first_at) from open), '[]'::jsonb)
  );
$$;

-- Tela do plano (uma leitura): situação, uso, recibos e arrependimento.
create or replace function public.settings_plan()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  month_start timestamptz := date_trunc('month', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo';
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  return jsonb_build_object(
    'status', public.billing_my_status(),
    'usage', jsonb_build_object(
      'prospect', public.prospect_usage_status(),
      'agent_today', public.agent_usage(),
      'labs_today', public.lab_usage(),
      'sites', public.site_limits(),
      'month', jsonb_build_object(
        'sites_created', (select count(*) from public.sites where owner_id = uid and created_at >= month_start),
        'agent_messages', (select count(*) from public.agent_messages m join public.agent_conversations c on c.id = m.conversation_id
                            where c.user_id = uid and m.role = 'user' and m.created_at >= month_start),
        'lab_runs', (select count(*) from public.lab_runs where user_id = uid and created_at >= month_start),
        'charges', (select count(*) from public.pay_charges where user_id = uid and created_at >= month_start)
      )
    ),
    'receipts', (
      select coalesce(jsonb_agg(r order by r ->> 'paid_at' desc), '[]'::jsonb) from (
        select jsonb_build_object(
          'payment', a.payment_id,
          'product', o.product,
          'method', o.method,
          -- 1º pagamento do pedido sem valor gravado: o valor de entrada; os outros, o mensal
          'cents', coalesce(a.gross_cents, case when a.applied_at = min(a.applied_at) over (partition by a.order_id) then o.first_cents else o.monthly_cents end),
          'paid_at', coalesce(a.paid_at, a.applied_at),
          'refunded', exists (select 1 from public.payments p where p.id = a.payment_id and p.status in ('refunded', 'chargeback'))
                      or exists (select 1 from public.billing_withdrawals w where w.user_id = uid and w.status = 'done' and a.payment_id = any (w.payments))
        ) as r
        from public.billing_applied a join public.billing_orders o on o.id = a.order_id
        where o.user_id = uid
        order by a.applied_at desc
        limit 36
      ) t
    ),
    'withdrawal', public.billing_withdrawal_options(uid)
  );
end;
$$;

-- O recibo é da pessoa? (o servidor só busca no Asaas depois desta conferência)
create or replace function public.my_receipt(p_payment text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.billing_applied a join public.billing_orders o on o.id = a.order_id
     where a.payment_id = p_payment and o.user_id = auth.uid()
  );
$$;

-- Começa (ou retoma) o arrependimento: devolve os pagamentos a estornar no Asaas.
create or replace function public.billing_withdrawal_start(p_user uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  w public.billing_withdrawals;
  opts jsonb;
  order_ids uuid[];
begin
  perform pg_advisory_xact_lock(hashtext('withdrawal:' || p_user::text));
  select * into w from public.billing_withdrawals where user_id = p_user and status = 'pending' order by requested_at desc limit 1;
  if not found then
    opts := public.billing_withdrawal_options(p_user);
    if (opts ->> 'blocked')::boolean then
      raise exception 'withdrawal_blocked';
    end if;
    select coalesce(array_agg((x ->> 'order')::uuid), '{}') into order_ids from jsonb_array_elements(opts -> 'orders') x;
    if cardinality(order_ids) = 0 then
      raise exception 'withdrawal_expired';
    end if;
    insert into public.billing_withdrawals (user_id, orders, payments, cents)
    select p_user, order_ids, array_agg(a.payment_id order by a.applied_at),
           coalesce(sum(coalesce(a.gross_cents, o.first_cents)), 0)
      from public.billing_applied a join public.billing_orders o on o.id = a.order_id
     where a.order_id = any (order_ids)
    returning * into w;
  end if;
  return jsonb_build_object(
    'id', w.id,
    'cents', w.cents,
    'payments', w.payments,
    'subscriptions', (select coalesce(jsonb_agg(distinct o.asaas_subscription_id) filter (where o.asaas_subscription_id is not null), '[]'::jsonb)
                        from public.billing_orders o where o.id = any (w.orders))
  );
end;
$$;

-- Estornos feitos no Asaas: encerra o plano (e a hospedagem) na hora e fecha o pedido.
create or replace function public.billing_withdrawal_done(p_user uuid, p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  w public.billing_withdrawals;
  pay text;
begin
  select * into w from public.billing_withdrawals where id = p_id and user_id = p_user for update;
  if not found then
    raise exception 'not_found';
  end if;
  if w.status = 'pending' then
    foreach pay in array w.payments loop
      perform public.billing_refund(pay, 'refunded');
    end loop;
    update public.billing_withdrawals set status = 'done', done_at = now() where id = w.id;
  end if;
  return jsonb_build_object('cents', w.cents);
end;
$$;

-- Porta única do servidor para as funções de pagamento (agora com recibos e arrependimento).
create or replace function public.billing_server(p_secret text, p_action text, p_args jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  a jsonb := coalesce(p_args, '{}'::jsonb);
  r jsonb;
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'billing_forbidden';
  end if;
  case p_action
    when 'ping' then
      return to_jsonb('ok'::text);
    when 'event_seen' then
      insert into billing_private.events_seen (id, last_type, last_at, total)
      values (1, left(coalesce(a ->> 'type', '?'), 60), now(), 1)
      on conflict (id) do update set last_type = excluded.last_type, last_at = now(), total = billing_private.events_seen.total + 1;
      return null;
    when 'customer_full' then
      return (select jsonb_build_object('id', asaas_customer_id, 'card_ready', card_ready)
                from public.billing_customers where user_id = (a ->> 'user')::uuid);
    when 'card_ready' then
      update public.billing_customers set card_ready = true where user_id = (a ->> 'user')::uuid;
      return null;
    when 'customer' then
      return to_jsonb(public.billing_customer((a ->> 'user')::uuid));
    when 'set_customer' then
      perform public.billing_set_customer((a ->> 'user')::uuid, a ->> 'customer');
      return null;
    when 'order_create' then
      return to_jsonb(public.billing_order_create((a ->> 'user')::uuid, a ->> 'product', a ->> 'method', (a ->> 'first')::integer, (a ->> 'monthly')::integer));
    when 'order_link' then
      perform public.billing_order_link((a ->> 'order')::uuid, a ->> 'checkout', a ->> 'subscription');
      return null;
    when 'resolve' then
      return public.billing_resolve(a ->> 'subscription', a ->> 'customer', (a ->> 'value')::integer);
    when 'apply_payment' then
      r := public.billing_apply_payment((a ->> 'order')::uuid, a ->> 'payment', (a ->> 'gross')::integer, (a ->> 'net')::integer, (a ->> 'paid_at')::timestamptz);
      -- guarda valor e data para o recibo (só na 1ª vez que o pagamento é aplicado)
      if (r ->> 'applied')::boolean then
        update public.billing_applied set gross_cents = (a ->> 'gross')::integer, paid_at = (a ->> 'paid_at')::timestamptz
         where payment_id = a ->> 'payment';
      end if;
      return r;
    when 'price_updated' then
      perform public.billing_price_updated((a ->> 'order')::uuid);
      return null;
    when 'refund' then
      return public.billing_refund(a ->> 'payment', a ->> 'status');
    when 'subscription_ended' then
      perform public.billing_subscription_ended(a ->> 'subscription');
      return null;
    when 'order_subscription' then
      return to_jsonb(public.billing_order_subscription((a ->> 'user')::uuid, (a ->> 'order')::uuid));
    when 'withdrawal_start' then
      return public.billing_withdrawal_start((a ->> 'user')::uuid);
    when 'withdrawal_done' then
      return public.billing_withdrawal_done((a ->> 'user')::uuid, (a ->> 'id')::uuid);
    else
      raise exception 'billing_unknown_action';
  end case;
end;
$$;

-- ── Suporte ──────────────────────────────────────────────────────────────

create or replace function public.support_open(p_topic text, p_message text, p_page text, p_browser text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  msg text := btrim(coalesce(p_message, ''));
  new_id uuid;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if p_topic is null or p_topic not in ('duvida', 'problema', 'cobranca', 'sugestao', 'outro') then
    raise exception 'invalid_topic';
  end if;
  if char_length(msg) < 10 or char_length(msg) > 4000 then
    raise exception 'invalid_message';
  end if;
  if not public.hit_rate_limit('support:open', 6, 86400) then
    raise exception 'rate_limited';
  end if;
  insert into public.support_tickets (user_id, topic, message, page, browser)
  values (uid, p_topic, msg, nullif(left(btrim(coalesce(p_page, '')), 200), ''), nullif(left(btrim(coalesce(p_browser, '')), 300), ''))
  returning id into new_id;
  return new_id;
end;
$$;

create or replace function public.support_mine()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'topic', topic, 'message', message, 'page', page, 'status', status,
           'reply', reply, 'replied_at', replied_at, 'created_at', created_at) order by created_at desc), '[]'::jsonb)
    from (select * from public.support_tickets where user_id = auth.uid() order by created_at desc limit 30) t;
$$;

-- A pessoa encerra o próprio pedido (resolvido).
create or replace function public.support_close(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.support_tickets set status = 'fechado' where id = p_id and user_id = auth.uid();
  if not found then
    raise exception 'not_found';
  end if;
end;
$$;

-- Admin (com os 2 fatores): lista e responde. O nome mostrado é o de exibição, nunca o e-mail.
create or replace function public.admin_support_list(p_status text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_verified_admin() then
    raise exception 'forbidden';
  end if;
  return jsonb_build_object(
    'open', (select count(*) from public.support_tickets where status = 'aberto'),
    'tickets', (
      select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'topic', t.topic, 'message', t.message, 'page', t.page, 'browser', t.browser,
               'status', t.status, 'reply', t.reply, 'replied_at', t.replied_at, 'created_at', t.created_at,
               'name', (select display_name from public.profiles where user_id = t.user_id),
               'plan', (select plan from public.subscriptions where user_id = t.user_id and status = 'active')) order by t.created_at desc), '[]'::jsonb)
        from (select * from public.support_tickets
               where p_status is null or status = p_status
               order by case status when 'aberto' then 0 when 'respondido' then 1 else 2 end, created_at desc
               limit 100) t
    )
  );
end;
$$;

create or replace function public.admin_support_reply(p_id uuid, p_reply text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v text := btrim(coalesce(p_reply, ''));
begin
  if not public.is_verified_admin() then
    raise exception 'forbidden';
  end if;
  if char_length(v) < 2 or char_length(v) > 4000 then
    raise exception 'invalid_reply';
  end if;
  update public.support_tickets set reply = v, replied_at = now(), status = 'respondido' where id = p_id;
  if not found then
    raise exception 'not_found';
  end if;
end;
$$;

-- ── Permissões ───────────────────────────────────────────────────────────

revoke all on function public.billing_withdrawal_options(uuid) from public, anon, authenticated;
revoke all on function public.billing_withdrawal_start(uuid) from public, anon, authenticated;
revoke all on function public.billing_withdrawal_done(uuid, uuid) from public, anon, authenticated;
revoke all on function public.pay_notify_paid() from public, anon, authenticated;
revoke all on function public.billing_server(text, text, jsonb) from public;
grant execute on function public.billing_server(text, text, jsonb) to anon, authenticated, service_role;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.account_context()', 'public.profile_save(text)', 'public.settings_sessions()', 'public.signin_record(text, text, text)',
    'public.notify_prefs_get()', 'public.notify_prefs_save(boolean, boolean)', 'public.my_data_export()',
    'public.settings_plan()', 'public.my_receipt(text)', 'public.support_open(text, text, text, text)',
    'public.support_mine()', 'public.support_close(uuid)', 'public.admin_support_list(text)', 'public.admin_support_reply(uuid, text)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
