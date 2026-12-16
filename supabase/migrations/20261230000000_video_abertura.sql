-- FORGE · Vídeo da abertura: a IA anima a foto (planos Builder e Forge)
--
-- Rode depois de 20261229000000_planos_prospeccao.sql. Pode rodar mais de uma vez.
--
--   · Cota do mês por pessoa (horário de Brasília): Builder 5 vídeos, Forge e admin 10.
--     Só em sites cujo dono tem Builder ou Forge (é o plano do dono que libera o vídeo no site).
--   · O servidor pede o vídeo à fal; o navegador do editor deixa o arquivo leve e fácil de rolar.
--   · Um pedido por vez em cada site. Pedido que falha volta para a cota.
--   · Só o servidor avança ou devolve um pedido: ele assina cada pedido com um código que o
--     navegador não conhece (aqui fica só o hash). Quem chama o banco direto não consegue usar
--     a chave da fal nem pegar a cota de volta de um vídeo que foi gerado.
--   · O armazenamento passa a aceitar mp4 (até 8 MB) só nos caminhos reservados para o vídeo.

do $$
begin
  if to_regprocedure('public.sp_month()') is null or to_regprocedure('public.site_plan_limits(uuid)') is null
     or to_regprocedure('public.can_upload_site_image(text)') is null then
    raise exception 'Rode antes todas as migrações até 20261229000000_planos_prospeccao.sql, nessa ordem, e depois esta de novo.';
  end if;
end;
$$;

