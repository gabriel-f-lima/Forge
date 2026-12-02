// Funil de clientes: cartões, tarefas, notas, histórico e avanço automático (site criado, publicado, cobrança paga).
import { as, createDb } from "./harness.mjs";

let pass = 0, fail = 0;
const ok = (c, m) => {
  if (c) pass++;
  else fail++;
  console.log((c ? "PASS " : "FAIL ") + m);
};
const err = async (p) => { try { await p; return null; } catch (e) { return e.message; } };
const db = await createDb();
const A = { id: "aaaaaaaa-0000-4000-8000-000000000071", email: "ana@teste.com" }; // Builder
const B = { id: "bbbbbbbb-0000-4000-8000-000000000072", email: "bia@teste.com" }; // Forge
const C = { id: "cccccccc-0000-4000-8000-000000000073", email: "caio@teste.com" }; // sem plano
for (const u of [A, B, C]) await db.query("insert into auth.users (id, email) values ($1, $2)", [u.id, u.email]);
await db.query("insert into public.subscriptions (user_id, plan, status) values ($1, 'builder', 'active'), ($2, 'forge', 'active')", [A.id, B.id]);
const one = (u, sql, params) => as(db, u, sql, params).then((r) => r[0]?.r);
const board = (u) => one(u, "select public.crm_board() r");
const save = (u, p) => one(u, "select public.crm_lead_save($1) r", [JSON.stringify(p)]);
const lead = (u, id) => one(u, "select public.crm_lead($1) r", [id]);
const find = async (u, id) => (await board(u)).leads.find((l) => l.id === id);
const newSite = async (owner, name, niche = "barbearia") =>
  (await db.query("insert into public.sites (owner_id, name, niche, doc) values ($1, $2, $3, '{}') returning id", [owner, name, niche])).rows[0].id;

// ── acesso ──
ok(/plan_required/.test(await err(board(C))), "sem plano: não vê o funil");
ok(/permission denied|not_authenticated/.test(await err(board(null))), "sem login: não vê o funil");
ok(/permission denied/.test(await err(as(db, A, "select * from public.crm_leads"))), "tabelas fechadas: só pelas funções");
ok(/permission denied/.test(await err(as(db, A, "select public.crm_event($1, 'created', '{}')", ["00000000-0000-4000-8000-000000000000"]))), "não dá para escrever histórico na mão");
ok((await board(A)).leads.length === 0, "funil começa vazio");

// ── cartão digitado ──
ok(/invalid_name/.test(await err(save(A, { name: "  " }))), "nome do cliente é obrigatório");
ok(/invalid_phone/.test(await err(save(A, { name: "Pizzaria", phone: "123" }))), "telefone curto é recusado");
ok(/invalid_value/.test(await err(save(A, { name: "Pizzaria", expected_cents: "abc" }))), "valor que não é número é recusado");
ok(/invalid_stage/.test(await err(save(A, { name: "Pizzaria", stage: "fechado" }))), "cartão novo não nasce fechado");
const pizza = await save(A, { name: "Pizzaria do Zé", contact: "Zé", phone: "(11) 98888-7777", niche: "pizzaria", place: "Mooca, São Paulo", expected_cents: 120000, priority: true });
let p = await find(A, pizza);
ok(p.phone === "11988887777" && p.stage === "contato" && p.origin === "manual" && p.priority === true, "cartão digitado: telefone só com números, em Primeiro contato");
let h = (await lead(A, pizza)).events;
ok(h.length === 1 && h[0].kind === "created" && h[0].data.origin === "manual", "histórico começa com o fato real (criado)");
ok(/not_found/.test(await err(lead(B, pizza))), "outra pessoa não abre o cartão");
ok(/not_found/.test(await err(save(B, { id: pizza, name: "Roubado" }))), "outra pessoa não edita o cartão");
await save(A, { id: pizza, name: "Pizzaria do Zé", contact: "José", phone: "11988887777", expected_cents: 150000, priority: false });
p = await find(A, pizza);
ok(p.contact === "José" && p.expected_cents === 150000 && p.niche === null && p.priority === false, "editar troca os campos (vazio vira nulo)");

// ── etapas ──
await one(A, "select public.crm_lead_move($1, 'proposta') r", [pizza]);
await one(A, "select public.crm_lead_move($1, 'proposta') r", [pizza]);
h = (await lead(A, pizza)).events;
ok(h.filter((e) => e.kind === "stage").length === 1 && h[0].data.from === "contato" && h[0].data.to === "proposta", "mudar de etapa entra no histórico (uma vez)");
ok(/invalid_stage/.test(await err(one(A, "select public.crm_lead_move($1, 'ganho') r", [pizza]))), "etapa desconhecida é recusada");
ok(/not_found/.test(await err(one(B, "select public.crm_lead_move($1, 'perdido') r", [pizza]))), "outra pessoa não move o cartão");
await one(A, "select public.crm_lead_move($1, 'perdido', 'Achou caro') r", [pizza]);
p = await find(A, pizza);
ok(p.stage === "perdido" && p.lost_reason === "Achou caro", "perdido guarda o motivo");
await one(A, "select public.crm_lead_move($1, 'contato') r", [pizza]);
ok((await find(A, pizza)).lost_reason === null, "voltar de perdido limpa o motivo");

