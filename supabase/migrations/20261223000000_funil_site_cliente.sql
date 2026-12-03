-- FORGE · Funil: site novo nasce ligado ao cartão do cliente
-- Rode depois de 20261222000000_vitrine.sql (precisa do Funil, 20261220000000_funil.sql). Pode rodar de novo.
--
-- Criar um site sempre cria um cartão em "Fazendo o site" (gatilho crm_on_site_created). Quando a
-- pessoa cria o site a partir de um cartão que já existe (dica "Chegue com o site pronto"), esta
-- função liga o site a esse cartão e apaga o cartão automático, que acabou de nascer e ainda está
-- intocado. Assim o funil não fica com o mesmo cliente duas vezes.

do $$
begin
  if to_regclass('public.crm_leads') is null then
    raise exception 'Rode antes a migração 20261220000000_funil.sql e depois esta de novo.';
  end if;
end;
$$;

create or replace function public.crm_lead_take_site(p_lead uuid, p_site uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.crm_guard(true);
  l public.crm_leads;
  auto public.crm_leads;
  v_site_name text;
begin
  select * into l from public.crm_leads where id = p_lead and owner_id = uid for update;
  if l.id is null then
    raise exception 'not_found';
  end if;
  select name into v_site_name from public.sites where id = p_site and owner_id = uid;
  if v_site_name is null then
    raise exception 'site_not_found';
  end if;
  if l.site_id = p_site then
    return;
  end if;
  if l.site_id is not null then
    raise exception 'lead_has_site';
  end if;

  -- o cartão automático do site só sai se ainda estiver como nasceu (sem tarefa, nota, valor ou mudança)
  select * into auto from public.crm_leads where site_id = p_site and owner_id = uid for update;
  if auto.id is not null then
    if auto.origin <> 'site' or auto.stage <> 'site' or auto.archived_at is not null or auto.expected_cents is not null
       or auto.contact is not null or auto.phone is not null or auto.received_cents <> 0
       or exists (select 1 from public.crm_tasks t where t.lead_id = auto.id)
       or exists (select 1 from public.crm_notes n where n.lead_id = auto.id) then
      raise exception 'site_taken';
    end if;
    delete from public.crm_leads where id = auto.id;
  end if;

  update public.crm_leads
     set site_id = p_site,
         stage = case when stage = 'contato' then 'site' else stage end,
         stage_changed_at = case when stage = 'contato' then now() else stage_changed_at end,
         updated_at = now()
   where id = l.id;
  perform public.crm_event(l.id, 'site_linked', jsonb_build_object('site', v_site_name));
  if l.stage = 'contato' then
    perform public.crm_event(l.id, 'stage', jsonb_build_object('from', 'contato', 'to', 'site', 'auto', true));
  end if;
end;
$$;

revoke all on function public.crm_lead_take_site(uuid, uuid) from public, anon;
grant execute on function public.crm_lead_take_site(uuid, uuid) to authenticated;
