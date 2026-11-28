-- FORGE · exclusão da própria conta
-- O app não tem a chave secreta, então a exclusão roda nesta função
-- (security definer), que só apaga a conta de quem chama.
-- Exige login recente (código conferido há até 10 minutos), barrando um
-- token antigo ou roubado. Recusa se houver assinatura ativa: o Asaas
-- continuaria cobrando. Rode depois de 20261127000000_subscriptions.sql.

create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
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

  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