// ── tarefas e notas ──
const today = (await board(A)).today;
const yesterday = new Date(Date.parse(today + "T12:00:00Z") - 864e5).toISOString().slice(0, 10);
const t1 = await one(A, "select public.crm_task_add($1, 'Ligar para o Zé', $2::date) r", [pizza, yesterday]);
await one(A, "select public.crm_task_add($1, 'Mandar proposta', $2::date) r", [pizza, today]);
await one(A, "select public.crm_task_add($1, 'Sem data', null) r", [pizza]);
p = await find(A, pizza);
ok(p.open_tasks === 3 && p.late_tasks === 1 && p.next_due === yesterday, "tarefas: abertas, atrasadas e próxima data no cartão");
ok(/invalid_title/.test(await err(one(A, "select public.crm_task_add($1, '', null) r", [pizza]))), "tarefa sem título é recusada");
ok(/not_found/.test(await err(one(B, "select public.crm_task_add($1, 'x', null) r", [pizza]))), "não cria tarefa no cartão dos outros");
let sum = await one(A, "select public.crm_summary() r");
ok(sum.late === 1 && sum.tasks.length === 2 && sum.tasks[0].lead_name === "Pizzaria do Zé", "resumo do Painel: atrasadas e tarefas de hoje");
ok(/not_found/.test(await err(one(B, "select public.crm_task_done($1, true) r", [t1]))), "outra pessoa não conclui a tarefa");
await one(A, "select public.crm_task_done($1, true) r", [t1]);
await one(A, "select public.crm_task_done($1, true) r", [t1]);
h = (await lead(A, pizza)).events;
ok(h.filter((e) => e.kind === "task_done").length === 1 && h[0].data.title === "Ligar para o Zé", "tarefa concluída entra no histórico (uma vez)");
ok((await find(A, pizza)).late_tasks === 0, "concluída não conta como atrasada");
let detail = await lead(A, pizza);
ok(detail.tasks.length === 3 && detail.tasks[2].done === true, "concluídas vão para o fim da lista");
await one(A, "select public.crm_task_delete($1) r", [t1]);
ok((await lead(A, pizza)).tasks.length === 2, "apagar tarefa");
const n1 = await one(A, "select public.crm_note_add($1, 'Prefere falar depois das 18h') r", [pizza]);
ok((await lead(A, pizza)).notes[0].body === "Prefere falar depois das 18h" && (await find(A, pizza)).notes === 1, "nota salva e contada no cartão");
ok(/invalid_note/.test(await err(one(A, "select public.crm_note_add($1, $2) r", [pizza, "x".repeat(2001)]))), "nota longa demais é recusada");
ok(/not_found/.test(await err(one(B, "select public.crm_note_delete($1) r", [n1]))), "outra pessoa não apaga a nota");
await one(A, "select public.crm_note_delete($1) r", [n1]);
ok((await lead(A, pizza)).notes.length === 0, "apagar nota");

// ── site criado → cartão; publicado → proposta; cobrança paga → fechado ──
const siteA = await newSite(A.id, "Barbearia Navalha");
let b = await board(A);
const barb = b.leads.find((l) => l.site_id === siteA);
ok(barb && barb.stage === "site" && barb.origin === "site" && barb.name === "Barbearia Navalha" && barb.niche === "barbearia", "criar um site cria o cartão em Fazendo o site");
ok(b.sites.find((s) => s.id === siteA).lead_id === barb.id, "lista de sites sabe qual já tem cartão");
await db.query("insert into public.site_versions (id, site_id, number, kind, doc) values ('99999999-0000-4000-8000-000000000071', $1, 1, 'published', '{}')", [siteA]);
await db.query("update public.sites set published_version_id = '99999999-0000-4000-8000-000000000071', slug = 'navalha', published_at = now() where id = $1", [siteA]);
let bb = await find(A, barb.id);
ok(bb.stage === "proposta" && bb.site_published === true && bb.site_slug === "navalha", "publicar o site leva para Proposta enviada");
h = (await lead(A, barb.id)).events;
ok(h.some((e) => e.kind === "site_published") && h[0].kind === "stage" && h[0].data.auto === true, "histórico: site publicado e mudança automática");
await db.query("update public.sites set published_version_id = '99999999-0000-4000-8000-000000000071' where id = $1", [siteA]);
ok((await lead(A, barb.id)).events.filter((e) => e.kind === "site_published").length === 1, "republicar não repete o fato");

