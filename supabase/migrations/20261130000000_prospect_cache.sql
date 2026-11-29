-- FORGE · cache da prospecção (30 dias, compartilhado entre buscas iguais)
-- ATENÇÃO: os termos da TomTom (cl. 11.4 e 11.6.1) proíbem guardar resultados
-- sem acordo por escrito. O app só usa esta tabela quando o secret
-- PROSPECT_CACHE_SECRET está configurado no Worker — sem ele, nada é gravado.
-- O cache não guarda quem pesquisou: a chave é tipo + ponto + raio.
-- Cada resultado vem assinado (HMAC) pelo servidor; o servidor descarta o que
-- não confere, então ninguém consegue injetar dados falsos para outros usuários.
-- Rode depois de 20261129000000_prospect_usage.sql.

create table public.prospect_cache (
  key text primary key check (length(key) <= 300),
  payload jsonb not null,
  signature text not null check (length(signature) <= 128),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

alter table public.prospect_cache enable row level security;
revoke all on table public.prospect_cache from anon, authenticated;

-- Lê uma entrada válida (só quem tem plano com prospecção).
create or replace function public.prospect_cache_get(cache_key text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or public.prospect_quota() = 0 then
    return null;
  end if;
  return (
    select jsonb_build_object('payload', payload, 'signature', signature)
    from public.prospect_cache
    where key = cache_key and expires_at > now()
  );
end;
$$;

-- Grava ou renova uma entrada por 30 dias.
create or replace function public.prospect_cache_put(cache_key text, cache_payload jsonb, cache_signature text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or public.prospect_quota() = 0 then
    raise exception 'forbidden';
  end if;
  if length(cache_key) > 300 or length(cache_signature) > 128 or pg_column_size(cache_payload) > 400000 then
    raise exception 'too_large';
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

-- Limpeza diária das entradas vencidas (03:27 UTC).
select cron.schedule(
  'forge-limpar-cache-prospeccao',
  '27 3 * * *',
  $$ delete from public.prospect_cache where expires_at <= now() $$
);
