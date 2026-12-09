-- FORGE · Cotas de IA mais enxutas (custo previsível por assinante)
--
-- Rode depois de 20261226000000_prospect_demo.sql. Pode rodar mais de uma vez.
--
--   · Sites: 1 geração de texto por site em todos os planos. Se a IA falhar, a geração volta
--     (só o servidor que fez o pedido sabe o código para devolver).
--   · Fotos com IA: cota do dia por pessoa (Explorer 3, Builder 10, Forge 18). A geração do site
--     e a troca de uma foto depois saem da mesma cota do dia.
--   · Agente: cota do mês medida em tokens, não em mensagens. 1 "mensagem média" = 20.000 créditos
--     (entrada 1, escrita em cache 1,25, leitura do cache 0,1 e saída 5 por token: o peso do preço).
--     Explorer 50, Builder 120, Forge e admin 200 mensagens médias por mês. Mensagem longa gasta mais.
--   · Laboratórios: cota do mês (Explorer 45, Builder 120, Forge e admin 360 chamadas).
--   · Prospecção: buscas de local (endereço → mapa) até 1,5× a cota de buscas do mês (era 3×).

do $$
begin
  if to_regprocedure('public.lab_quota()') is null or to_regprocedure('public.agent_send_start(uuid, text)') is null
     or to_regprocedure('public.prospect_quota()') is null or to_regprocedure('public.published_allowance(uuid)') is null then
    raise exception 'Rode antes todas as migrações até 20261226000000_prospect_demo.sql, nessa ordem, e depois esta de novo.';
  end if;
end;
$$;

-- Mês corrente em Brasília (AAAA-MM).
create or replace function public.sp_month()
returns text
language sql
stable
set search_path = ''
as $$
  select to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM');
$$;
revoke all on function public.sp_month() from public, anon, authenticated;

-- ── Sites ────────────────────────────────────────────────────────────────────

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
    then jsonb_build_object('plan', 'forge', 'sites_per_day', 3, 'ai_images_per_site', 6, 'ai_images_per_day', 18, 'ai_text_per_site', 1,
      'max_sites', 100, 'max_images', 400, 'uploads_per_day', 100, 'max_members', 5)
    when exists (select 1 from public.subscriptions where user_id = uid and status = 'active' and plan = 'builder')
    then jsonb_build_object('plan', 'builder', 'sites_per_day', 2, 'ai_images_per_site', 5, 'ai_images_per_day', 10, 'ai_text_per_site', 1,
      'max_sites', 40, 'max_images', 150, 'uploads_per_day', 50, 'max_members', 3)
    when exists (select 1 from public.subscriptions where user_id = uid and status = 'active' and plan = 'explorer')
    then jsonb_build_object('plan', 'explorer', 'sites_per_day', 1, 'ai_images_per_site', 3, 'ai_images_per_day', 3, 'ai_text_per_site', 1,
      'max_sites', 15, 'max_images', 60, 'uploads_per_day', 20, 'max_members', 1)
    else jsonb_build_object('plan', null, 'sites_per_day', 0, 'ai_images_per_site', 0, 'ai_images_per_day', 0, 'ai_text_per_site', 0,
      'max_sites', 0, 'max_images', 0, 'uploads_per_day', 0, 'max_members', 0)
  end || jsonb_build_object('max_published', public.published_allowance(uid));
$$;
revoke all on function public.site_plan_limits(uuid) from public, anon, authenticated;

-- Fotos com IA usadas hoje por quem chama: { used, limit }.
create or replace function public.site_ai_images_today()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'used', coalesce((select hits from public.rate_limits
                       where user_id = auth.uid() and bucket = 'ai_image_day:' || public.sp_today()), 0),
    'limit', coalesce((public.site_plan_limits(auth.uid()) ->> 'ai_images_per_day')::int, 0)
  );
$$;
revoke all on function public.site_ai_images_today() from public, anon;
grant execute on function public.site_ai_images_today() to authenticated;

-- Código de devolução da geração (guardado só como hash; a tabela não é lida pelo navegador).
alter table public.sites add column if not exists ai_text_pending text;
alter table public.sites add column if not exists ai_text_pending_at timestamptz;

