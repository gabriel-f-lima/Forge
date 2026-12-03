-- FORGE · Vitrine pública (portfólio com os sites da pessoa)
-- Rode depois de 20261221000000_configuracoes.sql. Pode rodar de novo.
--
-- Uma página pública (/vitrine/<endereço>) com o nome de exibição, uma apresentação curta, a
-- cidade, o WhatsApp de contato (se a pessoa quiser) e os sites dela que estão no ar. Começa
-- desligada; nunca mostra e-mail, id da conta nem sites em rascunho ou fora do ar.
-- Como o resto do banco: tabela fechada (RLS sem políticas) e acesso só pelas funções.

do $$
begin
  if to_regclass('public.profiles') is null then
    raise exception 'Rode antes a migração 20261221000000_configuracoes.sql e depois esta de novo.';
  end if;
end;
$$;

alter table public.profiles add column if not exists showcase_enabled boolean not null default false;
alter table public.profiles add column if not exists showcase_slug text;
alter table public.profiles add column if not exists showcase_bio text;
alter table public.profiles add column if not exists showcase_city text;
alter table public.profiles add column if not exists showcase_whatsapp text;
alter table public.profiles add column if not exists showcase_hidden uuid[] not null default '{}';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_showcase_slug_key') then
    alter table public.profiles add constraint profiles_showcase_slug_key unique (showcase_slug);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'profiles_showcase_check') then
    alter table public.profiles add constraint profiles_showcase_check check (
      (showcase_slug is null or showcase_slug ~ '^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])$')
      and (showcase_bio is null or char_length(showcase_bio) <= 280)
      and (showcase_city is null or char_length(showcase_city) <= 60)
      and (showcase_whatsapp is null or showcase_whatsapp ~ '^55[0-9]{10,11}$')
      and cardinality(showcase_hidden) <= 200
      and (not showcase_enabled or showcase_slug is not null)
    );
  end if;
end;
$$;

-- Endereços que não podem virar vitrine (rotas e palavras que confundem quem visita).
create or replace function public.showcase_reserved(p_slug text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_slug = any (array[
    'admin', 'api', 'app', 'conta', 'configuracoes', 'entrar', 'sair', 'forge', 'forgebuild', 'suporte', 'ajuda',
    'planos', 'assinar', 'vitrine', 'sites', 'editor', 'painel', 'projetos', 'afiliados', 'privacidade', 'termos',
    'compras', 'oficial', 'equipe', 'contato', 'www', 'teste', 'null', 'undefined'
  ]);
$$;

-- Sites da pessoa que estão no ar (dono, versão publicada e dentro das vagas da conta).
create or replace function public.showcase_live_sites(p_user uuid)
returns setof public.sites
language sql
stable
security definer
set search_path = ''
as $$
  select s.* from public.sites s
  where s.owner_id = p_user and s.published_version_id is not null and s.slug is not null
    and public.site_within_allowance(s.id);
$$;

-- Configuração da vitrine de quem está logado (tela Configurações → Vitrine).
create or replace function public.showcase_get()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  p public.profiles;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  select * into p from public.profiles where user_id = uid;
  return jsonb_build_object(
    'enabled', coalesce(p.showcase_enabled, false),
    'slug', p.showcase_slug,
    'name', p.display_name,
    'bio', p.showcase_bio,
    'city', p.showcase_city,
    'whatsapp', p.showcase_whatsapp,
    'hidden', to_jsonb(coalesce(p.showcase_hidden, '{}'::uuid[])),
    'sites', coalesce((
      select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'niche', s.niche, 'slug', s.slug, 'published_at', s.published_at)
                       order by s.published_at desc nulls last)
      from public.showcase_live_sites(uid) s
    ), '[]'::jsonb)
  );
end;
$$;

