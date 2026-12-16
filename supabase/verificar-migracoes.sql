-- FORGE · Quais migrações já estão aplicadas neste banco?
-- Cole no SQL Editor do Supabase e rode. Só lê: não muda nada.
-- Depois rode, NA ORDEM, os arquivos de supabase/migrations/ marcados com "FALTA".

select ordem, arquivo, case when aplicada then 'sim' else 'FALTA' end as aplicada
from (values
  (1,  '20261127000000_subscriptions.sql',         to_regclass('public.subscriptions') is not null),
  (2,  '20261128000000_account_deletion.sql',      exists (select 1 from pg_proc where proname = 'request_account_deletion')),
  (3,  '20261128010000_admin.sql',                 to_regclass('public.admins') is not null),
  (4,  '20261129000000_prospect_usage.sql',        exists (select 1 from pg_proc where proname = 'prospect_usage_status')),
  (5,  '20261130000000_prospect_cache.sql',        exists (select 1 from pg_proc where proname = 'prospect_cache_get')),
  (6,  '20261201000000_prospect_hardening.sql',    exists (select 1 from pg_proc where proname = 'consume_prospect_geocode')),
  (7,  '20261202000000_sites.sql',                 to_regclass('public.sites') is not null
                                                    and to_regprocedure('public.hit_rate_limit(text, integer, integer)') is not null),
  (8,  '20261203000000_affiliates.sql',            to_regclass('public.affiliate_commissions') is not null
                                                    and to_regprocedure('public.handle_payment()') is not null),
  (9,  '20261204000000_admin_security.sql',        to_regprocedure('public.is_verified_admin()') is not null),
  (10, '20261205000000_hosting.sql',               to_regclass('public.hosting_subscriptions') is not null),
  (11, '20261206000000_billing.sql',               to_regprocedure('public.billing_apply_payment(uuid, text, integer, integer, timestamp with time zone)') is not null),
  (12, '20261207000000_billing_secret.sql',        to_regprocedure('public.billing_secret_ok(text)') is not null),
  (13, '20261208000000_billing_connect.sql',       to_regprocedure('public.billing_admin_connect(text)') is not null),
  (14, '20261209000000_billing_card_ready.sql',    exists (select 1 from information_schema.columns
                                                          where table_schema = 'public' and table_name = 'billing_customers' and column_name = 'card_ready')),
  (15, '20261210000000_billing_rate_limit.sql',    exists (select 1 from pg_proc where proname = 'billing_order_create' and prosrc like '%>= 40%')),
  (16, '20261211000000_billing_status_prices.sql', exists (select 1 from pg_proc where proname = 'billing_my_status' and prosrc like '%first_cents%')),
  (17, '20261212000000_agent.sql',                 to_regclass('public.agent_conversations') is not null),
  (18, '20261213000000_affiliate_profit.sql',      to_regclass('public.affiliate_costs') is not null),
  (19, '20261214000000_labs.sql',                  to_regclass('public.lab_runs') is not null),
  (20, '20261215000000_cobrancas.sql',             to_regclass('public.pay_connections') is not null),
  (21, '20261216000000_cobrancas_v2.sql',          exists (select 1 from pg_proc where proname = 'pay_overview' and prosrc like '%upcoming%')),
  (22, '20261217000000_affiliate_signup.sql',      to_regprocedure('public.affiliate_code_status(text)') is not null),
  (23, '20261218000000_prospect_saved.sql',        to_regclass('public.prospect_saved_queries') is not null),
  (24, '20261219000000_cobrancas_v3.sql',          to_regclass('public.push_subscriptions') is not null),
  (25, '20261220000000_funil.sql',                 to_regclass('public.crm_leads') is not null),
  (26, '20261221000000_configuracoes.sql',         to_regclass('public.billing_withdrawals') is not null
                                                    and to_regprocedure('public.settings_plan()') is not null),
  (27, '20261222000000_vitrine.sql',               to_regprocedure('public.showcase_public(text)') is not null),
  (28, '20261223000000_funil_site_cliente.sql',    to_regprocedure('public.crm_lead_take_site(uuid, uuid)') is not null),
  (29, '20261224000000_plano_explorer.sql',        exists (select 1 from pg_proc where proname = 'billing_is_plan' and prosrc like '%explorer%')),
  (30, '20261225000000_afiliado_taxa_combinada.sql', to_regprocedure('public.admin_set_affiliate_min_rate(uuid, integer)') is not null),
  (31, '20261226000000_prospect_demo.sql',         to_regclass('public.prospect_demo_settings') is not null),
  (32, '20261227000000_cotas_ia.sql',              to_regprocedure('public.sp_month()') is not null
                                                    and to_regprocedure('public.site_ai_images_today()') is not null),
  (33, '20261228000000_forge_enxuto.sql',          exists (select 1 from pg_proc where proname = 'site_plan_limits'
                                                          and prosrc like '%''forge'', ''sites_per_day'', 3, ''ai_images_per_site'', 6, ''ai_images_per_day'', 10%')),
  (34, '20261229000000_planos_prospeccao.sql',     exists (select 1 from pg_proc where proname = 'billing_is_plan' and prosrc like '%prospect_pro%')),
  (35, '20261230000000_video_abertura.sql',        to_regclass('public.site_videos') is not null
                                                    and to_regprocedure('public.site_video_state(uuid)') is not null)
) as m(ordem, arquivo, aplicada)
order by ordem;
