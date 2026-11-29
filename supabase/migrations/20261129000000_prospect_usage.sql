-- FORGE · cota da prospecção
-- Guarda só QUANTAS requisições cada pessoa usou no mês. Nenhum resultado
-- da TomTom é armazenado (os termos proíbem guardar os resultados).
-- Cota mensal: Builder 100, Forge 300, admin 300. Mês no fuso de Brasília.
-- Rode depois de 20261128010000_admin.sql.

create table public.prospect_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  month date not null,
  requests integer not null default 0 check (requests >= 0),
  primary key (user_id, month)
);

alter table public.prospect_usage enable row level security;
revoke all on table public.prospect_usage from anon, authenticated;
grant select on table public.prospect_usage to authenticated;

create policy "usuario le o proprio uso de prospeccao"
  on public.prospect_usage for select to authenticated
  using ((select auth.uid()) = user_id);

-- Cota mensal de quem chama, conforme plano ativo (ou admin).
create or replace function public.prospect_quota()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (select 1 from public.admins where user_id = auth.uid()) then 300
    when exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'active' and plan = 'forge') then 300
    when exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'active' and plan = 'builder') then 100
    else 0
  end;
$$;

-- Uso do mês corrente e cota, para exibir na tela.
create or replace function public.prospect_usage_status()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'used', coalesce((
      select requests from public.prospect_usage
      where user_id = auth.uid()
        and month = date_trunc('month', now() at time zone 'America/Sao_Paulo')::date
    ), 0),
    'quota', public.prospect_quota()
  );
$$;

-- Reserva requisições ANTES de chamar a TomTom. Atômico: nunca passa da cota.
-- Não existe função de estorno, de propósito (seria um jeito de burlar a cota).
create or replace function public.consume_prospect_requests(amount integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  current_month date := date_trunc('month', now() at time zone 'America/Sao_Paulo')::date;
  quota integer := public.prospect_quota();
  used integer;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if amount is null or amount < 1 or amount > 10 then
    raise exception 'invalid_amount';
  end if;

  insert into public.prospect_usage (user_id, month, requests)
  values (uid, current_month, 0)
  on conflict (user_id, month) do nothing;

  update public.prospect_usage
     set requests = requests + amount
   where user_id = uid and month = current_month and requests + amount <= quota
  returning requests into used;

  if used is null then
    select requests into used from public.prospect_usage where user_id = uid and month = current_month;
    return jsonb_build_object('ok', false, 'used', coalesce(used, 0), 'quota', quota);
  end if;
  return jsonb_build_object('ok', true, 'used', used, 'quota', quota);
end;
$$;

revoke all on function public.prospect_quota() from public, anon;
revoke all on function public.prospect_usage_status() from public, anon;
revoke all on function public.consume_prospect_requests(integer) from public, anon;
grant execute on function public.prospect_quota() to authenticated;
grant execute on function public.prospect_usage_status() to authenticated;
grant execute on function public.consume_prospect_requests(integer) to authenticated;