create or replace function public.consume_site_ai_text(sid uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller jsonb := public.site_plan_limits(auth.uid());
  runs integer;
  token text := gen_random_uuid()::text;
begin
  perform public.require_site_role(sid, false);
  if (caller ->> 'ai_text_per_site')::int = 0 then
    raise exception 'plan_required';
  end if;
  if not public.hit_rate_limit('ai_text', 30, 3600) then
    raise exception 'rate_limited';
  end if;
  update public.sites
     set ai_text_runs = ai_text_runs + 1, ai_text_pending = md5(token), ai_text_pending_at = now()
   where id = sid and ai_text_runs < (caller ->> 'ai_text_per_site')::int
  returning ai_text_runs into runs;
  if runs is null then
    raise exception 'limit_ai_text';
  end if;
  return jsonb_build_object('name', (select name from public.sites where id = sid),
                            'niche', (select niche from public.sites where id = sid), 'runs', runs, 'token', token);
end;
$$;

-- A IA falhou: devolve a geração. Só com o código que o servidor recebeu, uma vez, em até 15 minutos.
create or replace function public.release_site_ai_text(sid uuid, token text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_site_role(sid, false);
  update public.sites
     set ai_text_runs = greatest(ai_text_runs - 1, 0), ai_text_pending = null, ai_text_pending_at = null
   where id = sid and ai_text_pending is not null and ai_text_pending = md5(coalesce(token, ''))
     and ai_text_pending_at > now() - interval '15 minutes';
  return found;
end;
$$;
revoke all on function public.release_site_ai_text(uuid, text) from public, anon;
grant execute on function public.release_site_ai_text(uuid, text) to authenticated;

-- Foto com IA: sai da cota do dia de quem pede (gerar o site ou trocar uma foto depois).
create or replace function public.reserve_site_image(sid uuid, image_source text, image_ext text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  owner uuid;
  owner_limits jsonb;
  caller jsonb := public.site_plan_limits(auth.uid());
  new_id uuid := gen_random_uuid();
  new_path text;
begin
  perform public.require_site_role(sid, false);
  if image_source not in ('upload', 'ai') or image_ext not in ('webp', 'png', 'jpg') then
    raise exception 'invalid_image';
  end if;
  select owner_id into owner from public.sites where id = sid;
  owner_limits := public.site_plan_limits(owner);
  if (select count(*) from public.site_images where owner_id = owner) >= (owner_limits ->> 'max_images')::int then
    raise exception 'limit_images_total';
  end if;
  if image_source = 'upload' then
    if not public.hit_rate_limit('upload:' || public.sp_today(), greatest((caller ->> 'uploads_per_day')::int, 20), 172800) then
      raise exception 'limit_uploads_per_day';
    end if;
  else
    if coalesce((caller ->> 'ai_images_per_day')::int, 0) = 0 then
      raise exception 'plan_required';
    end if;
    if not public.hit_rate_limit('ai_image', 40, 3600) then
      raise exception 'rate_limited';
    end if;
    if not public.hit_rate_limit('ai_image_day:' || public.sp_today(), (caller ->> 'ai_images_per_day')::int, 172800) then
      raise exception 'limit_ai_images_day';
    end if;
    update public.sites set ai_images = ai_images + 1 where id = sid;
  end if;
  new_path := owner::text || '/' || new_id::text || '.' || image_ext;
  insert into public.site_images (id, owner_id, site_id, path, source, created_by)
  values (new_id, owner, sid, new_path, image_source, uid);
  return jsonb_build_object('id', new_id, 'path', new_path);
end;
$$;

create or replace function public.get_site(sid uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  role text := public.require_site_role(sid, false);
begin
  return (
    select jsonb_build_object(
      'id', s.id, 'name', s.name, 'niche', s.niche, 'doc', s.doc, 'revision', s.revision,
      'role', role, 'owner_id', s.owner_id, 'slug', s.slug, 'published_at', s.published_at,
      'published_number', (select v.number from public.site_versions v where v.id = s.published_version_id),
      'ai_text_runs', s.ai_text_runs, 'ai_images', s.ai_images,
      'limits', public.site_plan_limits(s.owner_id),
      'images_today', public.site_ai_images_today()
    )
    from public.sites s where s.id = sid
  );
end;
$$;

-- ── Agente: cota do mês em tokens ────────────────────────────────────────────

create table if not exists public.ai_usage_month (
  user_id uuid not null references auth.users (id) on delete cascade,
  month text not null check (month ~ '^\d{4}-\d{2}$'),
  agent_credits bigint not null default 0 check (agent_credits >= 0),
  agent_tokens_in bigint not null default 0,
  agent_tokens_out bigint not null default 0,
  primary key (user_id, month)
);
alter table public.ai_usage_month enable row level security;
revoke all on table public.ai_usage_month from anon, authenticated;

-- Mensagens médias por mês de quem chama (0 = sem acesso). 1 mensagem média = 20.000 créditos.
create or replace function public.agent_quota()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when public.is_verified_admin() then 200
    when exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'active' and plan = 'forge') then 200
    when exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'active' and plan = 'builder') then 120
    when exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'active' and plan = 'explorer') then 50
    else 0
  end;
$$;
revoke all on function public.agent_quota() from public, anon, authenticated;

-- Uso do mês: { used, limit, credits, budget, period } (used e limit em mensagens médias, com 1 casa).
create or replace function public.agent_usage()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with u as (
    select coalesce((select agent_credits from public.ai_usage_month
                      where user_id = auth.uid() and month = public.sp_month()), 0) as credits,
           public.agent_quota() as quota
  )
  select jsonb_build_object(
    'used', round(u.credits / 20000.0, 1),
    'limit', u.quota,
    'credits', u.credits,
    'budget', u.quota::bigint * 20000,
    'period', 'month'
  ) from u;
$$;
revoke all on function public.agent_usage() from public, anon;
grant execute on function public.agent_usage() to authenticated;

-- Soma o gasto de uma resposta (chamado pelo servidor depois da IA, mesmo se ela falhar no meio).
create or replace function public.agent_add_usage(tokens_in integer, cache_write integer, cache_read integer, tokens_out integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  t_in bigint := greatest(0, least(coalesce(tokens_in, 0), 5000000));
  t_cw bigint := greatest(0, least(coalesce(cache_write, 0), 5000000));
  t_cr bigint := greatest(0, least(coalesce(cache_read, 0), 5000000));
  t_out bigint := greatest(0, least(coalesce(tokens_out, 0), 5000000));
  credits bigint;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  credits := ceil(t_in + t_cw * 1.25 + t_cr * 0.1 + t_out * 5)::bigint;
  insert into public.ai_usage_month as m (user_id, month, agent_credits, agent_tokens_in, agent_tokens_out)
  values (uid, public.sp_month(), credits, t_in + t_cw + t_cr, t_out)
  on conflict (user_id, month) do update
    set agent_credits = m.agent_credits + excluded.agent_credits,
        agent_tokens_in = m.agent_tokens_in + excluded.agent_tokens_in,
        agent_tokens_out = m.agent_tokens_out + excluded.agent_tokens_out;
  return public.agent_usage();
end;
$$;
revoke all on function public.agent_add_usage(integer, integer, integer, integer) from public, anon;
grant execute on function public.agent_add_usage(integer, integer, integer, integer) to authenticated;

-- Começa uma rodada: confere plano, saldo do mês e limites; cria a conversa (cid null) e grava a pergunta.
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
  spent bigint;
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

  select coalesce((select agent_credits from public.ai_usage_month where user_id = uid and month = public.sp_month()), 0) into spent;
  if spent >= quota::bigint * 20000 then
    raise exception 'limit_agent_monthly';
  end if;
  if not public.hit_rate_limit('agent_burst', 6, 60) then
    raise exception 'rate_limited';
  end if;

  if conv is null then
    insert into public.agent_conversations (user_id, title)
    values (uid, left(regexp_replace(body, '\s+', ' ', 'g'), 80))
    returning id into conv;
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
                         where m.conversation_id = conv order by m.id desc limit 12) h),
    'usage', public.agent_usage()
  );