create table if not exists public.site_videos (
  id uuid primary key,
  site_id uuid not null references public.sites (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete cascade,
  month text not null check (month ~ '^\d{4}-\d{2}$'),
  poster_path text not null unique,
  video_path text not null unique,
  -- reserved: foto enviada · animating: a fal está gerando · ready: vídeo da fal pronto, falta deixar leve
  -- compressing: o servidor está comprimindo (navegador sem suporte) · done: no armazenamento · failed: devolvido
  status text not null default 'reserved' check (status in ('reserved', 'animating', 'ready', 'compressing', 'done', 'failed')),
  request_id text check (request_id is null or request_id ~ '^[0-9a-f-]{36}$'),
  token_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists site_videos_creator_month on public.site_videos (created_by, month);
create index if not exists site_videos_site on public.site_videos (site_id, created_at desc);
alter table public.site_videos enable row level security;
revoke all on table public.site_videos from anon, authenticated;

-- Vídeos por mês do plano de quem pede (0 = sem acesso).
create or replace function public.site_video_limit(uid uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when (uid = auth.uid() and public.is_verified_admin())
      or exists (select 1 from public.subscriptions where user_id = uid and status = 'active' and plan = 'forge') then 10
    when exists (select 1 from public.subscriptions where user_id = uid and status = 'active' and plan = 'builder') then 5
    else 0
  end;
$$;
revoke all on function public.site_video_limit(uuid) from public, anon, authenticated;

-- Cota do mês de quem chama e o último pedido do site (o editor retoma um pedido em andamento).
create or replace function public.site_video_state(sid uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_site_role(sid, false);
  return jsonb_build_object(
    'used', (select count(*) from public.site_videos
              where created_by = auth.uid() and month = public.sp_month() and status <> 'failed'),
    'limit', public.site_video_limit(auth.uid()),
    'latest', (select jsonb_build_object('id', v.id, 'status', v.status, 'mine', v.created_by = auth.uid(),
                        'poster', v.poster_path, 'video', v.video_path,
                        'fresh', v.updated_at > now() - interval '30 minutes')
                 from public.site_videos v
                where v.site_id = sid and v.status <> 'failed'
                order by v.created_at desc limit 1)
  );
end;
$$;

-- Reserva um vídeo (o servidor escolhe o id e o código). Devolve os caminhos da foto e do vídeo.
create or replace function public.reserve_site_video(sid uuid, job uuid, token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  owner uuid;
  lim integer := public.site_video_limit(auth.uid());
  poster text;
  video text;
begin
  perform public.require_site_role(sid, false);
  if job is null or coalesce(length(token), 0) < 32 then
    raise exception 'invalid_video';
  end if;
  select owner_id into owner from public.sites where id = sid;
  if lim = 0 or coalesce(public.site_plan_limits(owner) ->> 'plan', '') not in ('builder', 'forge') then
    raise exception 'plan_required_video';
  end if;
  if not public.hit_rate_limit('video', 12, 3600) then
    raise exception 'rate_limited';
  end if;
  perform pg_advisory_xact_lock(hashtext('site_video:' || uid::text));
  if exists (select 1 from public.site_videos
              where site_id = sid and status in ('reserved', 'animating', 'ready', 'compressing')
                and updated_at > now() - interval '30 minutes') then
    raise exception 'video_busy';
  end if;
  if (select count(*) from public.site_videos where created_by = uid and month = public.sp_month() and status <> 'failed') >= lim then
    raise exception 'limit_videos_month';
  end if;
  poster := owner::text || '/' || gen_random_uuid()::text || '.jpg';
  video := owner::text || '/' || job::text || '.mp4';
  insert into public.site_videos (id, site_id, owner_id, created_by, month, poster_path, video_path, token_hash)
  values (job, sid, owner, uid, public.sp_month(), poster, video, md5(token));
  return jsonb_build_object('id', job, 'poster', poster, 'video', video);
end;
$$;

-- Pedido visto pelo servidor (só com o código dele).
create or replace function public.site_video_job(job uuid, token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('id', id, 'site_id', site_id, 'status', status, 'request_id', request_id,
                            'poster', poster_path, 'video', video_path)
    from public.site_videos
   where id = job and created_by = auth.uid() and token_hash = md5(coalesce(token, ''));
$$;

-- Avança o pedido (só o servidor, com o código). Passos permitidos:
-- reserved → animating (com o pedido da fal) → ready → [compressing (com o pedido da fal)] → done.
create or replace function public.advance_site_video(job uuid, token text, next_status text, request text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  update public.site_videos
     set status = next_status, request_id = coalesce(request, request_id), updated_at = now()
   where id = job and created_by = auth.uid() and token_hash = md5(coalesce(token, ''))
     and ((status = 'reserved' and next_status = 'animating' and request is not null)
       or (status = 'animating' and next_status = 'ready')
       or (status = 'ready' and next_status = 'compressing' and request is not null)
       or (status in ('ready', 'compressing') and next_status = 'done'))
  returning jsonb_build_object('id', id, 'status', status, 'poster', poster_path, 'video', video_path) into result;
  if result is null then
    raise exception 'forbidden';
  end if;
  return result;
end;
$$;

-- A geração falhou: o vídeo volta para a cota. Só o servidor (com o código) e só antes de ficar pronto.
create or replace function public.fail_site_video(job uuid, token text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.site_videos set status = 'failed', updated_at = now()
   where id = job and created_by = auth.uid() and token_hash = md5(coalesce(token, '')) and status <> 'done';
  return found;
end;
$$;

-- Envio ao armazenamento: fotos reservadas e, agora, a foto e o vídeo de um pedido em andamento.
create or replace function public.can_upload_site_image(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.site_images where path = object_name and created_by = auth.uid())
      or exists (select 1 from public.site_videos
                  where created_by = auth.uid()
                    and ((poster_path = object_name and status = 'reserved')
                      or (video_path = object_name and status in ('ready', 'compressing'))));
$$;

update storage.buckets
   set file_size_limit = 8388608, allowed_mime_types = array['image/webp', 'image/png', 'image/jpeg', 'video/mp4']
 where id = 'site-images';

do $$
declare
  fn text;
begin
  foreach fn in array array[
    'site_video_state(uuid)', 'reserve_site_video(uuid, uuid, text)', 'site_video_job(uuid, text)',
    'advance_site_video(uuid, text, text, text)', 'fail_site_video(uuid, text)', 'can_upload_site_image(text)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', fn);
    execute format('grant execute on function public.%s to authenticated', fn);
  end loop;
end $$;
