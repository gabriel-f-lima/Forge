-- FORGE · assinaturas
-- Uma linha por usuário. O app só LÊ a própria linha; quem escreve é o
-- servidor de pagamentos (webhook do Asaas) com a chave secreta, que ignora RLS.
-- Rode no SQL Editor do Supabase ou com `supabase db push`.

create table public.subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan text not null check (plan in ('explorer', 'builder', 'forge')),
  status text not null check (status in ('active', 'past_due', 'canceled')),
  asaas_customer_id text,
  asaas_subscription_id text unique,
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.subscriptions enable row level security;

-- Defesa em profundidade: além da RLS, só a leitura é concedida.
revoke all on table public.subscriptions from anon, authenticated;
grant select on table public.subscriptions to authenticated;

create policy "usuario le a propria assinatura"
  on public.subscriptions
  for select
  to authenticated
  using ((select auth.uid()) = user_id);