end;
$$;

-- ── Laboratórios: cota do mês ────────────────────────────────────────────────

create or replace function public.lab_quota()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when public.is_verified_admin() then 360
    when exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'active' and plan = 'forge') then 360
    when exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'active' and plan = 'builder') then 120
    when exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'active' and plan = 'explorer') then 45
    else 0
  end;
$$;
revoke all on function public.lab_quota() from public, anon, authenticated;

create or replace function public.lab_usage()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'used', coalesce((select hits from public.rate_limits where user_id = auth.uid() and bucket = 'lab_m:' || public.sp_month()), 0),
    'limit', public.lab_quota(),
    'period', 'month'
  );
$$;

create or replace function public.lab_start(p_lab text, p_calls integer, p_system text, p_prompt text, p_system_b text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  quota integer := public.lab_quota();
  v_bucket text := 'lab_m:' || public.sp_month();
  used integer;
  run uuid;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if quota = 0 then
    raise exception 'plan_required';
  end if;
  if p_lab is null or p_lab !~ '^[a-z0-9][a-z0-9-]{1,39}$' or p_calls is null or p_calls not between 1 and 6 then
    raise exception 'invalid_run';
  end if;
  if char_length(coalesce(p_system, '')) > 8000 or char_length(coalesce(p_prompt, '')) > 8000 or char_length(coalesce(p_system_b, '')) > 8000 then
    raise exception 'too_long';
  end if;

  -- a chave do balde muda no dia 1º (Brasília)
  insert into public.rate_limits as r (user_id, bucket, window_start, hits)
  values (uid, v_bucket, now(), 0)
  on conflict (user_id, bucket) do nothing;
  update public.rate_limits set hits = hits + p_calls
   where user_id = uid and bucket = v_bucket and hits + p_calls <= quota
  returning hits into used;
  if used is null then
    raise exception 'limit_reached';
  end if;

  insert into public.lab_runs (user_id, lab, calls, system, prompt, system_b)
  values (uid, p_lab, p_calls, coalesce(p_system, ''), coalesce(p_prompt, ''), p_system_b)
  returning id into run;
  return jsonb_build_object('run_id', run, 'usage', jsonb_build_object('used', used, 'limit', quota, 'period', 'month'));
end;
$$;

create or replace function public.lab_finish(p_run uuid, p_ok boolean, p_result jsonb, p_passed boolean, p_tokens_in integer, p_tokens_out integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  r public.lab_runs;
begin
  select * into r from public.lab_runs
   where id = p_run and user_id = uid and status = 'pending' and created_at > now() - interval '15 minutes'
   for update;
  if r.id is null then
    raise exception 'not_found';
  end if;
  if p_result is not null and (jsonb_typeof(p_result) <> 'array' or pg_column_size(p_result) > 60000) then
    raise exception 'invalid_run';
  end if;

  if coalesce(p_ok, false) then
    update public.lab_runs
       set status = 'done', result = p_result, passed = p_passed, finished_at = now(),
           tokens_in = greatest(coalesce(p_tokens_in, 0), 0), tokens_out = greatest(coalesce(p_tokens_out, 0), 0)
     where id = r.id;
    if coalesce(p_passed, false) and r.lab <> 'playground' then
      insert into public.lab_progress (user_id, lab) values (uid, r.lab) on conflict (user_id, lab) do nothing;
    end if;
  else
    update public.lab_runs set status = 'failed', finished_at = now() where id = r.id;
    update public.rate_limits set hits = greatest(hits - r.calls, 0)
     where user_id = uid and bucket = 'lab_m:' || to_char(r.created_at at time zone 'America/Sao_Paulo', 'YYYY-MM');
  end if;
  return public.lab_usage();
end;
$$;

-- ── Prospecção: buscas de local até 1,5× a cota ──────────────────────────────

create or replace function public.consume_prospect_geocode()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  current_month date := date_trunc('month', now() at time zone 'America/Sao_Paulo')::date;
  allowed integer := ceil(public.prospect_quota() * 1.5)::int;
  used integer;
begin
  if uid is null or allowed = 0 then
    return false;
  end if;
  insert into public.prospect_usage (user_id, month) values (uid, current_month)
  on conflict (user_id, month) do nothing;
  update public.prospect_usage
     set geocodes = geocodes + 1
   where user_id = uid and month = current_month and geocodes < allowed
  returning geocodes into used;
  return used is not null;
end;
$$;
