-- FORGE · Laboratórios: playground de prompts e experimentos guiados com IA de verdade.
--
-- Cada rodada pede ao banco N chamadas à IA (1 no playground, 2 na comparação A/B, uma por
-- amostra nos experimentos). O banco confere o plano, desconta da cota do dia e guarda a
-- rodada como "pendente"; o servidor chama a IA e fecha a rodada com o resultado. Se a IA
-- falhar, as chamadas voltam para a cota (uma vez, só de rodada pendente da própria pessoa).
-- Cota por dia (horário de Brasília): Builder 40, Forge 120, admin 120.
-- Experimento concluído fica no progresso da pessoa. Rodadas com mais de 60 dias são apagadas.
-- Pode rodar mais de uma vez.

do $$
begin
  if to_regprocedure('public.hit_rate_limit(text, integer, integer)') is null
     or to_regprocedure('public.is_verified_admin()') is null then
    raise exception 'Rode antes as migrações até a 20261213 e depois esta de novo.';
  end if;
end;
$$;

create table if not exists public.lab_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  lab text not null check (lab ~ '^[a-z0-9][a-z0-9-]{1,39}$'),
  calls integer not null check (calls between 1 and 6),
  status text not null default 'pending' check (status in ('pending', 'done', 'failed')),
  system text not null default '' check (char_length(system) <= 8000),
  prompt text not null default '' check (char_length(prompt) <= 8000),
  system_b text check (system_b is null or char_length(system_b) <= 8000),
  result jsonb,
  passed boolean,
  tokens_in integer,
  tokens_out integer,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index if not exists lab_runs_user_idx on public.lab_runs (user_id, created_at desc);

create table if not exists public.lab_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  lab text not null check (lab ~ '^[a-z0-9][a-z0-9-]{1,39}$'),
  completed_at timestamptz not null default now(),
  primary key (user_id, lab)
);

alter table public.lab_runs enable row level security;
alter table public.lab_progress enable row level security;
revoke all on public.lab_runs, public.lab_progress from anon, authenticated;

-- Cota de chamadas por dia, pelo plano.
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
    else 0
  end;
$$;

create or replace function public.lab_usage()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'used', coalesce((select hits from public.rate_limits where user_id = auth.uid() and bucket = 'lab:' || public.sp_today()), 0),
    'limit', public.lab_quota()
  );
$$;

-- Abre uma rodada: confere o plano e desconta as chamadas da cota de hoje.
create or replace function public.lab_start(p_lab text, p_calls integer, p_system text, p_prompt text, p_system_b text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  quota integer := public.lab_quota();
  v_bucket text := 'lab:' || public.sp_today();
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

  -- a janela é o dia (a chave do balde já muda à meia-noite de Brasília)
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
  return jsonb_build_object('run_id', run, 'usage', jsonb_build_object('used', used, 'limit', quota));
end;
$$;

-- Fecha a rodada. Falhou: devolve as chamadas. Passou num experimento: marca como concluído.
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
     where user_id = uid and bucket = 'lab:' || public.sp_today();
  end if;
  return public.lab_usage();
end;
$$;

-- Tela dos Laboratórios: uso de hoje, experimentos concluídos e as últimas rodadas.
create or replace function public.lab_overview()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'usage', public.lab_usage(),
    'progress', (select coalesce(jsonb_object_agg(lab, completed_at), '{}'::jsonb) from public.lab_progress where user_id = auth.uid()),
    'runs', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', id, 'lab', lab, 'system', system, 'prompt', prompt, 'system_b', system_b, 'result', result,
        'passed', passed, 'tokens_in', tokens_in, 'tokens_out', tokens_out, 'created_at', created_at
      ) order by created_at desc), '[]'::jsonb)
      from (select * from public.lab_runs where user_id = auth.uid() and status = 'done' order by created_at desc limit 20) x)
  );
$$;

revoke all on function public.lab_quota() from public, anon, authenticated;
revoke all on function public.lab_usage() from public, anon;
grant execute on function public.lab_usage() to authenticated;
revoke all on function public.lab_start(text, integer, text, text, text) from public, anon;
grant execute on function public.lab_start(text, integer, text, text, text) to authenticated;
revoke all on function public.lab_finish(uuid, boolean, jsonb, boolean, integer, integer) from public, anon;
grant execute on function public.lab_finish(uuid, boolean, jsonb, boolean, integer, integer) to authenticated;
revoke all on function public.lab_overview() from public, anon;
grant execute on function public.lab_overview() to authenticated;

-- Rodadas antigas (60 dias) e pendentes esquecidas (1 dia) somem toda madrugada.
-- Se falhar, ative o pg_cron em Database → Extensions e rode de novo.
create extension if not exists pg_cron;
select cron.schedule(
  'forge-limpar-laboratorios',
  '23 4 * * *',
  $$ delete from public.lab_runs where created_at < now() - interval '60 days' or (status = 'pending' and created_at < now() - interval '1 day'); $$
);