const charge = async (status, value = 90000) =>
  (await db.query(
    "insert into public.pay_charges (user_id, kind, origin, asaas_id, billing_type, value_cents, status, site_id, description) values ($1, 'payment', 'forge', $2, 'PIX', $3, $4, $5, 'Site da barbearia') returning id",
    [A.id, "pay_" + Math.random().toString(36).slice(2, 10), value, status, siteA],
  )).rows[0].id;
const c1 = await charge("PENDING");
ok((await find(A, barb.id)).stage === "proposta", "cobrança pendente não fecha");
await db.query("update public.pay_charges set status = 'RECEIVED' where id = $1", [c1]);
bb = await find(A, barb.id);
ok(bb.stage === "fechado" && bb.received_cents === 90000, "cobrança paga fecha o cartão e soma o recebido");
await db.query("update public.pay_charges set status = 'CONFIRMED' where id = $1", [c1]);
ok((await find(A, barb.id)).received_cents === 90000, "paga → confirmada não soma de novo");
await charge("RECEIVED", 5000);
bb = await find(A, barb.id);
ok(bb.received_cents === 95000 && (await lead(A, barb.id)).events.filter((e) => e.kind === "stage" && e.data.to === "fechado").length === 1, "segunda venda soma sem repetir a etapa");
await db.query("update public.pay_charges set status = 'REFUNDED' where id = $1", [c1]);
bb = await find(A, barb.id);
ok(bb.received_cents === 5000 && (await lead(A, barb.id)).events[0].kind === "charge_refunded", "estorno desconta e entra no histórico");
await db.query(
  "insert into public.pay_charges (user_id, kind, origin, asaas_id, billing_type, value_cents, status, site_id) values ($1, 'payment', 'forge', 'pay_semsite', 'PIX', 7000, 'RECEIVED', null)",
  [A.id],
);
ok((await find(A, barb.id)).received_cents === 5000, "cobrança sem site não mexe no funil");

// ── ligar site, site de outra pessoa, único por site ──
const siteB = await newSite(B.id, "Clínica da Bia", "clinica");
ok(/site_not_found/.test(await err(save(A, { id: pizza, name: "Pizzaria do Zé", site_id: siteB }))), "não liga site de outra pessoa");
ok(/site_taken/.test(await err(save(A, { id: pizza, name: "Pizzaria do Zé", site_id: siteA }))), "um site só tem um cartão");
const siteA2 = await newSite(A.id, "Pizzaria site");
const auto2 = (await board(A)).leads.find((l) => l.site_id === siteA2);
await one(A, "select public.crm_lead_delete($1) r", [auto2.id]);
await save(A, { id: pizza, name: "Pizzaria do Zé", contact: "José", phone: "11988887777", expected_cents: 150000, site_id: siteA2 });
ok((await lead(A, pizza)).events[0].kind === "site_linked" && (await find(A, pizza)).site_name === "Pizzaria site", "ligar site ao cartão entra no histórico");

// ── arquivar, apagar, trazer sites antigos ──
await one(A, "select public.crm_lead_archive($1, true) r", [pizza]);
ok((await find(A, pizza)).archived === true && (await lead(A, pizza)).events[0].kind === "archived", "arquivar");
sum = await one(A, "select public.crm_summary() r");
ok(sum.late === 0 && sum.tasks.length === 0, "arquivado sai do resumo do Painel");
await one(A, "select public.crm_lead_archive($1, false) r", [pizza]);
ok((await lead(A, pizza)).events[0].kind === "restored", "desarquivar");
const siteOld = await newSite(A.id, "Site antigo", "academia");
const autoOld = (await board(A)).leads.find((l) => l.site_id === siteOld);
await one(A, "select public.crm_lead_delete($1) r", [autoOld.id]);
ok(!(await find(A, autoOld.id)), "apagar cartão");
ok(/not_found/.test(await err(one(B, "select public.crm_lead_delete($1) r", [pizza]))), "outra pessoa não apaga o cartão");
ok((await one(A, "select public.crm_import_sites() r")) === 1, "trazer para o funil os sites sem cartão");
ok((await one(A, "select public.crm_import_sites() r")) === 0, "trazer de novo não duplica");
ok((await board(B)).leads.length === 1 && (await board(B)).leads[0].name === "Clínica da Bia", "cada pessoa só vê os próprios cartões");
sum = await one(A, "select public.crm_summary() r");
ok(sum.open_count === 2 && sum.open_cents === 150000 && sum.closed_month === 1, "resumo: em aberto (previsto) e fechados no mês");

// ── limite de escritas ──
await db.query("insert into public.rate_limits (user_id, bucket, hits, window_start) values ($1, 'crm:write', 600, now())", [B.id]);
ok(/rate_limited/.test(await err(save(B, { name: "Mais um" }))), "limite de 600 escritas por hora");
ok((await board(B)).leads.length === 1, "ler continua liberado depois do limite");

console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
