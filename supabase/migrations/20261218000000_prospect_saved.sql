-- FORGE · Buscas salvas da prospecção.
-- Guarda só o PEDIDO (nicho, texto digitado e os pontos/áreas escolhidos), nunca resultados:
-- refazer a busca consulta a TomTom de novo e gasta a cota normal. Até 20 por conta.
-- Pode rodar mais de uma vez.

do $$
begin
  if to_regprocedure('public.hit_rate_limit(text, integer, integer)') is null then
    raise exception 'Rode antes a migração 20261202000000_sites.sql e depois esta de novo.';
  end if;
end;
$$;

create table if not exists public.prospect_saved_queries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 80),
  category_id text check (category_id ~ '^[a-z0-9-]{1,40}$'),
  query text check (char_length(query) <= 60),
  place text check (char_length(place) <= 80),
  -- até 3 áreas: [{ "lon": n, "lat": n, "label": "…" }]
  areas jsonb not null default '[]'::jsonb check (jsonb_typeof(areas) = 'array' and jsonb_array_length(areas) <= 3),
  created_at timestamptz not null default now()
);

create index if not exists prospect_saved_queries_user on public.prospect_saved_queries (user_id, created_at desc);

alter table public.prospect_saved_queries enable row level security;
revoke all on table public.prospect_saved_queries from anon, authenticated;

-- As buscas salvas de quem chama, da mais recente para a mais antiga.
create or replace function public.prospect_saved_list()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', id, 'label', label, 'category_id', category_id, 'query', query, 'place', place, 'areas', areas, 'created_at', created_at
    ) order by created_at desc), '[]'::jsonb)
  from public.prospect_saved_queries
  where user_id = auth.uid();
$$;

-- Salva o pedido (ou só renova a data, se o mesmo pedido já existe). Erros:
-- not_authenticated, invalid_saved_query, saved_limit (20), rate_limited.
create or replace function public.prospect_saved_add(p_label text, p_category text, p_query text, p_place text, p_areas jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  clean_label text := nullif(regexp_replace(trim(coalesce(p_label, '')), '\s+', ' ', 'g'), '');
  clean_query text := nullif(trim(coalesce(p_query, '')), '');
  clean_place text := nullif(trim(coalesce(p_place, '')), '');
  clean_areas jsonb := coalesce(p_areas, '[]'::jsonb);
  existing uuid;
  a jsonb;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if clean_label is null or char_length(clean_label) > 80
     or (p_category is not null and p_category !~ '^[a-z0-9-]{1,40}$')
     or (clean_query is not null and char_length(clean_query) > 60)
     or (clean_place is not null and char_length(clean_place) > 80)
     or jsonb_typeof(clean_areas) <> 'array' or jsonb_array_length(clean_areas) > 3
     or (clean_place is null and jsonb_array_length(clean_areas) = 0)
     or (p_category is null and clean_query is null) then
    raise exception 'invalid_saved_query';
  end if;
  -- cada área: ponto dentro do Brasil e rótulo curto
  for a in select * from jsonb_array_elements(clean_areas) loop
    if jsonb_typeof(a) <> 'object' or jsonb_typeof(a -> 'lon') <> 'number' or jsonb_typeof(a -> 'lat') <> 'number'
       or (a ->> 'lon')::numeric not between -74.5 and -28.5 or (a ->> 'lat')::numeric not between -34.5 and 6
       or (a ? 'label' and (jsonb_typeof(a -> 'label') <> 'string' or char_length(a ->> 'label') > 80)) then
      raise exception 'invalid_saved_query';
    end if;
  end loop;
  if not public.hit_rate_limit('prospect_saved', 60, 3600) then
    raise exception 'rate_limited';
  end if;
  select id into existing from public.prospect_saved_queries
   where user_id = uid and category_id is not distinct from p_category and query is not distinct from clean_query
     and place is not distinct from clean_place and areas = clean_areas;
  if existing is not null then
    update public.prospect_saved_queries set created_at = now(), label = clean_label where id = existing;
    return existing;
  end if;
  if (select count(*) from public.prospect_saved_queries where user_id = uid) >= 20 then
    raise exception 'saved_limit';
  end if;
  insert into public.prospect_saved_queries (user_id, label, category_id, query, place, areas)
  values (uid, clean_label, p_category, clean_query, clean_place, clean_areas)
  returning id into existing;
  return existing;
end;
$$;

create or replace function public.prospect_saved_delete(p_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.prospect_saved_queries where id = p_id and user_id = auth.uid();
$$;

revoke all on function public.prospect_saved_list() from public, anon;
revoke all on function public.prospect_saved_add(text, text, text, text, jsonb) from public, anon;
revoke all on function public.prospect_saved_delete(uuid) from public, anon;
grant execute on function public.prospect_saved_list() to authenticated;
grant execute on function public.prospect_saved_add(text, text, text, text, jsonb) to authenticated;
grant execute on function public.prospect_saved_delete(uuid) to authenticated;
