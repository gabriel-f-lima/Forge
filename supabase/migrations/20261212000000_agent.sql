-- FORGE · Agente FORGE (conversas com a IA)
--
-- Rode depois de 20261211000000_billing_status_prices.sql. Pode rodar mais de uma vez.
--
-- Conversas e mensagens ficam em tabelas fechadas (RLS ligado, sem acesso direto do
-- navegador). Tudo passa por funções que conferem o dono, o plano e os limites:
--   · por dia (horário de Brasília): Builder 50 mensagens, Forge 120, admin 300;
--   · no máximo 6 mensagens por minuto;
--   · até 100 conversas por pessoa (a mais antiga sai quando passa) e 200 mensagens por conversa;
--   · conversas paradas há 180 dias são apagadas sozinhas.
-- A resposta da IA só é gravada se houver uma pergunta esperando por ela.

do $$
begin
  if to_regprocedure('public.hit_rate_limit(text, integer, integer)') is null
     or to_regprocedure('public.is_verified_admin()') is null then
    raise exception 'Rode antes as migrações até a 20261211 e depois esta de novo.';
  end if;
end;
$$;

create table if not exists public.agent_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists agent_conversations_user_idx on public.agent_conversations (user_id, updated_at desc);

create table if not exists public.agent_messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.agent_conversations (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 24000),
  tokens_in integer,
  tokens_out integer,
  created_at timestamptz not null default now()
);
create index if not exists agent_messages_conversation_idx on public.agent_messages (conversation_id, id);

alter table public.agent_conversations enable row level security;
alter table public.agent_messages enable row level security;
revoke all on table public.agent_conversations, public.agent_messages from anon, authenticated;

-- Mensagens por dia de quem chama (0 = sem acesso).
create or replace function public.agent_quota()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when public.is_verified_admin() then 300
    when exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'active' and plan = 'forge') then 120
    when exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'active' and plan = 'builder') then 50
    else 0
  end;
$$;

-- Uso de hoje: { used, limit }.
create or replace function public.agent_usage()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'used', coalesce((select hits from public.rate_limits
                       where user_id = auth.uid() and bucket = 'agent:' || public.sp_today()), 0),
    'limit', public.agent_quota()
  );
$$;

create or replace function public.agent_conversations_list()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'title', c.title, 'updated_at', c.updated_at)
                            order by c.updated_at desc), '[]'::jsonb)
    from public.agent_conversations c
   where c.user_id = auth.uid();
$$;

-- Uma conversa com as mensagens (só do dono; null se não existir).
create or replace function public.agent_conversation(cid uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', c.id, 'title', c.title, 'updated_at', c.updated_at,
    'messages', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'role', m.role, 'content', m.content,
                   'created_at', m.created_at) order by m.id), '[]'::jsonb)
                   from public.agent_messages m where m.conversation_id = c.id))
    from public.agent_conversations c
   where c.id = cid and c.user_id = auth.uid();
$$;

