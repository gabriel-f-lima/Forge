-- FORGE · Cadastro de afiliados em etapas: conferir na hora se o tópico do link está livre.
-- Só cria uma função de leitura. Pode rodar mais de uma vez.

do $$
begin
  if to_regclass('public.affiliates') is null or to_regprocedure('public.hit_rate_limit(text, integer, integer)') is null then
    raise exception 'Rode antes as migrações 20261202000000_sites.sql e 20261203000000_affiliates.sql e depois esta de novo.';
  end if;
end;
$$;

-- 'free' | 'taken' | 'reserved' | 'invalid'. Formato e palavras reservadas são conferidos antes
-- (sem consultar a tabela); a consulta de verdade tem limite de 120 por hora por conta.
create or replace function public.affiliate_code_status(p_code text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean text := lower(trim(coalesce(p_code, '')));
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  if clean !~ '^[a-z0-9][a-z0-9-]{1,22}[a-z0-9]$' or clean ~ '--' then
    return 'invalid';
  end if;
  if clean in ('dono', 'admin', 'forge', 'api', 'www', 'suporte', 'contato', 'oficial', 'afiliados', 'planos') then
    return 'reserved';
  end if;
  if not public.hit_rate_limit('affiliate_code_check', 120, 3600) then
    raise exception 'rate_limited';
  end if;
  if exists (select 1 from public.affiliates where code = clean) then
    return 'taken';
  end if;
  return 'free';
end;
$$;

revoke all on function public.affiliate_code_status(text) from public, anon;
grant execute on function public.affiliate_code_status(text) to authenticated;
