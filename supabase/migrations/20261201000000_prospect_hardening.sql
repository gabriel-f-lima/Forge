-- Prospecção: fecha usos diretos da API do banco que contornavam a cota.
--
-- As funções abaixo também podem ser chamadas fora do site por quem tem sessão
-- (a API do Supabase é pública). Por isso cada uma limita a si mesma:
--   * geocodificação ("Ir para" e nome da cidade): até 3× a cota do mês
--     (antes era ilimitada e cada chamada custa na TomTom);
--   * leitura do cache: só uma por requisição já reservada (antes dava para ler
--     o cache inteiro sem gastar cota);
--   * gravação no cache: só uma por requisição reservada e no máximo 250 KB
--     (antes dava para encher a tabela).
-- Pode rodar mais de uma vez.

alter table public.prospect_usage
  add column if not exists geocodes integer not null default 0 check (geocodes >= 0),
  add column if not exists cache_reads integer not null default 0 check (cache_reads >= 0),
  add column if not exists cache_writes integer not null default 0 check (cache_writes >= 0);

create or replace function public.consume_prospect_geocode()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  current_month date := date_trunc('month', now() at time zone 'America/Sao_Paulo')::date;
  allowed integer := public.prospect_quota() * 3;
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
   where user_id = uid and month = current_month and cache_reads < requests;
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
   where user_id = uid and month = current_month and cache_writes < requests;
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

revoke all on function public.consume_prospect_geocode() from public, anon;
grant execute on function public.consume_prospect_geocode() to authenticated;
-- as duas do cache já tinham as permissões certas; reaplicadas por garantia
revoke all on function public.prospect_cache_get(text) from public, anon;
revoke all on function public.prospect_cache_put(text, jsonb, text) from public, anon;
grant execute on function public.prospect_cache_get(text) to authenticated;
grant execute on function public.prospect_cache_put(text, jsonb, text) to authenticated;
