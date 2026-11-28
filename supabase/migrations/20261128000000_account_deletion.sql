-- FORGE · exclusão de conta com carência de 15 dias
-- Pedir a exclusão desativa a conta (o app a trata como deslogada) e agenda
-- a remoção para 15 dias depois. Entrar de novo nesse período cancela.
-- Um job diário (pg_cron) apaga as contas vencidas. O app não tem a chave
-- secreta: tudo roda nestas funções, que só agem sobre a conta de quem chama.
-- Rode depois de 20261127000000_subscriptions.sql.

drop function if exists public.delete_own_account();

create table public.account_deletions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  requested_at timestamptz not null default now(),
  delete_after timestamptz not null
);

alter table public.account_deletions enable row level security;
revoke all on table public.account_deletions from anon, authenticated;
grant select on table public.account_deletions to authenticated;

create policy "usuario le o proprio pedido de exclusao"
  on public.account_deletions
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Agenda a exclusão. Exige código conferido há até 10 minutos e recusa se
-- houver assinatura ativa (o Asaas continuaria cobrando).
create or replace function public.request_account_deletion()
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  due timestamptz := now() + interval '15 days';
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;

  if not exists (
    select 1
    from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) as m
    where (m ->> 'timestamp')::bigint > extract(epoch from now()) - 600
  ) then
    raise exception 'reauthentication_required';
  end if;

  if exists (
    select 1 from public.subscriptions
    where user_id = uid and status in ('active', 'past_due')
  ) then
    raise exception 'active_subscription';
  end if;

  insert into public.account_deletions (user_id, delete_after)
  values (uid, due)
  on conflict (user_id) do update set requested_at = now(), delete_after = excluded.delete_after;

  return due;
end;
$$;

-- Cancela a exclusão pendente. Chamado a cada login; true se havia pedido.
create or replace function public.cancel_account_deletion()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.account_deletions where user_id = auth.uid();
  return found;
end;
$$;

revoke all on function public.request_account_deletion() from public, anon;
revoke all on function public.cancel_account_deletion() from public, anon;
grant execute on function public.request_account_deletion() to authenticated;
grant execute on function public.cancel_account_deletion() to authenticated;

-- Remoção definitiva diária (03:17 UTC) das contas com prazo vencido.
-- Se o comando abaixo falhar, ative o pg_cron em Database → Extensions e rode de novo.
create extension if not exists pg_cron;

select cron.schedule(
  'forge-excluir-contas-vencidas',
  '17 3 * * *',
  $$ delete from auth.users where id in (select user_id from public.account_deletions where delete_after <= now()) $$
);