-- Começa uma rodada: confere plano e limites, cria a conversa (cid null) e grava a pergunta.
-- Devolve o histórico recente para o servidor mandar à IA.
create or replace function public.agent_send_start(cid uuid, content text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  quota integer := public.agent_quota();
  conv uuid := cid;
  body text := btrim(coalesce(content, ''));
  last_role text;
  last_at timestamptz;
  last_id bigint;
  total integer;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if quota = 0 then
    raise exception 'plan_required';
  end if;
  if char_length(body) = 0 or char_length(body) > 8000 then
    raise exception 'invalid_message';
  end if;

  if conv is not null then
    if not exists (select 1 from public.agent_conversations where id = conv and user_id = uid) then
      raise exception 'not_found';
    end if;
    select m.id, m.role, m.created_at into last_id, last_role, last_at
      from public.agent_messages m where m.conversation_id = conv order by m.id desc limit 1;
    if last_role = 'user' then
      -- resposta ainda chegando; uma pergunta sem resposta há mais de 2 minutos é de uma rodada que falhou
      if last_at > now() - interval '2 minutes' then
        raise exception 'agent_busy';
      end if;
      delete from public.agent_messages where id = last_id;
    end if;
    select count(*) into total from public.agent_messages where conversation_id = conv;
    if total >= 200 then
      raise exception 'conversation_full';
    end if;
  end if;

  if not public.hit_rate_limit('agent_burst', 6, 60) then
    raise exception 'rate_limited';
  end if;
  if not public.hit_rate_limit('agent:' || public.sp_today(), quota, 172800) then
    raise exception 'limit_agent_daily';
  end if;

  if conv is null then
    insert into public.agent_conversations (user_id, title)
    values (uid, left(regexp_replace(body, '\s+', ' ', 'g'), 80))
    returning id into conv;
    -- até 100 conversas: as mais antigas saem
    delete from public.agent_conversations
     where user_id = uid
       and id in (select id from public.agent_conversations where user_id = uid order by updated_at desc offset 100);
  end if;

  insert into public.agent_messages (conversation_id, role, content) values (conv, 'user', body);
  update public.agent_conversations set updated_at = now() where id = conv;

  return jsonb_build_object(
    'conversation_id', conv,
    'title', (select title from public.agent_conversations where id = conv),
    'history', (select coalesce(jsonb_agg(jsonb_build_object('role', h.role, 'content', h.content) order by h.id), '[]'::jsonb)
                  from (select m.id, m.role, m.content from public.agent_messages m
                         where m.conversation_id = conv order by m.id desc limit 24) h),
    'usage', public.agent_usage()
  );
end;
$$;

-- Grava a resposta da IA. Só se a última mensagem for uma pergunta esperando resposta.
create or replace function public.agent_save_reply(cid uuid, content text, tokens_in integer, tokens_out integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  body text := btrim(coalesce(content, ''));
  last_role text;
begin
  if not exists (select 1 from public.agent_conversations where id = cid and user_id = auth.uid()) then
    raise exception 'not_found';
  end if;
  if char_length(body) = 0 then
    raise exception 'invalid_message';
  end if;
  select m.role into last_role from public.agent_messages m where m.conversation_id = cid order by m.id desc limit 1;
  if last_role is distinct from 'user' then
    raise exception 'no_pending_turn';
  end if;
  insert into public.agent_messages (conversation_id, role, content, tokens_in, tokens_out)
  values (cid, 'assistant', left(body, 24000),
          greatest(0, least(coalesce(tokens_in, 0), 10000000)), greatest(0, least(coalesce(tokens_out, 0), 10000000)));
  update public.agent_conversations set updated_at = now() where id = cid;
end;
$$;

-- A IA falhou: tira a pergunta sem resposta (a tela devolve o texto para a caixa). O limite não volta.
create or replace function public.agent_turn_failed(cid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  last_id bigint;
  last_role text;
  remaining integer;
begin
  if not exists (select 1 from public.agent_conversations where id = cid and user_id = auth.uid()) then
    raise exception 'not_found';
  end if;
  select m.id, m.role into last_id, last_role from public.agent_messages m where m.conversation_id = cid order by m.id desc limit 1;
  if last_role = 'user' then
    delete from public.agent_messages where id = last_id;
  end if;
  select count(*) into remaining from public.agent_messages where conversation_id = cid;
  if remaining = 0 then
    delete from public.agent_conversations where id = cid;
  end if;
end;
$$;

create or replace function public.agent_conversation_rename(cid uuid, new_title text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  t text := left(btrim(regexp_replace(coalesce(new_title, ''), '\s+', ' ', 'g')), 80);
begin
  if char_length(t) = 0 then
    raise exception 'invalid_title';
  end if;
  update public.agent_conversations set title = t where id = cid and user_id = auth.uid();
  if not found then
    raise exception 'not_found';
  end if;
end;
$$;

create or replace function public.agent_conversation_delete(cid uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.agent_conversations where id = cid and user_id = auth.uid();
$$;

do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.agent_quota()', 'public.agent_usage()', 'public.agent_conversations_list()',
    'public.agent_conversation(uuid)', 'public.agent_send_start(uuid, text)',
    'public.agent_save_reply(uuid, text, integer, integer)', 'public.agent_turn_failed(uuid)',
    'public.agent_conversation_rename(uuid, text)', 'public.agent_conversation_delete(uuid)'
  ] loop
    execute format('revoke all on function %s from public, anon', fn);
    execute format('grant execute on function %s to authenticated', fn);
  end loop;
end;
$$;
-- a cota é só para uso interno das outras funções
revoke all on function public.agent_quota() from authenticated;

-- Conversas paradas há 180 dias são apagadas (todo dia, de madrugada).
-- Se falhar, ative o pg_cron em Database → Extensions e rode de novo.
create extension if not exists pg_cron;
select cron.schedule(
  'forge-limpar-agente',
  '47 3 * * *',
  $$ delete from public.agent_conversations where updated_at < now() - interval '180 days'; $$
);