-- Salva a vitrine. O nome de exibição é o mesmo do Perfil (e é o que aparece na página).
create or replace function public.showcase_save(
  p_enabled boolean, p_slug text, p_name text, p_bio text, p_city text, p_whatsapp text, p_hidden uuid[]
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  slug text := nullif(lower(btrim(coalesce(p_slug, ''))), '');
  name text := nullif(regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g'), '');
  bio text := nullif(regexp_replace(btrim(coalesce(p_bio, '')), '[[:cntrl:]]+', ' ', 'g'), '');
  city text := nullif(regexp_replace(btrim(coalesce(p_city, '')), '\s+', ' ', 'g'), '');
  phone text := nullif(regexp_replace(coalesce(p_whatsapp, ''), '[^0-9]', '', 'g'), '');
  hidden uuid[];
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if not public.hit_rate_limit('showcase:save', 30, 3600) then
    raise exception 'rate_limited';
  end if;
  if slug is not null and (slug !~ '^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])$' or slug ~ '--' or public.showcase_reserved(slug)) then
    raise exception 'invalid_slug';
  end if;
  if name is not null and (char_length(name) < 2 or char_length(name) > 60 or name ~ '@' or name ~* '(https?://|www\.)' or name !~ '[[:alpha:]]') then
    raise exception 'invalid_name';
  end if;
  if char_length(coalesce(bio, '')) > 280 or bio ~* '<[a-z/]' then
    raise exception 'invalid_bio';
  end if;
  if char_length(coalesce(city, '')) > 60 or city ~ '[<>@]' then
    raise exception 'invalid_city';
  end if;
  -- WhatsApp do Brasil: DDD + número (10 ou 11 dígitos), guardado com o 55 na frente
  if phone is not null then
    if phone ~ '^55[0-9]{10,11}$' and char_length(phone) >= 12 then
      null;
    elsif phone ~ '^[0-9]{10,11}$' then
      phone := '55' || phone;
    else
      raise exception 'invalid_whatsapp';
    end if;
  end if;
  if coalesce(p_enabled, false) and (slug is null or name is null) then
    raise exception 'showcase_incomplete';
  end if;
  -- só ids de sites da própria pessoa (o resto é descartado)
  select coalesce(array_agg(distinct h), '{}') into hidden
  from unnest(coalesce(p_hidden, '{}'::uuid[])) h
  where exists (select 1 from public.sites s where s.id = h and s.owner_id = uid);

  begin
    insert into public.profiles (user_id, display_name, showcase_enabled, showcase_slug, showcase_bio, showcase_city, showcase_whatsapp, showcase_hidden, updated_at)
    values (uid, name, coalesce(p_enabled, false), slug, bio, city, phone, hidden, now())
    on conflict (user_id) do update set
      display_name = excluded.display_name,
      showcase_enabled = excluded.showcase_enabled,
      showcase_slug = excluded.showcase_slug,
      showcase_bio = excluded.showcase_bio,
      showcase_city = excluded.showcase_city,
      showcase_whatsapp = excluded.showcase_whatsapp,
      showcase_hidden = excluded.showcase_hidden,
      updated_at = now();
  exception when unique_violation then
    raise exception 'slug_taken';
  end;
  return public.showcase_get();
end;
$$;

-- Endereço livre? (para a tela avisar antes de salvar)
create or replace function public.showcase_slug_free(p_slug text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  slug text := lower(btrim(coalesce(p_slug, '')));
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  if slug !~ '^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])$' or slug ~ '--' or public.showcase_reserved(slug) then
    return false;
  end if;
  return not exists (select 1 from public.profiles where showcase_slug = slug and user_id <> auth.uid());
end;
$$;

-- Página pública. Só se a vitrine estiver ligada e a conta não estiver em exclusão.
-- Devolve só o que a página mostra: nada de e-mail, id da conta ou sites fora do ar.
create or replace function public.showcase_public(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'name', p.display_name,
    'bio', p.showcase_bio,
    'city', p.showcase_city,
    'whatsapp', p.showcase_whatsapp,
    'sites', coalesce((
      select jsonb_agg(x.site order by x.published_at desc nulls last)
      from (
        select s.published_at, jsonb_build_object(
          'name', s.name,
          'niche', s.niche,
          'slug', s.slug,
          'published_at', s.published_at,
          'theme', v.doc -> 'theme',
          'business', v.doc #>> '{business,name}',
          'hero', (select h from jsonb_array_elements(case when jsonb_typeof(v.doc -> 'sections') = 'array' then v.doc -> 'sections' else '[]'::jsonb end) h
                   where h ->> 'type' = 'hero' limit 1)
        ) as site
        from public.showcase_live_sites(p.user_id) s
        join public.site_versions v on v.id = s.published_version_id
        where not (s.id = any (p.showcase_hidden))
        order by s.published_at desc nulls last
        limit 24
      ) x
    ), '[]'::jsonb)
  )
  from public.profiles p
  where p.showcase_slug = lower(btrim(coalesce(p_slug, '')))
    and p.showcase_enabled
    and p.display_name is not null
    and not exists (select 1 from public.account_deletions d where d.user_id = p.user_id);
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.showcase_get()', 'public.showcase_save(boolean, text, text, text, text, text, uuid[])', 'public.showcase_slug_free(text)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
  -- só uso interno (as funções acima chamam)
  execute 'revoke all on function public.showcase_live_sites(uuid) from public, anon, authenticated';
  execute 'revoke all on function public.showcase_reserved(text) from public, anon, authenticated';
  execute 'revoke all on function public.showcase_public(text) from public';
  execute 'grant execute on function public.showcase_public(text) to anon, authenticated';
end;
$$;
