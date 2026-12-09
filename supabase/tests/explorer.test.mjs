// Plano Explorer (R$ 89): limites menores que o Builder, checkout, comissão e custos no admin.
import { as, asService, createDb } from "./harness.mjs";

let pass = 0, fail = 0;
const ok = (c, m) => {
  if (c) pass++;
  else fail++;
  console.log((c ? "PASS " : "FAIL ") + m);
};
const err = async (p) => { try { await p; return null; } catch (e) { return e.message; } };

const db = await createDb();
const E = { id: "eeeeeeee-0000-4000-8000-000000000091", email: "eva@teste.com" }; // Explorer
const A = { id: "aaaaaaaa-0000-4000-8000-000000000092", email: "ana@teste.com" }; // Builder
const C = { id: "cccccccc-0000-4000-8000-000000000093", email: "caio@teste.com" }; // sem plano
const N = { id: "dddddddd-0000-4000-8000-000000000094", email: "nina@teste.com" }; // compra o Explorer
const J = { id: "ffffffff-0000-4000-8000-000000000095", email: "joao@teste.com" }; // afiliado
const D = { id: "abababab-0000-4000-8000-000000000096", email: "dani@teste.com", aal: "aal2", amr: [{ method: "totp", timestamp: Math.floor(Date.now() / 1000) }] }; // admin
for (const u of [E, A, C, N, J, D]) await db.query("insert into auth.users (id, email) values ($1, $2)", [u.id, u.email]);
await db.query("insert into public.subscriptions (user_id, plan, status) values ($1, 'explorer', 'active'), ($2, 'builder', 'active')", [E.id, A.id]);
await db.query("insert into public.admins (user_id) values ($1)", [D.id]);

const one = (u, sql, params) => as(db, u, sql, params).then((r) => Object.values(r[0])[0]);
const svc = async (sql, params) => Object.values((await asService(db, sql, params))[0])[0];
const doc = (name) => JSON.stringify({ v: 1, theme: { colors: {} }, business: { name, confirmed: false }, sections: [] });
const create = (u, name) => one(u, "select public.create_site($1, 'confeitarias', $2::jsonb) id", [name, doc(name)]);

// ── limites dos sites ──
const lim = await one(E, "select public.site_limits() l");
ok(lim.plan === "explorer" && lim.sites_per_day === 1 && lim.ai_images_per_day === 3 && lim.ai_text_per_site === 1,
  "Explorer: 1 site por dia, 3 fotos com IA por dia e 1 geração de texto por site");
ok(lim.max_sites === 15 && lim.max_members === 1 && lim.max_published === 0, "Explorer: até 15 sites, 1 convidado, nenhum site no ar incluído");
ok((await one(A, "select public.site_limits() l")).sites_per_day === 2, "Builder continua com 2 sites por dia");
await create(E, "Doceria 1");
ok(/limit_sites_per_day/.test(await err(create(E, "Doceria 2"))), "Explorer: o 2º site do dia é recusado");

// ── cotas ──
ok((await one(E, "select public.prospect_quota() q")) === 30, "Prospecção: 30 buscas por mês");
ok((await one(E, "select public.agent_usage() r")).limit === 50, "Agente: 50 mensagens médias por mês");
ok((await one(E, "select public.lab_usage() r")).limit === 45, "Laboratórios: 45 chamadas por mês");
ok((await one(A, "select public.prospect_quota() q")) === 100 && (await one(A, "select public.agent_usage() r")).limit === 120,
  "Builder: 100 buscas e 120 mensagens médias por mês");
ok((await one(C, "select public.prospect_quota() q")) === 0 && (await one(C, "select public.lab_usage() r")).limit === 0, "sem plano continua sem cota");

// ── Funil e Cobranças incluídos ──
ok((await one(E, "select public.crm_board() r")) !== null, "Explorer abre o Funil");
ok((await one(E, "select public.pay_summary() r")) !== null, "Explorer abre as Cobranças");
ok(/plan_required/.test(await err(one(C, "select public.crm_board() r"))), "sem plano não abre o Funil");

