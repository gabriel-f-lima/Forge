-- FORGE · Hospedagem de sites em plano separado
--
-- Rode depois de 20261204000000_admin_security.sql. Pode rodar mais de uma vez.
--
-- Sites no ar por conta = incluídos no plano (Builder 0, Forge 2) + pacote de
-- hospedagem ativo (Essencial 1, Crescimento 3, Negócios 10). Pagamento pendente
-- mantém no ar (o meio de pagamento tenta de novo); cancelado tira.
-- Se a conta ficar acima do limite (pacote cancelado), os sites mais novos saem do
-- ar sozinhos: o site público só aparece se estiver dentro do limite do dono.
-- Hospedagem não gera comissão de afiliado (a tabela de pagamentos só aceita os planos).

-- avisa com clareza se a ordem das migrações não foi seguida
do $$
begin
  if to_regprocedure('public.is_verified_admin()') is null or to_regclass('public.payments') is null then
    raise exception 'Rode antes as migrações 20261203000000_affiliates.sql e 20261204000000_admin_security.sql, nessa ordem, e depois esta de novo.';
  end if;
end;
$$;

create table if not exists public.hosting_subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  package text not null check (package in ('essencial', 'crescimento', 'negocios')),
  status text not null check (status in ('active', 'past_due', 'canceled')),
  asaas_customer_id text,
  asaas_subscription_id text unique,
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.hosting_subscriptions enable row level security;
-- só o servidor de pagamentos (service_role) escreve; o app lê por funções
revoke all on table public.hosting_subscriptions from anon, authenticated;

create or replace function public.hosting_package_sites(pkg text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case pkg when 'essencial' then 1 when 'crescimento' then 3 when 'negocios' then 10 else 0 end;
$$;

-- Quantos sites a conta pode ter no ar agora.
create or replace function public.published_allowance(uid uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (select 1 from public.admins where user_id = uid) then 100
    else
      (case (select plan from public.subscriptions where user_id = uid and status in ('active', 'past_due')) when 'forge' then 2 else 0 end)
      + coalesce((select public.hosting_package_sites(package) from public.hosting_subscriptions where user_id = uid and status in ('active', 'past_due')), 0)
  end;
$$;

-- O site está dentro do limite do dono? (os mais antigos têm prioridade)
create or replace function public.site_within_allowance(sid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.sites s
    where s.id = sid and s.published_version_id is not null
      and (select count(*) from public.sites o
            where o.owner_id = s.owner_id and o.published_version_id is not null
              and (o.created_at, o.id) < (s.created_at, s.id)) < public.published_allowance(s.owner_id)
  );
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
    then jsonb_build_object('plan', 'forge', 'sites_per_day', 3, 'ai_images_per_site', 6, 'ai_text_per_site', 3,
      'max_sites', 100, 'max_images', 400, 'uploads_per_day', 100, 'max_members', 5)
    when exists (select 1 from public.subscriptions where user_id = uid and status = 'active' and plan = 'builder')
    then jsonb_build_object('plan', 'builder', 'sites_per_day', 2, 'ai_images_per_site', 5, 'ai_text_per_site', 3,
      'max_sites', 40, 'max_images', 150, 'uploads_per_day', 50, 'max_members', 3)
    else jsonb_build_object('plan', null, 'sites_per_day', 0, 'ai_images_per_site', 0, 'ai_text_per_site', 0,
      'max_sites', 0, 'max_images', 0, 'uploads_per_day', 0, 'max_members', 0)
  end || jsonb_build_object('max_published', public.published_allowance(uid));
$$;

create or replace function public.publish_site(sid uuid, desired_slug text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  allowance integer := public.published_allowance(auth.uid());
  d jsonb;
  version jsonb;
  clean_slug text := lower(trim(desired_slug));
begin
  perform public.require_site_role(sid, true);
  if allowance = 0 then
    raise exception 'hosting_required';
  end if;
  if not public.hit_rate_limit('site_publish', 20, 3600) then
    raise exception 'rate_limited';
  end if;
  select doc into d from public.sites where id = sid;
  if (d #>> '{business,confirmed}') is distinct from 'true' or coalesce(trim(d #>> '{business,name}'), '') = '' then
    raise exception 'business_not_confirmed';
  end if;
  if clean_slug is null or clean_slug !~ '^[a-z0-9][a-z0-9-]{1,46}[a-z0-9]$' or clean_slug ~ '--'
     or clean_slug in ('admin', 'api', 'auth', 'app', 'www', 'forge', 'login', 'entrar', 'conta', 'painel',
                       'suporte', 'contato', 'privacidade', 'termos', 'compras', 'planos', 'sites', 'static', 'img') then
    raise exception 'invalid_slug';
  end if;
  if exists (select 1 from public.sites where slug = clean_slug and id <> sid) then
    raise exception 'slug_taken';
  end if;
  -- os outros sites no ar já ocupam todas as vagas?
  if (select count(*) from public.sites where owner_id = auth.uid() and published_version_id is not null and id <> sid) >= allowance then
    raise exception 'limit_published';
  end if;
  version := public.insert_site_version(sid, 'published');
  update public.sites
     set slug = clean_slug, published_version_id = (version ->> 'id')::uuid, published_at = now()
   where id = sid;
  return jsonb_build_object('slug', clean_slug, 'number', version -> 'number');
end;
$$;

-- Site público: só a versão publicada e só se estiver dentro do limite do dono.
create or replace function public.public_site(site_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('name', s.name, 'doc', v.doc, 'published_at', s.published_at)
  from public.sites s join public.site_versions v on v.id = s.published_version_id
  where s.slug = lower(site_slug) and public.site_within_allowance(s.id);
$$;

-- Lista de sites com o que a página de Projetos precisa (prévia e se está no ar de verdade).
create or replace function public.list_sites()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', s.id, 'name', s.name, 'niche', s.niche, 'slug', s.slug,
    'published', s.published_version_id is not null,
    'live', public.site_within_allowance(s.id),
    'updated_at', s.updated_at,
    'role', case when s.owner_id = auth.uid() then 'owner' else 'editor' end,
    'preview', jsonb_build_object(
      'theme', s.doc -> 'theme',
      'name', s.doc #>> '{business,name}',
      'confirmed', (s.doc #>> '{business,confirmed}') = 'true',
      'hero', (select x from jsonb_array_elements(case when jsonb_typeof(s.doc -> 'sections') = 'array' then s.doc -> 'sections' else '[]'::jsonb end) x
               where x ->> 'type' = 'hero' limit 1))
  ) order by s.updated_at desc), '[]'::jsonb)
  from public.sites s
  where s.owner_id = auth.uid()
     or exists (select 1 from public.site_members m where m.site_id = s.id and m.user_id = auth.uid());
$$;

-- Limites e uso da conta (Projetos e Painel).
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
    'images_total', (select count(*) from public.site_images where owner_id = auth.uid()),
    'published_total', (select count(*) from public.sites where owner_id = auth.uid() and published_version_id is not null),
    'hosting_package', (select package from public.hosting_subscriptions where user_id = auth.uid() and status in ('active', 'past_due')),
    'included_published', case when exists (select 1 from public.subscriptions where user_id = auth.uid() and status in ('active', 'past_due') and plan = 'forge') then 2 else 0 end
  );
$$;

revoke all on function public.hosting_package_sites(text) from public, anon, authenticated;
revoke all on function public.published_allowance(uuid) from public, anon, authenticated;
revoke all on function public.site_within_allowance(uuid) from public, anon, authenticated;
