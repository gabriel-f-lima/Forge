// Funil: site novo ligado a um cartão que já existe (sem cartão duplicado).
import { as, createDb } from "./harness.mjs";

let pass = 0, fail = 0;
const ok = (c, m) => {
  if (c) pass++;
  else fail++;
  console.log((c ? "PASS " : "FAIL ") + m);
};
const err = async (p) => { try { await p; return null; } catch (e) { return e.message; } };
const db = await createDb();
const A = { id: "aaaaaaaa-0000-4000-8000-000000000081", email: "ana@teste.com" }; // Builder
const B = { id: "bbbbbbbb-0000-4000-8000-000000000082", email: "bia@teste.com" }; // Forge
const C = { id: "cccccccc-0000-4000-8000-000000000083", email: "caio@teste.com" }; // sem plano
for (const u of [A, B, C]) await db.query("insert into auth.users (id, email) values ($1, $2)", [u.id, u.email]);
await db.query("insert into public.subscriptions (user_id, plan, status) values ($1, 'builder', 'active'), ($2, 'forge', 'active')", [A.id, B.id]);
const one = (u, sql, params) => as(db, u, sql, params).then((r) => r[0]?.r);
const board = (u) => one(u, "select public.crm_board() r");
const save = (u, p) => one(u, "select public.crm_lead_save($1) r", [JSON.stringify(p)]);
const take = (u, lead, site) => one(u, "select public.crm_lead_take_site($1, $2) r", [lead, site]);
const events = async (u, id) => (await one(u, "select public.crm_lead($1) r", [id])).events.map((e) => e.kind);
const newSite = async (owner, name) => (await db.query("insert into public.sites (owner_id, name, niche, doc) values ($1, $2, 'barbearias', '{}') returning id", [owner.id, name])).rows[0].id;

const navalha = await save(A, { name: "Barbearia Navalha", contact: "Carlos", phone: "11988887777", niche: "barbearias" });
const site = await newSite(A, "Barbearia Navalha");
let b = await board(A);
ok(b.leads.length === 2, "criar o site cria o cartão automático (antes de ligar)");

ok(/permission denied|not_authenticated/.test(await err(take(null, navalha, site))), "sem login: não liga");
ok(/plan_required/.test(await err(take(C, navalha, site))), "sem plano: não liga");
ok(/not_found/.test(await err(take(B, navalha, site))), "cartão de outra pessoa: não encontrado");
const siteB = await newSite(B, "Site da Bia");
ok(/site_not_found/.test(await err(take(A, navalha, siteB))), "site de outra pessoa: não encontrado");

await take(A, navalha, site);
b = await board(A);
const n = b.leads.find((l) => l.id === navalha);
ok(b.leads.length === 1 && n.site_id === site && n.stage === "site" && n.contact === "Carlos", "liga o site ao cartão, apaga o automático e vai para Fazendo o site");
ok(b.sites.find((s) => s.id === site).lead_id === navalha, "o site aparece ligado ao cartão certo");
const ev = await events(A, navalha);
ok(ev.includes("site_linked") && ev.includes("stage"), "histórico: site ligado e avanço sozinho");
await take(A, navalha, site);
ok((await board(A)).leads.length === 1, "repetir é seguro");

// cartão já com outro site
const site2 = await newSite(A, "Outro site");
ok(/lead_has_site/.test(await err(take(A, navalha, site2))), "cartão que já tem site: recusa trocar");

// cartão automático já mexido (com tarefa): não apaga trabalho de ninguém
const doce = await save(A, { name: "Doceria da Lu" });
const site3 = await newSite(A, "Doceria da Lu");
const auto3 = (await board(A)).leads.find((l) => l.site_id === site3).id;
await one(A, "select public.crm_task_add($1, 'Ligar', null) r", [auto3]);
ok(/site_taken/.test(await err(take(A, doce, site3))), "cartão automático com tarefa: não apaga (site_taken)");

// publicar depois de ligar leva o cartão para Proposta enviada
await db.query("insert into public.site_versions (id, site_id, number, kind, doc) values ('99999999-0000-4000-8000-000000000881', $1, 1, 'published', '{}')", [site]);
await db.query("update public.sites set published_version_id = '99999999-0000-4000-8000-000000000881', slug = 'navalha-x' where id = $1", [site]);
ok((await board(A)).leads.find((l) => l.id === navalha).stage === "proposta", "depois de ligado, publicar avança o cartão certo");

console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
