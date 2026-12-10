// Planos só de prospecção (Básico R$ 39,90 e Avançado R$ 69,90): só a prospecção, nenhuma IA,
// sem Funil e sem Cobranças. Checkout, comissão e custos no admin como os outros planos.
import { as, asService, createDb } from "./harness.mjs";

let pass = 0, fail = 0;
const ok = (c, m) => {
  if (c) pass++;
  else fail++;
  console.log((c ? "PASS " : "FAIL ") + m);
};
const err = async (p) => { try { await p; return null; } catch (e) { return e.message; } };

const db = await createDb();
const P = { id: "a1a1a1a1-0000-4000-8000-000000000101", email: "paula@teste.com" }; // Prospecção Básico
const V = { id: "a2a2a2a2-0000-4000-8000-000000000102", email: "vitor@teste.com" }; // Prospecção Avançado
const X = { id: "a3a3a3a3-0000-4000-8000-000000000103", email: "xavier@teste.com" }; // era Builder, desceu para Básico
const N = { id: "a4a4a4a4-0000-4000-8000-000000000104", email: "nina@teste.com" }; // compra o Básico e depois sobe
const J = { id: "a5a5a5a5-0000-4000-8000-000000000105", email: "joao@teste.com" }; // afiliado
const D = { id: "a6a6a6a6-0000-4000-8000-000000000106", email: "dani@teste.com", aal: "aal2", amr: [{ method: "totp", timestamp: Math.floor(Date.now() / 1000) }] }; // admin
for (const u of [P, V, X, N, J, D]) await db.query("insert into auth.users (id, email) values ($1, $2)", [u.id, u.email]);
await db.query("insert into public.subscriptions (user_id, plan, status) values ($1, 'prospect_basic', 'active'), ($2, 'prospect_pro', 'active'), ($3, 'builder', 'active')", [P.id, V.id, X.id]);
await db.query("insert into public.admins (user_id) values ($1)", [D.id]);

const one = (u, sql, params) => as(db, u, sql, params).then((r) => Object.values(r[0])[0]);
const svc = async (sql, params) => Object.values((await asService(db, sql, params))[0])[0];
const doc = (name) => JSON.stringify({ v: 1, theme: { colors: {} }, business: { name, confirmed: false }, sections: [] });
const create = (u, name) => one(u, "select public.create_site($1, 'confeitarias', $2::jsonb) id", [name, doc(name)]);

// ── prospecção liberada ──
ok((await one(P, "select public.prospect_quota() q")) === 50, "Básico: 50 requisições de prospecção por mês");
ok((await one(V, "select public.prospect_quota() q")) === 100, "Avançado: 100 requisições de prospecção por mês");
const used = await one(P, "select public.consume_prospect_requests(1) r");
ok(used && used.ok === true && used.used === 1, "Básico: a busca gasta da cota do mês");
ok((await one(P, "select public.consume_prospect_geocode() g")) === true, "Básico: busca de endereço liberada");
ok(typeof (await one(P, "select public.prospect_saved_add('Doces', 'confeitarias', null, 'Piracicaba, SP', null) id")) === "string", "Básico: salva a busca");
ok((await one(P, "select public.account_context() c")).plan === "prospect_basic", "o plano aparece na conta");

// ── nada de IA nem de site ──
for (const [u, nome] of [[P, "Básico"], [V, "Avançado"]]) {
  const lim = await one(u, "select public.site_limits() l");
  ok(lim.plan === null && lim.sites_per_day === 0 && lim.ai_images_per_day === 0 && lim.ai_text_per_site === 0 && lim.max_published === 0,
    `${nome}: nenhum site, foto ou texto com IA`);
  ok(/limit_|plan/.test(await err(create(u, "Doceria"))), `${nome}: não cria site`);
  ok(/plan_required/.test(await err(one(u, "select public.agent_send_start(null, 'Faz um site para a Doceria Mel') r"))), `${nome}: o Agente recusa (não gera site pelo Agente)`);
  ok((await one(u, "select public.agent_usage() r")).limit === 0, `${nome}: Agente sem cota`);
  ok(/plan_required/.test(await err(one(u, "select public.lab_start('playground', 1, 'a', 'b') r"))), `${nome}: Laboratórios recusam`);
  ok(/plan_required/.test(await err(one(u, "select public.crm_board() r"))), `${nome}: sem Funil`);
  ok((await one(u, "select public.pay_summary() r")) === null && (await one(u, "select public.pay_overview() r")) === null, `${nome}: sem Cobranças`);
  ok(/plan_required/.test(await err(one(u, "select public.pay_watch_connect('x', 'y') r"))), `${nome}: não liga o Asaas das Cobranças`);
}