// ── checkout e comissão ──
const TERMS = (await db.query("select public.affiliate_terms_version() v")).rows[0].v;
await as(db, J, "select public.affiliate_register($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)", [
  "joao", "João da Silva", "5519999990000", "joao@teste.com", "cpf", "52998224725", "instagram", "https://instagram.com/joao", TERMS,
  ["nome_titular", "pix_correto", "rede_social", "regras"],
]);
await db.query("update public.account_origins set affiliate_id = $1, topic = 'joao' where user_id = $2", [J.id, N.id]);
await svc("select public.billing_set_customer($1, 'cus_nina')", [N.id]);
const o = await svc("select public.billing_order_create($1, 'explorer', 'pix', 8900, 8900)", [N.id]);
ok(typeof o === "string", "pedido do Explorer é aceito");
await svc("select public.billing_order_link($1, null, 'sub_nina')", [o]);
const r = await svc("select public.billing_apply_payment($1, 'pay_exp_1', 8900, 8800, now())", [o]);
const sub = (await db.query("select plan, status from public.subscriptions where user_id = $1", [N.id])).rows[0];
ok(r.applied && sub.plan === "explorer" && sub.status === "active", "pagamento confirmado libera o Explorer");
ok((await one(N, "select public.account_context() c")).plan === "explorer", "plano vale na hora");
const pay = (await db.query("select plan, net_cents from public.payments where id = 'pay_exp_1'")).rows[0];
ok(pay?.plan === "explorer" && pay.net_cents === 8800, "pagamento do Explorer registrado");
const comm = (await db.query("select plan_cost_cents from public.affiliate_commissions where payment_id = 'pay_exp_1' and kind = 'commission'")).rows[0];
ok(comm && comm.plan_cost_cents === 1500, "comissão do afiliado usa o custo do Explorer (R$ 15)");
const summary = (await one(J, "select public.affiliate_dashboard() d")).summary;
ok(summary.subscriptions.explorer.active === 1 && summary.subscriptions.builder.active === 0, "painel do afiliado conta os assinantes Explorer");

// troca para o Builder cancela o pedido do Explorer
const o2 = await svc("select public.billing_order_create($1, 'builder', 'pix', 24990, 24990)", [N.id]);
await svc("select public.billing_order_link($1, null, 'sub_nina_b')", [o2]);
await svc("select public.billing_apply_payment($1, 'pay_exp_2', 24990, 24000, now())", [o2]);
ok((await db.query("select plan from public.subscriptions where user_id = $1", [N.id])).rows[0].plan === "builder", "subir para o Builder troca o plano");
ok((await db.query("select status from public.billing_orders where id = $1", [o])).rows[0].status === "canceled", "pedido antigo do Explorer é cancelado");

// ── custos no admin ──
let costs = await one(D, "select public.admin_affiliate_costs() c");
ok(costs.plan_costs.explorer === 1500, "custo do Explorer começa em R$ 15");
costs = await one(D, "select public.admin_set_affiliate_costs($1, $2) c", [{ explorer: 1200, builder: 3400, forge: 11200 }, []]);
ok(costs.plan_costs.explorer === 1200 && costs.plan_costs.builder === 3400 && costs.plan_costs.forge === 11200, "admin grava o custo dos três planos");
costs = await one(D, "select public.admin_set_affiliate_costs($1, $2) c", [{ builder: 3000, forge: 8000 }, []]);
ok(costs.plan_costs.explorer === 1200, "tela antiga sem o Explorer mantém o custo guardado");
ok(/invalid_costs/.test(await err(one(D, "select public.admin_set_affiliate_costs($1, $2) c", [{ explorer: -5, builder: 0, forge: 0 }, []]))), "custo negativo do Explorer é recusado");

// ── banco recusa planos desconhecidos ──
ok(/check/.test(await err(svc("select public.billing_order_create($1, 'turbo', 'pix', 100, 100)", [N.id]))), "produto desconhecido é recusado");

console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
