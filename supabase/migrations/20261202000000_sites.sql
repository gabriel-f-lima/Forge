-- Sites: editor visual, imagens, versões, publicação e colaboração.
--
-- Segurança
--   * Nenhuma tabela é lida ou gravada direto pelo navegador: tudo passa por
--     funções que conferem quem chama (dono ou colaborador), o plano e os limites.
--     A API do banco é pública, então cada função se protege sozinha.
--   * Limites por plano e por janela de tempo (contra robôs e abuso):
--       Builder: 2 sites/dia · 5 imagens de IA por site · 40 sites · 150 imagens
--       Forge:   3 sites/dia · 6 imagens de IA por site · 100 sites · 400 imagens
--     Contadores de IA nunca diminuem: apagar imagem não devolve geração.
--   * Upload só no caminho reservado por reserve_site_image (bucket público
--     só para leitura; tipos e tamanho limitados no próprio bucket).
--   * Site publicado só com os dados do estabelecimento confirmados pelo usuário
--     (o nome vem da prospecção; telefone, endereço etc. são combinados com o dono).
-- Pode rodar mais de uma vez.


-- ── Tabelas ───────────────────────────────────────────────────────────────

create table if not exists public.sites (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  niche text check (niche is null or niche ~ '^[a-z0-9-]{1,40}$'),
  doc jsonb not null check (jsonb_typeof(doc) = 'object'),
  revision integer not null default 1,
  slug text unique check (slug is null or slug ~ '^[a-z0-9][a-z0-9-]{1,46}[a-z0-9]$'),
  published_version_id uuid,
  published_at timestamptz,
  ai_text_runs integer not null default 0 check (ai_text_runs >= 0),
  ai_images integer not null default 0 check (ai_images >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
create index if not exists sites_owner_idx on public.sites (owner_id);

create table if not exists public.site_members (
  site_id uuid not null references public.sites (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (site_id, user_id)
);
create index if not exists site_members_user_idx on public.site_members (user_id);

create table if not exists public.site_invites (
  site_id uuid not null references public.sites (id) on delete cascade,
  email text not null check (email = lower(email) and char_length(email) between 3 and 254),
  invited_by uuid references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (site_id, email)
);

create table if not exists public.site_versions (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites (id) on delete cascade,
  number integer not null,
  kind text not null check (kind in ('published', 'saved')),
  doc jsonb not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (site_id, number)
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'sites_published_version_fk') then
    alter table public.sites
      add constraint sites_published_version_fk
      foreign key (published_version_id) references public.site_versions (id) on delete set null;
  end if;
end $$;

create table if not exists public.site_images (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade, -- cota de quem
  site_id uuid references public.sites (id) on delete set null,
  path text not null unique,
  source text not null check (source in ('upload', 'ai')),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists site_images_owner_idx on public.site_images (owner_id);

create table if not exists public.rate_limits (
  user_id uuid not null references auth.users (id) on delete cascade,
  bucket text not null,
  window_start timestamptz not null default now(),
  hits integer not null default 0,
  primary key (user_id, bucket)
);

alter table public.sites enable row level security;
alter table public.site_members enable row level security;
alter table public.site_invites enable row level security;
alter table public.site_versions enable row level security;
alter table public.site_images enable row level security;
alter table public.rate_limits enable row level security;
revoke all on table public.sites, public.site_members, public.site_invites,
  public.site_versions, public.site_images, public.rate_limits from anon, authenticated;

-- ── Auxiliares internas (sem permissão para o navegador) ───────────────────

create or replace function public.site_plan_limits(uid uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (select 1 from public.admins where user_id = uid)
      or exists (select 1 from public.subscriptions where user_id = uid and status = 'active' and plan = 'forge')
    then jsonb_build_object('plan', 'forge', 'sites_per_day', 3, 'ai_images_per_site', 6, 'ai_text_per_site', 3,
      'max_sites', 100, 'max_images', 400, 'uploads_per_day', 100, 'max_published', 20, 'max_members', 5)
    when exists (select 1 from public.subscriptions where user_id = uid and status = 'active' and plan = 'builder')
    then jsonb_build_object('plan', 'builder', 'sites_per_day', 2, 'ai_images_per_site', 5, 'ai_text_per_site', 3,
      'max_sites', 40, 'max_images', 150, 'uploads_per_day', 50, 'max_published', 5, 'max_members', 3)
    else jsonb_build_object('plan', null, 'sites_per_day', 0, 'ai_images_per_site', 0, 'ai_text_per_site', 0,
      'max_sites', 0, 'max_images', 0, 'uploads_per_day', 0, 'max_published', 0, 'max_members', 0)
  end;
$$;

-- Janela fixa por usuário. Baldes diários levam a data (ex.: 'site_create:2026-12-02').
create or replace function public.hit_rate_limit(rl_bucket text, max_hits integer, window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  used integer;
begin
  if uid is null or max_hits <= 0 then
    return false;
  end if;
  insert into public.rate_limits as r (user_id, bucket, window_start, hits)
  values (uid, rl_bucket, now(), 0)
  on conflict (user_id, bucket) do update
    set window_start = case when r.window_start < now() - make_interval(secs => window_seconds) then now() else r.window_start end,
        hits = case when r.window_start < now() - make_interval(secs => window_seconds) then 0 else r.hits end;
  update public.rate_limits
     set hits = hits + 1
   where user_id = uid and bucket = rl_bucket and hits < max_hits
  returning hits into used;
  return used is not null;
end;
$$;

create or replace function public.sp_today()
returns text
language sql
stable
set search_path = ''
as $$ select to_char((now() at time zone 'America/Sao_Paulo')::date, 'YYYY-MM-DD') $$;

-- 'owner', 'editor' ou null para quem chama.
create or replace function public.site_role(sid uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (select 1 from public.sites where id = sid and owner_id = auth.uid()) then 'owner'
    when exists (select 1 from public.site_members where site_id = sid and user_id = auth.uid()) then 'editor'
    else null
  end;
$$;

create or replace function public.require_site_role(sid uuid, need_owner boolean)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  role text := public.site_role(sid);
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  if role is null or (need_owner and role <> 'owner') then
    raise exception 'forbidden';
  end if;
  return role;
end;
$$;

-- Documento: formato mínimo e tamanho (o app valida tudo; isto é a última barreira).
create or replace function public.check_site_doc(d jsonb)
returns void
language plpgsql
immutable
set search_path = ''
as $$
begin
  if d is null or jsonb_typeof(d) <> 'object' or (d ->> 'v') is distinct from '1'
     or jsonb_typeof(d -> 'sections') <> 'array' or jsonb_array_length(d -> 'sections') > 30
     or jsonb_typeof(d -> 'business') <> 'object' or jsonb_typeof(d -> 'theme') <> 'object' then
    raise exception 'invalid_doc';
  end if;
  if pg_column_size(d) > 200000 then
    raise exception 'doc_too_large';
  end if;
end;
$$;

-- ── Funções para o app (navegador → servidor → banco) ─────────────────────

create or replace function public.site_limits()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select public.site_plan_limits(auth.uid()) || jsonb_build_object(
    'sites_today', coalesce((select hits from public.rate_limits
      where user_id = auth.uid() and bucket = 'site_create:' || public.sp_today()), 0),
    'sites_total', (select count(*) from public.sites where owner_id = auth.uid()),
    'images_total', (select count(*) from public.site_images where owner_id = auth.uid())
  );
$$;

create or replace function public.create_site(site_name text, site_niche text, site_doc jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  limits jsonb := public.site_plan_limits(auth.uid());
  new_id uuid;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if (limits ->> 'sites_per_day')::int = 0 then
    raise exception 'plan_required';
  end if;
  if (select count(*) from public.sites where owner_id = uid) >= (limits ->> 'max_sites')::int then
    raise exception 'limit_sites_total';
  end if;
  perform public.check_site_doc(site_doc);
  if site_name is null or char_length(trim(site_name)) not between 1 and 120 then
    raise exception 'invalid_name';
  end if;
  if not public.hit_rate_limit('site_create:' || public.sp_today(), (limits ->> 'sites_per_day')::int, 172800) then
    raise exception 'limit_sites_per_day';
  end if;
  insert into public.sites (owner_id, name, niche, doc, updated_by)
  values (uid, trim(site_name), nullif(site_niche, ''), site_doc, uid)
  returning id into new_id;
  return new_id;
end;
$$;

create or replace function public.list_sites()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', s.id, 'name', s.name, 'niche', s.niche, 'slug', s.slug,
    'published', s.published_version_id is not null, 'updated_at', s.updated_at,
    'role', case when s.owner_id = auth.uid() then 'owner' else 'editor' end
  ) order by s.updated_at desc), '[]'::jsonb)
  from public.sites s
  where s.owner_id = auth.uid()
     or exists (select 1 from public.site_members m where m.site_id = s.id and m.user_id = auth.uid());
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
      'limits', public.site_plan_limits(s.owner_id)
    )
    from public.sites s where s.id = sid
  );
end;
$$;

create or replace function public.save_site_doc(sid uuid, new_doc jsonb, expected_revision integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_revision integer;
begin
  perform public.require_site_role(sid, false);
  perform public.check_site_doc(new_doc);
  if not public.hit_rate_limit('site_save', 120, 60) then
    raise exception 'rate_limited';
  end if;
  select revision into current_revision from public.sites where id = sid for update;
  if current_revision <> expected_revision then
    return jsonb_build_object('ok', false, 'conflict', true, 'revision', current_revision);
  end if;
  update public.sites
     set doc = new_doc,
         revision = revision + 1,
         name = coalesce(nullif(left(trim(new_doc #>> '{business,name}'), 120), ''), name),
         updated_at = now(),
         updated_by = auth.uid()
   where id = sid
  returning revision into current_revision;
  return jsonb_build_object('ok', true, 'revision', current_revision);
end;
$$;

create or replace function public.delete_site(sid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_site_role(sid, true);
  delete from public.sites where id = sid;
end;
$$;

-- IA de texto: até N gerações por site (contador nunca diminui) e plano de quem chama.
create or replace function public.consume_site_ai_text(sid uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller jsonb := public.site_plan_limits(auth.uid());
  runs integer;
begin
  perform public.require_site_role(sid, false);
  if (caller ->> 'ai_text_per_site')::int = 0 then
    raise exception 'plan_required';
  end if;
  if not public.hit_rate_limit('ai_text', 30, 3600) then
    raise exception 'rate_limited';
  end if;
  update public.sites set ai_text_runs = ai_text_runs + 1
   where id = sid and ai_text_runs < (caller ->> 'ai_text_per_site')::int
  returning ai_text_runs into runs;
  if runs is null then
    raise exception 'limit_ai_text';
  end if;
  return jsonb_build_object('name', (select name from public.sites where id = sid),
                            'niche', (select niche from public.sites where id = sid), 'runs', runs);
end;
$$;

-- Reserva o caminho de uma imagem antes do upload (o storage só aceita caminhos reservados).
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
  done integer;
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
    if (caller ->> 'ai_images_per_site')::int = 0 then
      raise exception 'plan_required';
    end if;
    if not public.hit_rate_limit('ai_image', 40, 3600) then
      raise exception 'rate_limited';
    end if;
    update public.sites set ai_images = ai_images + 1
     where id = sid and ai_images < (owner_limits ->> 'ai_images_per_site')::int
    returning ai_images into done;
    if done is null then
      raise exception 'limit_ai_images';
    end if;
  end if;
  new_path := owner::text || '/' || new_id::text || '.' || image_ext;
  insert into public.site_images (id, owner_id, site_id, path, source, created_by)
  values (new_id, owner, sid, new_path, image_source, uid);
  return jsonb_build_object('id', new_id, 'path', new_path);
end;
$$;

-- Upload falhou: libera a reserva (a geração de IA continua contada).
create or replace function public.release_site_image(image_path text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.site_images
   where path = image_path and created_by = auth.uid()
     and not exists (select 1 from storage.objects o where o.bucket_id = 'site-images' and o.name = image_path);
$$;

create or replace function public.list_site_images(sid uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  owner uuid;
begin
  perform public.require_site_role(sid, false);
  select owner_id into owner from public.sites where id = sid;
  return (
    select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'path', i.path, 'source', i.source,
      'site_id', i.site_id, 'created_at', i.created_at) order by i.created_at desc), '[]'::jsonb)
    from public.site_images i
    where i.owner_id = owner
      and exists (select 1 from storage.objects o where o.bucket_id = 'site-images' and o.name = i.path)
  );
end;
$$;

create or replace function public.delete_site_image(image_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  removed text;
begin
  delete from public.site_images where id = image_id and owner_id = auth.uid() returning path into removed;
  if removed is null then
    raise exception 'forbidden';
  end if;
  return removed;
end;
$$;

-- Versões: salvas à mão ou criadas ao publicar. Guarda as 30 mais recentes (e a publicada).
-- Interna: quem chama já conferiu o papel e o limite.
create or replace function public.insert_site_version(sid uuid, version_kind text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  next_number integer;
  new_id uuid;
begin
  select coalesce(max(number), 0) + 1 into next_number from public.site_versions where site_id = sid;
  insert into public.site_versions (site_id, number, kind, doc, created_by)
  select sid, next_number, version_kind, s.doc, auth.uid() from public.sites s where s.id = sid
  returning id into new_id;
  delete from public.site_versions v
   where v.site_id = sid
     and v.id <> coalesce((select published_version_id from public.sites where id = sid), '00000000-0000-0000-0000-000000000000')
     and v.id <> new_id
     and v.number <= next_number - 30;
  return jsonb_build_object('id', new_id, 'number', next_number);
end;
$$;

create or replace function public.save_site_version(sid uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_site_role(sid, false);
  if not public.hit_rate_limit('site_version', 30, 3600) then
    raise exception 'rate_limited';
  end if;
  return public.insert_site_version(sid, 'saved');
end;
$$;

create or replace function public.list_site_versions(sid uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_site_role(sid, false);
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', v.id, 'number', v.number, 'kind', v.kind, 'created_at', v.created_at,
      'author', (select u.email from auth.users u where u.id = v.created_by),
      'live', v.id = s.published_version_id
    ) order by v.number desc), '[]'::jsonb)
    from public.site_versions v join public.sites s on s.id = v.site_id
    where v.site_id = sid
  );
end;
$$;

create or replace function public.restore_site_version(vid uuid, expected_revision integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  sid uuid;
  restored jsonb;
begin
  select site_id, doc into sid, restored from public.site_versions where id = vid;
  if sid is null then
    raise exception 'forbidden';
  end if;
  return public.save_site_doc(sid, restored, expected_revision) || jsonb_build_object('doc', restored);
end;
$$;

-- Publicar: só o dono, com plano, dados do estabelecimento confirmados e endereço livre.
create or replace function public.publish_site(sid uuid, desired_slug text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  limits jsonb := public.site_plan_limits(auth.uid());
  d jsonb;
  already boolean;
  version jsonb;
  clean_slug text := lower(trim(desired_slug));
begin
  perform public.require_site_role(sid, true);
  if (limits ->> 'max_published')::int = 0 then
    raise exception 'plan_required';
  end if;
  if not public.hit_rate_limit('site_publish', 20, 3600) then
    raise exception 'rate_limited';
  end if;
  select doc, published_version_id is not null into d, already from public.sites where id = sid;
  if (d #>> '{business,confirmed}') is distinct from 'true' or coalesce(trim(d #>> '{business,name}'), '') = '' then
    raise exception 'business_not_confirmed';
  end if;
  if clean_slug is null or clean_slug !~ '^[a-z0-9][a-z0-9-]{1,46}[a-z0-9]$' or clean_slug ~ '--'
     or clean_slug in ('admin', 'api', 'auth', 'app', 'www', 'forge', 'login', 'entrar', 'conta', 'painel',
                       'suporte', 'contato', 'privacidade', 'termos', 'compras', 'planos', 'sites', 'static') then
    raise exception 'invalid_slug';
  end if;
  if exists (select 1 from public.sites where slug = clean_slug and id <> sid) then
    raise exception 'slug_taken';
  end if;
  if not already and (select count(*) from public.sites where owner_id = auth.uid() and published_version_id is not null)
       >= (limits ->> 'max_published')::int then
    raise exception 'limit_published';
  end if;
  version := public.insert_site_version(sid, 'published');
  update public.sites
     set slug = clean_slug, published_version_id = (version ->> 'id')::uuid, published_at = now()
   where id = sid;
  return jsonb_build_object('slug', clean_slug, 'number', version -> 'number');
end;
$$;

create or replace function public.unpublish_site(sid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_site_role(sid, true);
  update public.sites set published_version_id = null, published_at = null where id = sid;
end;
$$;

-- Página pública: só a versão publicada (nunca o rascunho).
create or replace function public.public_site(site_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('name', s.name, 'doc', v.doc, 'published_at', s.published_at)
  from public.sites s join public.site_versions v on v.id = s.published_version_id
  where s.slug = lower(site_slug);
$$;

-- Colaboração: o dono convida por e-mail; quem entra com esse e-mail (confirmado) vira editor.
create or replace function public.invite_site_member(sid uuid, invite_email text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  limits jsonb;
  email_clean text := lower(trim(invite_email));
  members integer;
begin
  perform public.require_site_role(sid, true);
  limits := public.site_plan_limits(auth.uid());
  if email_clean !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(email_clean) > 254 then
    raise exception 'invalid_email';
  end if;
  if email_clean = (select lower(email) from auth.users where id = auth.uid()) then
    raise exception 'invalid_email';
  end if;
  select (select count(*) from public.site_members where site_id = sid)
       + (select count(*) from public.site_invites where site_id = sid) into members;
  if members >= (limits ->> 'max_members')::int then
    raise exception 'limit_members';
  end if;
  if not public.hit_rate_limit('site_invite:' || public.sp_today(), 20, 172800) then
    raise exception 'rate_limited';
  end if;
  insert into public.site_invites (site_id, email, invited_by) values (sid, email_clean, auth.uid())
  on conflict do nothing;
end;
$$;

create or replace function public.cancel_site_invite(sid uuid, invite_email text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_site_role(sid, true);
  delete from public.site_invites where site_id = sid and email = lower(trim(invite_email));
end;
$$;

-- O dono remove qualquer editor; o editor pode sair sozinho.
create or replace function public.remove_site_member(sid uuid, member_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if member_id <> auth.uid() then
    perform public.require_site_role(sid, true);
  end if;
  delete from public.site_members where site_id = sid and user_id = member_id;
end;
$$;

create or replace function public.list_site_members(sid uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  role text := public.require_site_role(sid, false);
begin
  return jsonb_build_object(
    'owner', (select u.email from public.sites s join auth.users u on u.id = s.owner_id where s.id = sid),
    'members', (select coalesce(jsonb_agg(jsonb_build_object('id', m.user_id, 'email', u.email) order by m.added_at), '[]'::jsonb)
                from public.site_members m join auth.users u on u.id = m.user_id where m.site_id = sid),
    'invites', case when role = 'owner' then
                 (select coalesce(jsonb_agg(i.email order by i.created_at), '[]'::jsonb) from public.site_invites i where i.site_id = sid)
               else '[]'::jsonb end
  );
end;
$$;

create or replace function public.claim_site_invites()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  my_email text;
  claimed integer;
begin
  select lower(email) into my_email from auth.users where id = auth.uid() and email_confirmed_at is not null;
  if my_email is null then
    return 0;
  end if;
  with moved as (
    delete from public.site_invites i where i.email = my_email returning i.site_id
  )
  insert into public.site_members (site_id, user_id)
  select site_id, auth.uid() from moved
  where not exists (select 1 from public.sites s where s.id = moved.site_id and s.owner_id = auth.uid())
  on conflict do nothing;
  get diagnostics claimed = row_count;
  return claimed;
end;
$$;

-- Moderação: admin tira do ar um site publicado (denúncias).
create or replace function public.admin_unpublish_site(site_slug text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.admins where user_id = auth.uid()) then
    raise exception 'forbidden';
  end if;
  update public.sites set published_version_id = null, published_at = null where slug = lower(trim(site_slug));
  return found;
end;
$$;

create or replace function public.admin_published_sites()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.admins where user_id = auth.uid()) then
    raise exception 'forbidden';
  end if;
  return (
    select coalesce(jsonb_agg(t order by t.published_at desc), '[]'::jsonb)
    from (
      select s.slug, s.name, u.email as owner, s.published_at
      from public.sites s join auth.users u on u.id = s.owner_id
      where s.published_version_id is not null
      order by s.published_at desc
      limit 50
    ) t
  );
end;
$$;

-- ── Storage: bucket público só para leitura ───────────────────────────────

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-images', 'site-images', true, 5242880, array['image/webp', 'image/png', 'image/jpeg'])
on conflict (id) do update
  set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.can_upload_site_image(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.site_images where path = object_name and created_by = auth.uid());
$$;

drop policy if exists "forge envia imagem reservada" on storage.objects;
create policy "forge envia imagem reservada"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'site-images' and public.can_upload_site_image(name));

drop policy if exists "forge apaga imagem propria" on storage.objects;
create policy "forge apaga imagem propria"
  on storage.objects for delete to authenticated
  using (bucket_id = 'site-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ── Permissões ─────────────────────────────────────────────────────────────

revoke all on function public.site_plan_limits(uuid) from public, anon, authenticated;
revoke all on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke all on function public.require_site_role(uuid, boolean) from public, anon, authenticated;
revoke all on function public.check_site_doc(jsonb) from public, anon, authenticated;
revoke all on function public.sp_today() from public, anon, authenticated;
revoke all on function public.site_role(uuid) from public, anon, authenticated;
revoke all on function public.insert_site_version(uuid, text) from public, anon, authenticated;

do $$
declare
  fn text;
begin
  foreach fn in array array[
    'site_limits()', 'create_site(text, text, jsonb)', 'list_sites()', 'get_site(uuid)',
    'save_site_doc(uuid, jsonb, integer)', 'delete_site(uuid)', 'consume_site_ai_text(uuid)',
    'reserve_site_image(uuid, text, text)', 'release_site_image(text)', 'list_site_images(uuid)',
    'delete_site_image(uuid)', 'save_site_version(uuid)', 'list_site_versions(uuid)',
    'restore_site_version(uuid, integer)', 'publish_site(uuid, text)', 'unpublish_site(uuid)',
    'invite_site_member(uuid, text)', 'cancel_site_invite(uuid, text)', 'remove_site_member(uuid, uuid)',
    'list_site_members(uuid)', 'claim_site_invites()', 'admin_unpublish_site(text)',
    'admin_published_sites()', 'can_upload_site_image(text)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', fn);
    execute format('grant execute on function public.%s to authenticated', fn);
  end loop;
end $$;

revoke all on function public.public_site(text) from public;
grant execute on function public.public_site(text) to anon, authenticated;

-- ── Limpeza diária ─────────────────────────────────────────────────────────

-- reservas de upload que nunca viraram arquivo e janelas de limite vencidas
select cron.schedule(
  'forge-limpar-sites',
  '37 3 * * *',
  $$
    delete from public.site_images i
     where i.created_at < now() - interval '1 hour'
       and not exists (select 1 from storage.objects o where o.bucket_id = 'site-images' and o.name = i.path);
    delete from public.rate_limits where window_start < now() - interval '3 days';
  $$
);
