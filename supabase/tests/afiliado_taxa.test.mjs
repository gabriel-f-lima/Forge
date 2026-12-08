// Porcentagem combinada com o afiliado (ex.: começar direto com 50%): só o admin com 2 fatores
// define, fica no histórico, vale nos próximos pagamentos e nunca baixa a escada.
import { as, asService, createDb } from "./harness.mjs";

let pass = 0, fail = 0;
const ok = (c, m) => {
  if (c) pass++;
  else fail++;
  console.log((c ? "PASS " : "FAIL ") + m);
};
const err = async (p) => { try { await p; return null; } catch (e) { return e.message; } };

const db = await createDb();
const J = { id: "ffffffff-0000-4000-8000-000000000201", email: "joao@teste.com" }; // afiliado
const N = { id: "dddddddd-0000-4000-8000-000000000202", email: "nina@teste.com" }; // indicada
const D = { id: "abababab-0000-4000-8000-000000000203", email: "dani@teste.com", aal: "aal2", amr: [{ method: "totp", timestamp: Math.floor(Date.now() / 1000) }] }; // admin
const X = { id: "abababab-0000-4000-8000-000000000204", email: "xavi@teste.com", aal: "aal1", amr: [{ method: "otp", timestamp: Math.floor(Date.now() / 1000) }] }; // admin sem 2FA
for (const u of [J, N, D, X]) await db.query("insert into auth.users (id, email) values ($1, $2)", [u.id, u.email]);
await db.query("insert into public.admins (user_id) values ($1), ($2)", [D.id, X.id]);

const one = (u, sql, params) => as(db, u, sql, params).then((r) => Object.values(r[0])[0]);
const svc = async (sql, params) => Object.values((await asService(db, sql, params))[0])[0];

const TERMS = (await db.query("select public.affiliate_terms_version() v")).rows[0].v;
await as(db, J, "select public.affiliate_register($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)", [
  "joao", "João da Silva", "5519999990000", "joao@teste.com", "cpf", "52998224725", "instagram", "https://instagram.com/joao", TERMS,
  ["nome_titular", "pix_correto", "rede_social", "regras"],
]);
await db.query("update public.account_origins set affiliate_id = $1, topic = 'joao' where user_id = $2", [J.id, N.id]);

const summary = async () => (await one(J, "select public.affiliate_dashboard() d")).summary;
let s = await summary();
ok(s.rate === 30 && s.min_rate === null, "sem combinado: começa com 30% (escada normal)");

// ── só o admin com 2 fatores ──
ok(/./.test(await err(one(J, "select public.admin_set_affiliate_min_rate($1, 50) r", [J.id]))), "afiliado não muda a própria porcentagem");
ok(/./.test(await err(one(X, "select public.admin_set_affiliate_min_rate($1, 50) r", [J.id]))), "admin sem 2 fatores não muda");
ok(/invalid_rate/.test(await err(one(D, "select public.admin_set_affiliate_min_rate($1, 60) r", [J.id]))), "60% é recusado (só 40 ou 50)");
ok(/invalid_rate/.test(await err(one(D, "select public.admin_set_affiliate_min_rate($1, 30) r", [J.id]))), "30% é recusado (já é o padrão)");
ok(/not_found/.test(await err(one(D, "select public.admin_set_affiliate_min_rate($1, 50) r", [N.id]))), "quem não é afiliado: não encontrado");
ok(/./.test(await err(db.query("update public.affiliates set min_rate = 45 where user_id = $1", [J.id]))), "banco recusa 45%");

const r = await one(D, "select public.admin_set_affiliate_min_rate($1, 50) r", [J.id]);
ok(r.min_rate === 50 && r.rate === 50, "admin combina 50%: vale na hora");
s = await summary();
ok(s.rate === 50 && s.min_rate === 50, "painel do afiliado mostra 50% (combinado)");
const ev = (await db.query("select actor, action, detail from public.affiliate_events where affiliate_id = $1 and action = 'min_rate_updated'", [J.id])).rows;
ok(ev.length === 1 && ev[0].actor === D.id && ev[0].detail.before === null && ev[0].detail.after === 50, "fica no histórico: quem mudou, de quanto para quanto");
await one(D, "select public.admin_set_affiliate_min_rate($1, 50) r", [J.id]);
ok((await db.query("select count(*)::int n from public.affiliate_events where action = 'min_rate_updated'")).rows[0].n === 1, "repetir o mesmo valor não duplica o histórico");

// ── comissão do próximo pagamento usa 50% ──
await svc("select public.billing_set_customer($1, 'cus_nina')", [N.id]);
const o = await svc("select public.billing_order_create($1, 'builder', 'pix', 24990, 24990)", [N.id]);
await svc("select public.billing_order_link($1, null, 'sub_nina')", [o]);
await svc("select public.billing_apply_payment($1, 'pay_taxa_1', 24990, 24000, now())", [o]);
const c1 = (await db.query("select rate, base_cents, amount_cents from public.affiliate_commissions where payment_id = 'pay_taxa_1' and kind = 'commission'")).rows[0];
ok(c1 && c1.rate === 50 && c1.amount_cents === Math.floor(c1.base_cents * 0.5), "comissão calculada com 50% sobre o lucro");

// ── tirar o combinado volta para a escada; comissões já feitas não mudam ──
await one(D, "select public.admin_set_affiliate_min_rate($1, null) r", [J.id]);
s = await summary();
ok(s.rate === 30 && s.min_rate === null, "tirar o combinado volta para a escada (1 ativa = 30%)");
ok((await db.query("select rate from public.affiliate_commissions where payment_id = 'pay_taxa_1'")).rows[0].rate === 50, "comissão já calculada continua com 50%");

// ── 40% garantido não trava quem já passou da escada ──
await one(D, "select public.admin_set_affiliate_min_rate($1, 40) r", [J.id]);
ok((await summary()).rate === 40, "40% combinado: 40% mesmo com 1 assinatura ativa");
ok((await one(D, "select public.admin_affiliate_detail($1) d", [J.id])).summary.min_rate === 40, "admin vê o combinado no detalhe");
const list = await one(D, "select public.admin_affiliates() d");
ok(list.affiliates.find((a) => a.user_id === J.id)?.min_rate === 40, "admin vê o combinado na lista");
const rateFor = (n) => db.query("select public.affiliate_rate($1) r", [n]).then((x) => x.rows[0].r);
ok((await rateFor(10)) === 50 && (await rateFor(3)) === 40, "escada continua 30/40/50");
const greatest = (await db.query("select greatest(40, public.affiliate_rate(10)) g")).rows[0].g;
ok(greatest === 50, "com 10 ativas, 40% combinado sobe para 50% (vale o maior)");

console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
