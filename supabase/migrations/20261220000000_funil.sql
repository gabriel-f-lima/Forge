-- FORGE · Funil de clientes.
-- Um cartão por cliente, em etapas (Primeiro contato → Fazendo o site → Proposta enviada → Fechado, ou Perdido),
-- com tarefas (data), notas e histórico só com fatos reais.
-- Avança sozinho: criar um site cria o cartão; publicar o site leva para "Proposta enviada"; uma cobrança desse
-- site paga no Asaas leva para "Fechado" e soma o valor recebido.
-- Nada vem da Prospecção (os termos da TomTom não deixam guardar resultados sem acordo por escrito).
-- Planos Builder e Forge (os mesmos das Cobranças). Pode rodar mais de uma vez.

do $$
begin
  if to_regclass('public.pay_charges') is null or to_regclass('public.sites') is null then
    raise exception 'Rode antes as migrações dos sites e das Cobranças (20261202, 20261215, 20261216 e 20261219) e depois esta de novo.';
  end if;
end;
$$;

-- ── Tabelas ───────────────────────────────────────────────────────────────

create table if not exists public.crm_leads (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  contact text check (contact is null or char_length(contact) between 1 and 80),
  phone text check (phone is null or phone ~ '^[0-9]{10,13}$'),
  niche text check (niche is null or char_length(niche) between 1 and 40),
  place text check (place is null or char_length(place) between 1 and 80),
  stage text not null default 'contato' check (stage in ('contato', 'site', 'proposta', 'fechado', 'perdido')),
  -- site: nasceu ao criar um site; manual: digitado na tela do funil
  origin text not null default 'manual' check (origin in ('manual', 'site')),
  site_id uuid references public.sites (id) on delete set null,
  expected_cents integer check (expected_cents is null or expected_cents between 0 and 100000000),
  received_cents integer not null default 0 check (received_cents between 0 and 2000000000),
  priority boolean not null default false,
  lost_reason text check (lost_reason is null or char_length(lost_reason) between 1 and 120),
  archived_at timestamptz,
  stage_changed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists crm_leads_owner_idx on public.crm_leads (owner_id, stage);
-- um cartão por site: é assim que publicar e receber sabem qual cartão mover
create unique index if not exists crm_leads_site_idx on public.crm_leads (site_id) where site_id is not null;

create table if not exists public.crm_tasks (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.crm_leads (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  due_on date,
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists crm_tasks_lead_idx on public.crm_tasks (lead_id);
create index if not exists crm_tasks_owner_due_idx on public.crm_tasks (owner_id, due_on) where done_at is null;

create table if not exists public.crm_notes (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.crm_leads (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists crm_notes_lead_idx on public.crm_notes (lead_id, created_at desc);

-- Histórico: só o que aconteceu de fato (nada de "criado" antes de criar).
create table if not exists public.crm_events (
  id bigint generated always as identity primary key,
  lead_id uuid not null references public.crm_leads (id) on delete cascade,
  kind text not null check (kind in ('created', 'stage', 'site_linked', 'site_unlinked', 'site_published',
                                     'charge_paid', 'charge_refunded', 'task_done', 'archived', 'restored')),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  created_at timestamptz not null default now()
);
create index if not exists crm_events_lead_idx on public.crm_events (lead_id, id desc);

alter table public.crm_leads enable row level security;
alter table public.crm_tasks enable row level security;
alter table public.crm_notes enable row level security;
alter table public.crm_events enable row level security;
revoke all on public.crm_leads, public.crm_tasks, public.crm_notes, public.crm_events from anon, authenticated;

-- ── Ajudantes ─────────────────────────────────────────────────────────────

-- Confere plano e limite de escritas (600 por hora) de quem chama.
create or replace function public.crm_guard(p_write boolean)
returns uuid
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
  if not public.pay_allowed() then
    raise exception 'plan_required';
  end if;
  if p_write and not public.hit_rate_limit('crm:write', 600, 3600) then
    raise exception 'rate_limited';
  end if;
  return uid;
end;
$$;

create or replace function public.crm_event(p_lead uuid, p_kind text, p_data jsonb)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.crm_events (lead_id, kind, data) values (p_lead, p_kind, coalesce(p_data, '{}'::jsonb));
$$;

-- ── Leitura ───────────────────────────────────────────────────────────────

-- Quadro: todos os cartões (inclui arquivados; a tela filtra) e os sites da pessoa para ligar.
create or replace function public.crm_board()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.crm_guard(false);
  today date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  return jsonb_build_object(
    'today', to_char(today, 'YYYY-MM-DD'),
    'leads', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', l.id, 'name', l.name, 'contact', l.contact, 'phone', l.phone, 'niche', l.niche, 'place', l.place,
        'stage', l.stage, 'origin', l.origin, 'site_id', l.site_id, 'site_name', s.name, 'site_slug', s.slug,
        'site_published', s.published_version_id is not null,
        'expected_cents', l.expected_cents, 'received_cents', l.received_cents, 'priority', l.priority,
        'lost_reason', l.lost_reason, 'archived', l.archived_at is not null,
        'created_at', l.created_at, 'stage_changed_at', l.stage_changed_at,
        'open_tasks', (select count(*) from public.crm_tasks t where t.lead_id = l.id and t.done_at is null),
        'late_tasks', (select count(*) from public.crm_tasks t where t.lead_id = l.id and t.done_at is null and t.due_on < today),
        'next_due', (select min(t.due_on) from public.crm_tasks t where t.lead_id = l.id and t.done_at is null),
        'notes', (select count(*) from public.crm_notes n where n.lead_id = l.id)
      ) order by l.priority desc, l.stage_changed_at desc)
      from public.crm_leads l left join public.sites s on s.id = l.site_id
      where l.owner_id = uid
    ), '[]'::jsonb),
    'sites', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id, 'name', s.name, 'published', s.published_version_id is not null,
        'lead_id', (select l.id from public.crm_leads l where l.site_id = s.id)
      ) order by s.updated_at desc)
      from (select * from public.sites where owner_id = uid order by updated_at desc limit 200) s
    ), '[]'::jsonb)
  );
