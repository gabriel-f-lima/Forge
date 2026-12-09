-- FORGE · demonstração da prospecção para divulgar (página pública /demo)
-- Mostra uma busca real guardada no cache (prospect_cache) como vitrine: o mapa parado com o
-- círculo do radar e um ponto por empresa. Só sai do banco o que não identifica ninguém:
-- centro e raio da busca, o nicho, cada posição arredondada (3 casas, ~110 m) e a chance
-- (alta / média / baixa, a mesma conta do score.ts). Nome, telefone, endereço e site NUNCA saem.
--
-- Qual busca aparece: a fixada pelo admin (se ainda estiver no cache) ou, senão, a mais recente
-- de um nicho conhecido com pelo menos 15 empresas. O cache só tem dados quando o
-- PROSPECT_CACHE_SECRET está ligado no Worker.
--
-- Rode depois de 20261130000000_prospect_cache.sql e 20261204000000_admin_security.sql.
-- Pode rodar de novo.

create table if not exists public.prospect_demo_settings (
  id boolean primary key default true check (id),
  pinned_key text check (pinned_key is null or length(pinned_key) <= 300),
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.prospect_demo_settings enable row level security;
revoke all on table public.prospect_demo_settings from anon, authenticated;
insert into public.prospect_demo_settings (id) values (true) on conflict (id) do nothing;

-- ── Uma entrada do cache, já limpa ─────────────────────────────────────────
-- A chave é "d1|<nicho>|<lon>,<lat>|<raio>" (cache.ts). O que não tiver esse formato, não for
-- de um nicho da lista ou não for JSON válido devolve null (o cache aceita gravação de quem
-- tem plano, então nada aqui confia no conteúdo: só números saem, presos ao círculo).
create or replace function public.prospect_demo_clean(p_key text, p_body text, p_created timestamptz, allowed text[])
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
  parts text[] := string_to_array(p_key, '|');
  what text;
  lon double precision;
  lat double precision;
  radius integer;
  leads jsonb;
  lead jsonb;
  plon double precision;
  plat double precision;
  dist double precision;
  score integer;
  wa boolean;
  phones integer;
  points jsonb := '[]'::jsonb;
  total integer := 0;
  no_site integer := 0;
  with_wa integer := 0;
begin
  if p_key is null or p_body is null or array_length(parts, 1) <> 4 or parts[1] <> 'd1' then
    return null;
  end if;
  what := parts[2];
  if allowed is null or not (what = any (allowed)) then
    return null;
  end if;
  begin
    lon := split_part(parts[3], ',', 1)::double precision;
    lat := split_part(parts[3], ',', 2)::double precision;
    radius := parts[4]::integer;
    leads := p_body::jsonb;
  exception when others then
    return null;
  end;
  if lon not between -180 and 180 or lat not between -90 and 90 or radius not between 100 and 50000
     or jsonb_typeof(leads) <> 'array' then
    return null;
  end if;

  for lead in select value from jsonb_array_elements(leads) limit 300 loop
    begin
      plon := (lead -> 'position' ->> 0)::double precision;
      plat := (lead -> 'position' ->> 1)::double precision;
    exception when others then
      continue;
    end;
    if plon is null or plat is null then
      continue;
    end if;
    -- distância até o centro (haversine, metros)
    dist := 2 * 6371000 * asin(sqrt(
      power(sin(radians(plat - lat) / 2), 2)
      + cos(radians(lat)) * cos(radians(plat)) * power(sin(radians(plon - lon) / 2), 2)));
    if dist > radius * 1.1 then
      continue;
    end if;

    -- mesma conta do scoreLead (score.ts): sem site 45; WhatsApp 30 ou fixo 15; perto até 25
    score := 0;
    if jsonb_typeof(lead -> 'websites') is distinct from 'array' or jsonb_array_length(lead -> 'websites') = 0 then
      score := score + 45;
      no_site := no_site + 1;
    end if;
    phones := case when jsonb_typeof(lead -> 'phones') = 'array' then jsonb_array_length(lead -> 'phones') else 0 end;
    wa := phones > 0 and exists (
      select 1 from jsonb_array_elements_text(lead -> 'phones') p
       where regexp_replace(p, '\D', '', 'g') ~ '^55\d{2}9\d{8}$');
    if wa then
      score := score + 30;
      with_wa := with_wa + 1;
    elsif phones > 0 then
      score := score + 15;
    end if;
    score := score + case
      when dist <= 1000 then 25
      when dist <= radius / 3.0 then 15
      when dist <= radius * 2 / 3.0 then 8
      else 3 end;

    total := total + 1;
    points := points || jsonb_build_array(jsonb_build_array(
      round(plon::numeric, 3), round(plat::numeric, 3),
      case when score >= 70 then 'alta' when score >= 40 then 'media' else 'baixa' end));
  end loop;

  return jsonb_build_object(
    'key', p_key,
    'what', what,
    'center', jsonb_build_array(round(lon::numeric, 4), round(lat::numeric, 4)),
    'radius', radius,
    'searched_at', p_created,
    'total', total,
    'no_site', no_site,
    'whatsapp', with_wa,
    'points', points);
end;
$$;

-- ── Página pública: a busca que aparece na demonstração ────────────────────
create or replace function public.prospect_demo(allowed text[])
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  pinned text;
  r record;
  snap jsonb;
begin
  if allowed is null or array_length(allowed, 1) is null or array_length(allowed, 1) > 60 then
    return null;
  end if;

  select pinned_key into pinned from public.prospect_demo_settings where id;
  if pinned is not null then
    select key, payload ->> 'body' as body, created_at into r
      from public.prospect_cache where key = pinned and expires_at > now();
    if found then
      snap := public.prospect_demo_clean(r.key, r.body, r.created_at, allowed);
      if snap is not null and (snap ->> 'total')::int > 0 then
        return snap || jsonb_build_object('pinned', true);
      end if;
    end if;
  end if;

  for r in
    select key, payload ->> 'body' as body, created_at
      from public.prospect_cache
     where expires_at > now() and key like 'd1|%'
     order by created_at desc
     limit 40
  loop
    snap := public.prospect_demo_clean(r.key, r.body, r.created_at, allowed);
    if snap is not null and (snap ->> 'total')::int >= 15 then
      return snap || jsonb_build_object('pinned', false);
    end if;
  end loop;
  return null;
end;
$$;

-- ── Admin: escolher a busca da vitrine ─────────────────────────────────────
create or replace function public.admin_prospect_demo_list(allowed text[])
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  pinned text;
  r record;
  snap jsonb;
  out jsonb := '[]'::jsonb;
begin
  perform public.require_admin();
  select pinned_key into pinned from public.prospect_demo_settings where id;
  for r in
    select key, payload ->> 'body' as body, created_at
      from public.prospect_cache
     where expires_at > now() and key like 'd1|%'
     order by created_at desc
     limit 60
  loop
    snap := public.prospect_demo_clean(r.key, r.body, r.created_at, allowed);
    if snap is not null and (snap ->> 'total')::int > 0 then
      out := out || jsonb_build_array((snap - 'points') || jsonb_build_object('pinned', r.key = pinned));
    end if;
  end loop;
  return jsonb_build_object('pinned_key', pinned, 'items', out);
end;
$$;

create or replace function public.admin_set_prospect_demo(p_key text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  if p_key is not null and not exists (select 1 from public.prospect_cache where key = p_key and expires_at > now()) then
    raise exception 'not_found';
  end if;
  update public.prospect_demo_settings
     set pinned_key = p_key, updated_by = auth.uid(), updated_at = now()
   where id;
end;
$$;

revoke all on function public.prospect_demo_clean(text, text, timestamptz, text[]) from public, anon, authenticated;
revoke all on function public.prospect_demo(text[]) from public;
grant execute on function public.prospect_demo(text[]) to anon, authenticated;
revoke all on function public.admin_prospect_demo_list(text[]) from public, anon;
grant execute on function public.admin_prospect_demo_list(text[]) to authenticated;
revoke all on function public.admin_set_prospect_demo(text) from public, anon;
grant execute on function public.admin_set_prospect_demo(text) to authenticated;

notify pgrst, 'reload schema';
