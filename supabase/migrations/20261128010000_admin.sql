-- FORGE · administração
-- Quem é admin fica nesta tabela (por id de usuário, nunca por e-mail no
-- código). Ninguém lê nem escreve nela pelo app: só as funções abaixo a
-- consultam. Para tornar alguém admin, rode no SQL Editor (a pessoa precisa
-- ter entrado ao menos uma vez):
--   insert into public.admins (user_id)
--   select id from auth.users where email = 'EMAIL-DA-PESSOA';

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;
revoke all on table public.admins from anon, authenticated;

-- Contexto da sessão numa única consulta: plano ativo, exclusão pendente e admin.
create or replace function public.account_context()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'plan', (select plan from public.subscriptions where user_id = auth.uid() and status = 'active'),
    'deletion_pending', exists (select 1 from public.account_deletions where user_id = auth.uid()),
    'is_admin', exists (select 1 from public.admins where user_id = auth.uid())
  );
$$;

-- Panorama do painel administrativo. Recusa quem não é admin.
create or replace function public.admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if not exists (select 1 from public.admins where user_id = auth.uid()) then
    raise exception 'forbidden';
  end if;

  return jsonb_build_object(
    'users_total', (select count(*) from auth.users),
    'users_7d', (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'users_30d', (select count(*) from auth.users where created_at > now() - interval '30 days'),
    'active_7d', (select count(*) from auth.users where last_sign_in_at > now() - interval '7 days'),
    'providers', (
      select coalesce(jsonb_object_agg(provider, n), '{}'::jsonb)
      from (
        select coalesce(raw_app_meta_data ->> 'provider', 'email') as provider, count(*) as n
        from auth.users group by 1
      ) t
    ),
    'signups_daily', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'count', coalesce(s.n, 0)) order by d.day), '[]'::jsonb)
      from (select (today - g)::date as day from generate_series(0, 29) as g) d
      left join (
        select (created_at at time zone 'America/Sao_Paulo')::date as day, count(*) as n
        from auth.users
        where created_at > now() - interval '31 days'
        group by 1
      ) s on s.day = d.day
    ),
    'subscriptions', (
      select coalesce(jsonb_agg(jsonb_build_object('plan', plan, 'status', status, 'count', n)), '[]'::jsonb)
      from (select plan, status, count(*) as n from public.subscriptions group by 1, 2) t
    ),
    'deletions_pending', (select count(*) from public.account_deletions),
    'recent_users', (
      select coalesce(jsonb_agg(to_jsonb(u) order by u.created_at desc), '[]'::jsonb)
      from (
        select
          au.email,
          coalesce(au.raw_app_meta_data ->> 'provider', 'email') as provider,
          au.created_at,
          au.last_sign_in_at,
          s.plan,
          (d.user_id is not null) as deletion_pending
        from auth.users au
        left join public.subscriptions s on s.user_id = au.id and s.status = 'active'
        left join public.account_deletions d on d.user_id = au.id
        order by au.created_at desc
        limit 20
      ) u
    )
  );
end;
$$;

revoke all on function public.account_context() from public, anon;
revoke all on function public.admin_overview() from public, anon;
grant execute on function public.account_context() to authenticated;
grant execute on function public.admin_overview() to authenticated;