end;
$$;

-- Um cartão com tarefas, notas e histórico (os 100 fatos mais recentes).
create or replace function public.crm_lead(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.crm_guard(false);
begin
  if not exists (select 1 from public.crm_leads where id = p_id and owner_id = uid) then
    raise exception 'not_found';
  end if;
  return jsonb_build_object(
    'tasks', coalesce((
      select jsonb_agg(jsonb_build_object('id', id, 'title', title, 'due_on', due_on, 'done', done_at is not null, 'created_at', created_at)
        order by done_at is not null, due_on nulls last, created_at)
      from public.crm_tasks where lead_id = p_id), '[]'::jsonb),
    'notes', coalesce((
      select jsonb_agg(jsonb_build_object('id', id, 'body', body, 'created_at', created_at) order by created_at desc)
      from public.crm_notes where lead_id = p_id), '[]'::jsonb),
    'events', coalesce((
      select jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'data', data, 'created_at', created_at) order by id desc)
      from (select * from public.crm_events where lead_id = p_id order by id desc limit 100) e), '[]'::jsonb)
  );
end;
$$;

-- Resumo para o Painel: valor em aberto, fechado no mês e as próximas tarefas (atrasadas e de hoje primeiro).
create or replace function public.crm_summary()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.crm_guard(false);
  today date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  return jsonb_build_object(
    'today', to_char(today, 'YYYY-MM-DD'),
    'open_count', (select count(*) from public.crm_leads where owner_id = uid and archived_at is null and stage in ('contato', 'site', 'proposta')),
    'open_cents', coalesce((select sum(expected_cents) from public.crm_leads
                            where owner_id = uid and archived_at is null and stage in ('contato', 'site', 'proposta')), 0),
    'closed_month', (select count(*) from public.crm_leads where owner_id = uid and stage = 'fechado'
                       and stage_changed_at >= (date_trunc('month', today)::date)::timestamp at time zone 'America/Sao_Paulo'),
    'late', (select count(*) from public.crm_tasks t join public.crm_leads l on l.id = t.lead_id
               where t.owner_id = uid and t.done_at is null and t.due_on < today and l.archived_at is null),
    'tasks', coalesce((
      select jsonb_agg(x order by x->>'due_on')
      from (
        select jsonb_build_object('id', t.id, 'title', t.title, 'due_on', t.due_on, 'lead_id', l.id, 'lead_name', l.name) as x
        from public.crm_tasks t join public.crm_leads l on l.id = t.lead_id
        where t.owner_id = uid and t.done_at is null and t.due_on <= today + 1 and l.archived_at is null
        order by t.due_on limit 5
      ) q), '[]'::jsonb)
  );
end;
$$;

-- ── Cartões ───────────────────────────────────────────────────────────────

