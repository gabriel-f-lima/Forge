-- FORGE · Plano Forge mais enxuto (custo por assinante menor)
--
-- Rode depois de 20261227000000_cotas_ia.sql. Pode rodar mais de uma vez.
--
--   · Fotos com IA: Forge (e admin) 10 por dia (era 18), igual ao Builder.
--   · Prospecção: Forge (e admin) 200 requisições por mês (era 300).
--   · Cache: as buscas de endereço (cidade → ponto no mapa) também usam o cache compartilhado
--     (só quando o secret PROSPECT_CACHE_SECRET está ligado no servidor). Cada pessoa pode ler e
--     gravar no cache até o número de requisições + buscas de endereço que fez no mês.

do $$
begin
  if to_regprocedure('public.site_ai_images_today()') is null or to_regprocedure('public.prospect_cache_get(text)') is null then
    raise exception 'Rode antes todas as migrações até 20261227000000_cotas_ia.sql, nessa ordem, e depois esta de novo.';
  end if;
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
    then jsonb_build_object('plan', 'forge', 'sites_per_day', 3, 'ai_images_per_site', 6, 'ai_images_per_day', 10, 'ai_text_per_site', 1,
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

create or replace function public.prospect_quota()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when public.is_verified_admin() then 200
    when exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'active' and plan = 'forge') then 200
    when exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'active' and plan = 'builder') then 100
    when exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'active' and plan = 'explorer') then 30
    else 0
  end;
$$;
revoke all on function public.prospect_quota() from public, anon;
grant execute on function public.prospect_quota() to authenticated;

create or replace function public.prospect_cache_get(cache_key text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  current_month date := date_trunc('month', now() at time zone 'America/Sao_Paulo')::date;
begin
  if uid is null then
    return null;
  end if;
  update public.prospect_usage
     set cache_reads = cache_reads + 1
   where user_id = uid and month = current_month and cache_reads < requests + geocodes;
  if not found then
    return null;
  end if;
  return (
    select jsonb_build_object('payload', payload, 'signature', signature)
    from public.prospect_cache
    where key = cache_key and expires_at > now()
  );
end;
$$;

create or replace function public.prospect_cache_put(cache_key text, cache_payload jsonb, cache_signature text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  current_month date := date_trunc('month', now() at time zone 'America/Sao_Paulo')::date;
begin
  if uid is null then
    raise exception 'forbidden';
  end if;
  if length(cache_key) > 300 or length(cache_signature) > 128 or pg_column_size(cache_payload) > 250000 then
    raise exception 'too_large';
  end if;
  update public.prospect_usage
     set cache_writes = cache_writes + 1
   where user_id = uid and month = current_month and cache_writes < requests + geocodes;
  if not found then
    raise exception 'forbidden';
  end if;
  insert into public.prospect_cache (key, payload, signature, expires_at)
  values (cache_key, cache_payload, cache_signature, now() + interval '30 days')
  on conflict (key) do update
    set payload = excluded.payload,
        signature = excluded.signature,
        created_at = now(),
        expires_at = excluded.expires_at;
end;
$$;
revoke all on function public.prospect_cache_get(text) from public, anon;
revoke all on function public.prospect_cache_put(text, jsonb, text) from public, anon;
grant execute on function public.prospect_cache_get(text) to authenticated;
grant execute on function public.prospect_cache_put(text, jsonb, text) to authenticated;
