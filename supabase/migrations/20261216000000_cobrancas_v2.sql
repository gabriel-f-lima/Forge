-- FORGE · Cobranças v2: painel com 12 meses, próximos recebimentos e comparação com o mês anterior.
-- Só troca a função de leitura do painel (mesmo nome e mesmos parâmetros). Pode rodar mais de uma vez.

do $$
begin
  if to_regclass('public.pay_charges') is null then
    raise exception 'Rode antes a migração 20261215000000_cobrancas.sql e depois esta de novo.';
  end if;
end;
$$;

create or replace function public.pay_overview()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with conn as (select * from public.pay_connections where user_id = auth.uid()),
  today as (select (now() at time zone 'America/Sao_Paulo')::date as d),
  months as (
    select to_char(d, 'YYYY-MM') as month, d::date as start, (d + interval '1 month')::date as stop
    from generate_series(
      date_trunc('month', (select d from today))::date - interval '11 months',
      date_trunc('month', (select d from today))::date,
      interval '1 month'
    ) d
  ),
  mine as (select * from public.pay_charges where user_id = auth.uid())
  select case when not public.pay_allowed() then null else jsonb_build_object(
    'connection', (select jsonb_build_object(
        'id', id, 'key_hint', key_hint, 'environment', environment, 'account_name', account_name,
        'webhook', webhook_id is not null, 'webhook_last_at', webhook_last_at, 'pix_ok', pix_ok, 'created_at', created_at
      ) from conn),
    'totals', public.pay_totals(auth.uid()),
    -- 12 meses (o mais antigo primeiro): recebido pela data do pagamento; a receber e vencido pelo vencimento
    'months', (select coalesce(jsonb_agg(jsonb_build_object(
        'month', m.month,
        'received', coalesce((select sum(c.value_cents) from mine c where c.kind = 'payment'
                     and c.status in ('RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH') and c.paid_on >= m.start and c.paid_on < m.stop), 0),
        'received_net', coalesce((select sum(coalesce(c.net_cents, c.value_cents)) from mine c where c.kind = 'payment'
                     and c.status in ('RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH') and c.paid_on >= m.start and c.paid_on < m.stop), 0),
        'count', (select count(*) from mine c where c.kind = 'payment'
                     and c.status in ('RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH') and c.paid_on >= m.start and c.paid_on < m.stop),
        'pending', coalesce((select sum(c.value_cents) from mine c where c.kind = 'payment'
                     and c.status in ('PENDING', 'AWAITING_RISK_ANALYSIS') and c.due_date >= m.start and c.due_date < m.stop), 0),
        'overdue', coalesce((select sum(c.value_cents) from mine c where c.kind = 'payment'
                     and c.status = 'OVERDUE' and c.due_date >= m.start and c.due_date < m.stop), 0)
      ) order by m.month), '[]'::jsonb) from months m),
    -- o que vence nos próximos 30 dias (inclui hoje), do mais próximo ao mais distante
    'upcoming', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', c.id, 'asaas_id', c.asaas_id, 'customer_name', c.customer_name, 'customer_phone', c.customer_phone,
        'description', c.description, 'value_cents', c.value_cents, 'due_date', c.due_date, 'billing_type', c.billing_type,
        'invoice_url', c.invoice_url, 'subscription_ref', c.subscription_ref
      ) order by c.due_date, c.created_at), '[]'::jsonb)
      from (select * from mine where kind = 'payment' and status in ('PENDING', 'AWAITING_RISK_ANALYSIS')
              and due_date between (select d from today) and (select d from today) + 30
            order by due_date, created_at limit 8) c),
    'upcoming_total', coalesce((select sum(value_cents) from mine where kind = 'payment' and status in ('PENDING', 'AWAITING_RISK_ANALYSIS')
              and due_date between (select d from today) and (select d from today) + 30), 0),
    -- atrasadas (para o lembrete no WhatsApp), da mais antiga
    'late', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', c.id, 'asaas_id', c.asaas_id, 'customer_name', c.customer_name, 'customer_phone', c.customer_phone,
        'description', c.description, 'value_cents', c.value_cents, 'due_date', c.due_date, 'billing_type', c.billing_type,
        'invoice_url', c.invoice_url, 'subscription_ref', c.subscription_ref
      ) order by c.due_date), '[]'::jsonb)
      from (select * from mine where kind = 'payment' and status = 'OVERDUE' order by due_date limit 8) c),
    'charges', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', c.id, 'kind', c.kind, 'origin', c.origin, 'asaas_id', c.asaas_id, 'subscription_ref', c.subscription_ref,
        'customer_name', c.customer_name, 'customer_phone', c.customer_phone, 'description', c.description,
        'billing_type', c.billing_type, 'value_cents', c.value_cents, 'net_cents', c.net_cents, 'due_date', c.due_date,
        'status', c.status, 'invoice_url', c.invoice_url, 'site_id', c.site_id, 'site_name', s.name, 'paid_on', c.paid_on,
        'created_at', c.created_at
      ) order by c.created_at desc), '[]'::jsonb)
      from (select * from mine order by created_at desc limit 100) c
      left join public.sites s on s.id = c.site_id),
    'sites', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name) order by updated_at desc), '[]'::jsonb)
      from (select id, name, updated_at from public.sites where owner_id = auth.uid() order by updated_at desc limit 50) x)
  ) end;
$$;

revoke all on function public.pay_overview() from public, anon;
grant execute on function public.pay_overview() to authenticated;