// quem já tinha site (era Builder) e desceu para um plano de prospecção não usa mais a IA nele
const sid = await create(X, "Doceria do Xavier");
await db.query("update public.subscriptions set plan = 'prospect_basic' where user_id = $1", [X.id]);
ok(/limit_ai_text|plan/.test(await err(one(X, "select public.consume_site_ai_text($1) r", [sid]))), "desceu de plano: não gera o texto do site com IA");
ok(/limit_|plan/.test(await err(one(X, "select public.reserve_site_image($1, 'ai', 'webp') r", [sid]))), "desceu de plano: não gera foto com IA");
ok(/limit_|plan/.test(await err(create(X, "Outra doceria"))), "desceu de plano: não cria site novo");

// ── checkout e comissão ──
const TERMS = (await db.query("select public.affiliate_terms_version() v")).rows[0].v;
await as(db, J, "select public.affiliate_register($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)", [
  "joao", "João da Silva", "5519999990000", "joao@teste.com", "cpf", "52998224725", "instagram", "https://instagram.com/joao", TERMS,
  ["nome_titular", "pix_correto", "rede_social", "regras"],
]);
await db.query("update public.account_origins set affiliate_id = $1, topic = 'joao' where user_id = $2", [J.id, N.id]);
await svc("select public.billing_set_customer($1, 'cus_nina')", [N.id]);
const o = await svc("select public.billing_order_create($1, 'prospect_basic', 'pix', 3990, 3990)", [N.id]);
ok(typeof o === "string", "pedido do Prospecção Básico é aceito");
await svc("select public.billing_order_link($1, null, 'sub_nina')", [o]);
const r = await svc("select public.billing_apply_payment($1, 'pay_pb_1', 3990, 3900, now())", [o]);
const sub = (await db.query("select plan, status from public.subscriptions where user_id = $1", [N.id])).rows[0];
ok(r.applied && sub.plan === "prospect_basic" && sub.status === "active", "pagamento confirmado libera o Prospecção Básico");
const pay = (await db.query("select plan, net_cents from public.payments where id = 'pay_pb_1'")).rows[0];
ok(pay?.plan === "prospect_basic" && pay.net_cents === 3900, "pagamento registrado");
const comm = (await db.query("select plan_cost_cents from public.affiliate_commissions where payment_id = 'pay_pb_1' and kind = 'commission'")).rows[0];
ok(comm && comm.plan_cost_cents === 1500, "comissão usa o custo do Prospecção Básico (R$ 15)");
const summary = (await one(J, "select public.affiliate_dashboard() d")).summary;
ok(summary.subscriptions.prospect_basic.active === 1 && summary.subscriptions.explorer.active === 0, "painel do afiliado conta o assinante do Básico");

const o2 = await svc("select public.billing_order_create($1, 'prospect_pro', 'pix', 6990, 6990)", [N.id]);
ok(typeof o2 === "string", "pedido do Prospecção Avançado é aceito");

// subir para o Explorer libera os sites e a IA
const o3 = await svc("select public.billing_order_create($1, 'explorer', 'pix', 8900, 8900)", [N.id]);
await svc("select public.billing_order_link($1, null, 'sub_nina_e')", [o3]);
await svc("select public.billing_apply_payment($1, 'pay_pb_2', 8900, 8800, now())", [o3]);
ok((await db.query("select plan from public.subscriptions where user_id = $1", [N.id])).rows[0].plan === "explorer", "subir para o Explorer troca o plano");
ok((await one(N, "select public.site_limits() l")).sites_per_day === 1 && (await one(N, "select public.agent_usage() r")).limit === 50, "no Explorer, sites e Agente liberados");

// ── custos no admin ──
let costs = await one(D, "select public.admin_affiliate_costs() c");
ok(costs.plan_costs.prospect_basic === 1500 && costs.plan_costs.prospect_pro === 2800, "custos começam em R$ 15 (Básico) e R$ 28 (Avançado)");
costs = await one(D, "select public.admin_set_affiliate_costs($1, $2) c", [{ explorer: 1200, builder: 3400, forge: 11200, prospect_basic: 1300, prospect_pro: 2500 }, []]);
ok(costs.plan_costs.prospect_basic === 1300 && costs.plan_costs.prospect_pro === 2500 && costs.plan_costs.forge === 11200, "admin grava o custo dos cinco planos");
costs = await one(D, "select public.admin_set_affiliate_costs($1, $2) c", [{ explorer: 1200, builder: 3000, forge: 8000 }, []]);
ok(costs.plan_costs.prospect_basic === 1300 && costs.plan_costs.prospect_pro === 2500, "sem os planos de prospecção no pedido, mantém o custo guardado");
ok(/invalid_costs/.test(await err(one(D, "select public.admin_set_affiliate_costs($1, $2) c", [{ explorer: 0, builder: 0, forge: 0, prospect_pro: -1 }, []]))), "custo negativo é recusado");

// ── banco recusa planos desconhecidos ──
ok(/check/.test(await err(db.query("insert into public.subscriptions (user_id, plan, status) values ($1, 'prospect_max', 'active')", [J.id]))), "plano desconhecido é recusado");

console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