-- Cria (sem id) ou edita um cartão. Campos vazios viram nulos.
create or replace function public.crm_lead_save(p jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.crm_guard(true);
  v_id uuid := nullif(p->>'id', '')::uuid;
  v_name text := trim(coalesce(p->>'name', ''));
  v_contact text := nullif(trim(coalesce(p->>'contact', '')), '');
  v_phone text := nullif(regexp_replace(coalesce(p->>'phone', ''), '[^0-9]', '', 'g'), '');
  v_niche text := nullif(trim(coalesce(p->>'niche', '')), '');
  v_place text := nullif(trim(coalesce(p->>'place', '')), '');
  v_stage text := coalesce(nullif(p->>'stage', ''), 'contato');
  v_site uuid := nullif(p->>'site_id', '')::uuid;
  v_value integer;
  v_priority boolean := coalesce((p->>'priority')::boolean, false);
  v_old public.crm_leads;
  v_site_name text;
begin
  if char_length(v_name) not between 1 and 80 then raise exception 'invalid_name'; end if;
  if v_contact is not null and char_length(v_contact) > 80 then raise exception 'invalid_contact'; end if;
  if v_phone is not null and v_phone !~ '^[0-9]{10,13}$' then raise exception 'invalid_phone'; end if;
  if v_niche is not null and char_length(v_niche) > 40 then raise exception 'invalid_niche'; end if;
  if v_place is not null and char_length(v_place) > 80 then raise exception 'invalid_place'; end if;
  begin
    v_value := nullif(p->>'expected_cents', '')::integer;
  exception when others then
    raise exception 'invalid_value';
  end;
  if v_value is not null and v_value not between 0 and 100000000 then raise exception 'invalid_value'; end if;
  if v_site is not null then
    select name into v_site_name from public.sites where id = v_site and owner_id = uid;
    if v_site_name is null then raise exception 'site_not_found'; end if;
    if exists (select 1 from public.crm_leads where site_id = v_site and id is distinct from v_id) then
      raise exception 'site_taken';
    end if;
  end if;

  if v_id is null then
    if v_stage not in ('contato', 'site', 'proposta') then raise exception 'invalid_stage'; end if;
    if (select count(*) from public.crm_leads where owner_id = uid) >= 2000 then raise exception 'limit_leads'; end if;
    insert into public.crm_leads (owner_id, name, contact, phone, niche, place, stage, origin, site_id, expected_cents, priority)
    values (uid, v_name, v_contact, v_phone, v_niche, v_place, v_stage, 'manual', v_site, v_value, v_priority)
    returning id into v_id;
    perform public.crm_event(v_id, 'created', jsonb_build_object('origin', 'manual', 'stage', v_stage));
    if v_site is not null then
      perform public.crm_event(v_id, 'site_linked', jsonb_build_object('site', v_site_name));
    end if;
    return v_id;
  end if;

  select * into v_old from public.crm_leads where id = v_id and owner_id = uid for update;
  if v_old.id is null then raise exception 'not_found'; end if;
  update public.crm_leads
     set name = v_name, contact = v_contact, phone = v_phone, niche = v_niche, place = v_place,
         site_id = v_site, expected_cents = v_value, priority = v_priority, updated_at = now()
   where id = v_id;
  if v_site is distinct from v_old.site_id then
    if v_site is null then
      perform public.crm_event(v_id, 'site_unlinked', jsonb_build_object('site', (select name from public.sites where id = v_old.site_id)));
    else
      perform public.crm_event(v_id, 'site_linked', jsonb_build_object('site', v_site_name));
    end if;
  end if;
  return v_id;
end;
$$;

-- Muda de etapa (arrastar ou "Mover para"). Perdido aceita um motivo curto.
create or replace function public.crm_lead_move(p_id uuid, p_stage text, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.crm_guard(true);
  v_from text;
  v_reason text := nullif(trim(coalesce(p_reason, '')), '');
begin
  if p_stage not in ('contato', 'site', 'proposta', 'fechado', 'perdido') then raise exception 'invalid_stage'; end if;
  if v_reason is not null and char_length(v_reason) > 120 then raise exception 'invalid_reason'; end if;
  select stage into v_from from public.crm_leads where id = p_id and owner_id = uid for update;
  if v_from is null then raise exception 'not_found'; end if;
  if v_from = p_stage then return; end if;
  update public.crm_leads
     set stage = p_stage, stage_changed_at = now(), updated_at = now(),
         lost_reason = case when p_stage = 'perdido' then v_reason end
   where id = p_id;
  perform public.crm_event(p_id, 'stage', jsonb_strip_nulls(jsonb_build_object('from', v_from, 'to', p_stage, 'reason', v_reason)));
end;
$$;

create or replace function public.crm_lead_archive(p_id uuid, p_archive boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.crm_guard(true);
  v_was boolean;
begin
  select archived_at is not null into v_was from public.crm_leads where id = p_id and owner_id = uid for update;
  if v_was is null then raise exception 'not_found'; end if;
  if v_was = p_archive then return; end if;
  update public.crm_leads set archived_at = case when p_archive then now() end, updated_at = now() where id = p_id;
  perform public.crm_event(p_id, case when p_archive then 'archived' else 'restored' end, '{}'::jsonb);
end;
$$;

create or replace function public.crm_lead_delete(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.crm_guard(true);
begin
  delete from public.crm_leads where id = p_id and owner_id = uid;
  if not found then raise exception 'not_found'; end if;
end;
$$;

-- Cria cartões para os sites que ainda não têm (para quem já tinha sites antes do funil).
create or replace function public.crm_import_sites()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.crm_guard(true);
  room integer := 2000 - (select count(*) from public.crm_leads where owner_id = uid);
  r record;
  n integer := 0;
  v_id uuid;
begin
  for r in
    select s.id, s.name, s.niche, s.published_version_id is not null as published
    from public.sites s
    where s.owner_id = uid and not exists (select 1 from public.crm_leads l where l.site_id = s.id)
    order by s.created_at
    limit greatest(room, 0)
  loop
    insert into public.crm_leads (owner_id, name, niche, stage, origin, site_id)
    values (uid, left(r.name, 80), left(r.niche, 40), case when r.published then 'proposta' else 'site' end, 'site', r.id)
    returning id into v_id;
    perform public.crm_event(v_id, 'created', jsonb_build_object('origin', 'site', 'stage', case when r.published then 'proposta' else 'site' end));
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- ── Tarefas e notas ───────────────────────────────────────────────────────

create or replace function public.crm_task_add(p_lead uuid, p_title text, p_due date)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.crm_guard(true);
  v_title text := trim(coalesce(p_title, ''));
  v_id uuid;
begin
  if char_length(v_title) not between 1 and 120 then raise exception 'invalid_title'; end if;
  if p_due is not null and p_due not between date '2020-01-01' and date '2100-12-31' then raise exception 'invalid_date'; end if;
  if not exists (select 1 from public.crm_leads where id = p_lead and owner_id = uid) then raise exception 'not_found'; end if;
  if (select count(*) from public.crm_tasks where lead_id = p_lead) >= 100 then raise exception 'limit_tasks'; end if;
  insert into public.crm_tasks (lead_id, owner_id, title, due_on) values (p_lead, uid, v_title, p_due) returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.crm_task_done(p_task uuid, p_done boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.crm_guard(true);
  t public.crm_tasks;
begin
  select * into t from public.crm_tasks where id = p_task and owner_id = uid for update;
  if t.id is null then raise exception 'not_found'; end if;
  if (t.done_at is not null) = p_done then return; end if;
  update public.crm_tasks set done_at = case when p_done then now() end where id = p_task;
  if p_done then
    perform public.crm_event(t.lead_id, 'task_done', jsonb_build_object('title', t.title));
  end if;
end;
$$;

create or replace function public.crm_task_delete(p_task uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.crm_guard(true);
begin
  delete from public.crm_tasks where id = p_task and owner_id = uid;
  if not found then raise exception 'not_found'; end if;
end;
$$;

create or replace function public.crm_note_add(p_lead uuid, p_body text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.crm_guard(true);
  v_body text := trim(coalesce(p_body, ''));
  v_id uuid;
begin
  if char_length(v_body) not between 1 and 2000 then raise exception 'invalid_note'; end if;
  if not exists (select 1 from public.crm_leads where id = p_lead and owner_id = uid) then raise exception 'not_found'; end if;
  if (select count(*) from public.crm_notes where lead_id = p_lead) >= 200 then raise exception 'limit_notes'; end if;
  insert into public.crm_notes (lead_id, owner_id, body) values (p_lead, uid, v_body) returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.crm_note_delete(p_note uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.crm_guard(true);
begin
  delete from public.crm_notes where id = p_note and owner_id = uid;
  if not found then raise exception 'not_found'; end if;
end;
$$;

-- ── Avanço automático ─────────────────────────────────────────────────────

-- Site novo → cartão novo em "Fazendo o site" (até 2.000 cartões por conta).
create or replace function public.crm_on_site_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if (select count(*) from public.crm_leads where owner_id = new.owner_id) < 2000 then
    insert into public.crm_leads (owner_id, name, niche, stage, origin, site_id)
    values (new.owner_id, left(new.name, 80), left(new.niche, 40), 'site', 'site', new.id)
    returning id into v_id;
    perform public.crm_event(v_id, 'created', jsonb_build_object('origin', 'site', 'stage', 'site'));
  end if;
  return new;
end;
$$;
drop trigger if exists crm_on_site_created on public.sites;
create trigger crm_on_site_created after insert on public.sites
  for each row execute function public.crm_on_site_created();

-- Site publicado (saiu do rascunho) → "Proposta enviada", se ainda estava antes disso.
create or replace function public.crm_on_site_published()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  l public.crm_leads;
begin
  if old.published_version_id is null and new.published_version_id is not null then
    select * into l from public.crm_leads where site_id = new.id for update;
    if l.id is not null then
      perform public.crm_event(l.id, 'site_published', jsonb_build_object('site', new.name, 'slug', new.slug));
      if l.stage in ('contato', 'site') then
        update public.crm_leads set stage = 'proposta', stage_changed_at = now(), updated_at = now() where id = l.id;
        perform public.crm_event(l.id, 'stage', jsonb_build_object('from', l.stage, 'to', 'proposta', 'auto', true));
      end if;
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists crm_on_site_published on public.sites;
create trigger crm_on_site_published after update of published_version_id on public.sites
  for each row execute function public.crm_on_site_published();

-- Cobrança de um site paga → soma no recebido e leva o cartão para "Fechado". Estorno desconta.
create or replace function public.crm_on_charge()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  paid_now boolean := new.status in ('RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH');
  paid_before boolean := tg_op = 'UPDATE' and old.status in ('RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH');
  l public.crm_leads;
begin
  if new.kind <> 'payment' or new.site_id is null or paid_now = paid_before then
    return new;
  end if;
  select * into l from public.crm_leads where site_id = new.site_id and owner_id = new.user_id for update;
  if l.id is null then
    return new;
  end if;
  if paid_now then
    update public.crm_leads
       set received_cents = least(received_cents + new.value_cents, 2000000000), updated_at = now(),
           stage = 'fechado', lost_reason = null,
           stage_changed_at = case when stage = 'fechado' then stage_changed_at else now() end
     where id = l.id;
    perform public.crm_event(l.id, 'charge_paid', jsonb_strip_nulls(jsonb_build_object('value_cents', new.value_cents, 'description', new.description)));
    if l.stage <> 'fechado' then
      perform public.crm_event(l.id, 'stage', jsonb_build_object('from', l.stage, 'to', 'fechado', 'auto', true));
    end if;
  else
    update public.crm_leads set received_cents = greatest(received_cents - new.value_cents, 0), updated_at = now() where id = l.id;
    perform public.crm_event(l.id, 'charge_refunded', jsonb_build_object('value_cents', new.value_cents, 'status', new.status));
  end if;
  return new;
end;
$$;
drop trigger if exists crm_on_charge on public.pay_charges;
create trigger crm_on_charge after insert or update of status on public.pay_charges
  for each row execute function public.crm_on_charge();

-- ── Permissões ────────────────────────────────────────────────────────────

revoke all on function public.crm_guard(boolean) from public, anon, authenticated;
revoke all on function public.crm_event(uuid, text, jsonb) from public, anon, authenticated;
revoke all on function public.crm_on_site_created() from public, anon, authenticated;
revoke all on function public.crm_on_site_published() from public, anon, authenticated;
revoke all on function public.crm_on_charge() from public, anon, authenticated;

do $$
declare
  fn text;
begin
  foreach fn in array array[
    'crm_board()', 'crm_lead(uuid)', 'crm_summary()', 'crm_lead_save(jsonb)', 'crm_lead_move(uuid, text, text)',
    'crm_lead_archive(uuid, boolean)', 'crm_lead_delete(uuid)', 'crm_import_sites()',
    'crm_task_add(uuid, text, date)', 'crm_task_done(uuid, boolean)', 'crm_task_delete(uuid)',
    'crm_note_add(uuid, text)', 'crm_note_delete(uuid)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', fn);
    execute format('grant execute on function public.%s to authenticated', fn);
  end loop;
end;
$$;
