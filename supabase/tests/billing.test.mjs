// Pagamentos pelo Asaas: pedido, pagamento confirmado, renovação, fim exato do período,
// troca de plano, reembolso, hospedagem e o que o navegador não pode fazer.
import { as, asService, createDb } from "./harness.mjs";

let pass = 0, fail = 0;
const ok = (c, m) => {
  if (c) pass++;
  else fail++;
  console.log((c ? "PASS " : "FAIL ") + m);
};
const err = async (p) => { try { await p; return null; } catch (e) { return e.message; } };

const db = await createDb();
const A = { id: "aaaaaaaa-0000-4000-8000-000000000021", email: "ana@teste.com" };
const B = { id: "bbbbbbbb-0000-4000-8000-000000000022", email: "bia@teste.com" };
const J = { id: "cccccccc-0000-4000-8000-000000000023", email: "joao@teste.com" }; // afiliado
for (const u of [A, B, J]) await db.query("insert into auth.users (id, email) values ($1, $2)", [u.id, u.email]);

const svc = (sql, params) => asService(db, sql, params);
const one = async (sql, params) => Object.values((await svc(sql, params))[0])[0];
const plan = async (u) => (await db.query("select plan, status, current_period_end from public.subscriptions where user_id = $1", [u.id])).rows[0];
const ctxPlan = async (u) => (await as(db, u, "select public.account_context() c"))[0].c.plan;
const order = (u, product, method, first, monthly) => one("select public.billing_order_create($1, $2, $3, $4, $5)", [u.id, product, method, first, monthly]);
const apply = (o, pay, gross, net = gross) => one("select public.billing_apply_payment($1, $2, $3, $4, now())", [o, pay, gross, net]);
const months = (t) => (new Date(t).getTime() - Date.now()) / (30.4 * 24 * 3600 * 1000);

// afiliado João indicou a Ana
const TERMS = (await db.query("select public.affiliate_terms_version() v")).rows[0].v;
await as(db, J, "select public.affiliate_register($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)", [
  "joao", "João da Silva", "5519999990000", "joao@teste.com", "cpf", "52998224725", "instagram", "https://instagram.com/joao", TERMS,
  ["nome_titular", "pix_correto", "rede_social", "regras"],
]);
await db.query("update public.account_origins set affiliate_id = $1, topic = 'joao' where user_id = $2", [J.id, A.id]);

// ── o navegador não mexe em pagamentos ──
for (const fn of ["billing_apply_payment('00000000-0000-4000-8000-000000000000', 'p', 1, 1, now())", "billing_order_create($1, 'forge', 'pix', 1, 1)", "billing_expire()", "billing_set_customer($1, 'cus_x')"]) {
  ok(/permission denied/.test(await err(as(db, A, `select public.${fn}`, fn.includes("$1") ? [A.id] : []))), `navegador não chama ${fn.split("(")[0]}`);
}
ok(/permission denied/.test(await err(as(db, null, "select public.billing_apply_payment('00000000-0000-4000-8000-000000000000', 'p', 1, 1, now())"))), "visitante não chama billing_apply_payment");
ok(/permission denied/.test(await err(as(db, A, "select * from public.billing_orders"))), "tabela de pedidos não é legível pelo navegador");

// ── Pix: Builder ──
await svc("select public.billing_set_customer($1, 'cus_ana')", [A.id]);
ok((await one("select public.billing_customer($1)", [A.id])) === "cus_ana", "cliente do Asaas guardado");
const o1 = await order(A, "builder", "pix", 24990, 24990);
await svc("select public.billing_order_link($1, null, 'sub_pix_ana')", [o1]);
ok((await ctxPlan(A)) === null, "pedido criado não libera nada antes do pagamento");
let r = await apply(o1, "pay_1", 24990, 24000);
let p = await plan(A);
ok(r.applied && p.plan === "builder" && p.status === "active" && Math.abs(months(p.current_period_end) - 1) < 0.05, "pagamento Pix confirmado: Builder por 1 mês");
ok((await ctxPlan(A)) === "builder", "plano vale na hora");
ok((await apply(o1, "pay_1", 24990)).applied === false && (await plan(A)).current_period_end.getTime() === p.current_period_end.getTime(), "aviso repetido do mesmo pagamento não libera tempo de novo");
ok((await db.query("select net_cents from public.payments where id = 'pay_1'")).rows[0]?.net_cents === 24000, "pagamento do plano registrado com o valor líquido");
ok((await db.query("select count(*)::int n from public.affiliate_commissions where payment_id = 'pay_1'")).rows[0].n === 1, "comissão do afiliado gerada");

r = await apply(o1, "pay_2", 24990);
ok(Math.abs(months((await plan(A)).current_period_end) - 2) < 0.05, "renovação emenda no fim do período (2 meses)");

// ── fim exato do período ──
await db.query("update public.subscriptions set current_period_end = now() + interval '1 minute' where user_id = $1", [A.id]);
await db.query("select public.billing_expire()"); // como a tarefa agendada (dono do banco)
ok((await plan(A)).status === "active", "1 minuto antes do fim: ainda ativo");
await db.query("update public.subscriptions set current_period_end = now() - interval '1 second' where user_id = $1", [A.id]);
await db.query("select public.billing_expire()"); // como a tarefa agendada (dono do banco)
ok((await plan(A)).status === "past_due" && (await ctxPlan(A)) === null, "período acabou: plano para de valer na hora");
r = await apply(o1, "pay_3", 24990);
p = await plan(A);
ok(p.status === "active" && Math.abs(months(p.current_period_end) - 1) < 0.05, "pagou atrasado: volta na hora e conta 1 mês a partir de agora");
await db.query("update public.subscriptions set current_period_end = now() - interval '8 days', status = 'past_due' where user_id = $1", [A.id]);
await db.query("select public.billing_expire()"); // como a tarefa agendada (dono do banco)
ok((await plan(A)).status === "canceled", "7 dias depois do fim: cancelado (sites saem do ar)");
await db.query("update public.subscriptions set current_period_end = now() + interval '20 days', status = 'active' where user_id = $1", [A.id]);

// ── liberação manual (sem data de fim) não expira ──
await db.query("insert into public.subscriptions (user_id, plan, status) values ($1, 'forge', 'active')", [B.id]);
await db.query("select public.billing_expire()"); // como a tarefa agendada (dono do banco)
ok((await plan(B)).status === "active", "plano liberado à mão (sem data de fim) não expira");

// ── cartão: troca para o Forge com desconto só no 1º pagamento ──
ok(/already_active/.test(await err(order(A, "builder", "card", 24990, 24990))), "não cria outra cobrança do mesmo plano já ativo");
const o2 = await order(A, "forge", "card", 29990, 39990);
ok((await one("select public.billing_resolve(null, 'cus_ana', 29990)")) === null, "aviso sem assinatura não liga pedido");
ok((await one("select public.billing_resolve('sub_card_ana', 'cus_outro', 29990)")) === null, "cliente desconhecido não liga pedido");
ok((await one("select public.billing_resolve('sub_card_ana', 'cus_ana', 39990)")) === null, "valor diferente do pedido não liga");
const res = await one("select public.billing_resolve('sub_card_ana', 'cus_ana', 29990)");
ok(res?.id === o2 && res.product === "forge", "checkout de cartão: assinatura ligada ao pedido pelo cliente e valor");
ok((await one("select public.billing_resolve('sub_card_ana', null, 0)"))?.id === o2, "depois de ligado, acha pela assinatura");
r = await apply(o2, "pay_4", 29990, 28800);
p = await plan(A);
ok(r.applied && p.plan === "forge" && Math.abs(months(p.current_period_end) - 1) < 0.05, "troca de plano: Forge conta 1 mês a partir de agora");
ok(r.previous_subscription === "sub_pix_ana", "assinatura antiga (Pix do Builder) volta para ser cancelada no Asaas");
ok(r.needs_price_update === true && r.monthly_cents === 39990, "1º pagamento com desconto: pede para subir a assinatura para R$ 399,90");
ok((await db.query("select status from public.billing_orders where id = $1", [o1])).rows[0].status === "canceled", "pedido antigo fica cancelado");
await svc("select public.billing_price_updated($1)", [o2]);
ok((await apply(o2, "pay_5", 39990)).needs_price_update === false, "depois de ajustado, não pede de novo");

// ── reembolso ──
r = await one("select public.billing_refund('pay_5', 'refunded')");
ok(r?.subscription === "sub_card_ana", "reembolso devolve a assinatura para cancelar no Asaas");
ok((await plan(A)).status === "canceled" && (await ctxPlan(A)) === null, "reembolso corta o acesso na hora");
ok((await db.query("select status from public.payments where id = 'pay_5'")).rows[0].status === "refunded", "pagamento marcado como reembolsado");
ok((await db.query("select count(*)::int n from public.affiliate_commissions where payment_id = 'pay_5' and kind = 'reversal'")).rows[0].n === 1, "estorno da comissão gerado");
ok(/invalid_status/.test(await err(svc("select public.billing_refund('pay_4', 'qualquer')"))), "status de reembolso inválido é recusado");
ok((await one("select public.billing_refund('pay_inexistente', 'refunded')")) === null, "reembolso de pagamento desconhecido é ignorado");

// ── hospedagem (sem comissão) ──
await svc("select public.billing_set_customer($1, 'cus_bia')", [B.id]);
const o3 = await order(B, "crescimento", "pix", 3900, 3900);
await svc("select public.billing_order_link($1, null, 'sub_host_bia')", [o3]);
await apply(o3, "pay_h1", 3900);
const h = (await db.query("select package, status from public.hosting_subscriptions where user_id = $1", [B.id])).rows[0];
ok(h?.package === "crescimento" && h.status === "active", "pacote de hospedagem ativo depois do pagamento");
ok((await as(db, B, "select public.site_limits() l"))[0].l.max_published === 5, "Forge + Crescimento: 5 sites no ar");
ok((await db.query("select count(*)::int n from public.payments where id = 'pay_h1'")).rows[0].n === 0, "hospedagem não entra nos pagamentos de comissão");
ok((await plan(B)).plan === "forge", "pacote não mexe no plano");

// ── cancelar a renovação ──
ok((await one("select public.billing_order_subscription($1, $2)", [A.id, o3])) === null, "não acha a assinatura do pedido de outra pessoa");
ok((await one("select public.billing_order_subscription($1, $2)", [B.id, o3])) === "sub_host_bia", "acha a assinatura do próprio pedido");
await svc("select public.billing_subscription_ended('sub_host_bia')");
ok((await db.query("select status from public.billing_orders where id = $1", [o3])).rows[0].status === "canceled" &&
  (await db.query("select status from public.hosting_subscriptions where user_id = $1", [B.id])).rows[0].status === "active", "renovação cancelada: continua no ar até o fim do período pago");

// ── conta ──
const st = (await as(db, B, "select public.billing_my_status() s"))[0].s;
ok(st.plan.plan === "forge" && st.hosting.package === "crescimento" && Array.isArray(st.orders), "página da conta lê só os próprios dados");
ok(/permission denied/.test(await err(as(db, null, "select public.billing_my_status()"))), "visitante não lê status de pagamento");

// ── limite de pedidos ──
for (let i = 0; i < 12; i++) await order(B, "essencial", "pix", 1900, 1900);
ok(true, "tentativas que não chegaram ao Asaas não esgotam o limite (12 sem cobrança aberta)");
await db.query("update public.billing_orders set asaas_subscription_id = 'sub_lim_' || id where user_id = $1 and asaas_subscription_id is null", [B.id]);
ok(/rate_limited/.test(await err(order(B, "essencial", "pix", 1900, 1900))), "no máximo 10 pedidos com cobrança aberta por hora");
await db.query("delete from public.billing_orders where user_id = $1 and asaas_subscription_id like 'sub_lim_%'", [B.id]);
const already = Number((await db.query("select count(*) n from public.billing_orders where user_id = $1 and created_at > now() - interval '1 hour'", [B.id])).rows[0].n);
for (let i = 0; i < 40 - already; i++) await order(B, "essencial", "pix", 1900, 1900);
ok(/rate_limited/.test(await err(order(B, "essencial", "pix", 1900, 1900))), "no máximo 40 tentativas por hora (contra robôs)");

// ── porta do servidor (billing_server): só com o segredo ──
const srv = (who, secret, action, args) => as(db, who, "select public.billing_server($1, $2, $3::jsonb) r", [secret, action, JSON.stringify(args)]).then((r) => r[0].r);
ok(/billing_forbidden/.test(await err(srv(null, "fbs_qualquer_0123456789abcdef0123456789abcdef", "customer", { user: A.id }))), "sem segredo configurado, ninguém entra");
ok(/permission denied/.test(await err(as(db, A, "select public.billing_new_secret()"))), "navegador não gera o segredo");
const secret = (await db.query("select public.billing_new_secret() s")).rows[0].s;
ok(/^fbs_[0-9a-f]{64}$/.test(secret), "segredo gerado pelo banco (64 caracteres aleatórios)");
ok(!(await db.query("select hash from billing_private.secret")).rows[0].hash.includes(secret.slice(4, 20)), "banco guarda só o hash do segredo");
ok(/permission denied/.test(await err(as(db, A, "select * from billing_private.secret"))), "hash do segredo não é legível pelo navegador");
ok(/billing_forbidden/.test(await err(srv(null, secret.slice(0, -1) + (secret.endsWith("0") ? "1" : "0"), "customer", { user: A.id }))), "segredo errado é recusado");
ok(/billing_forbidden/.test(await err(srv(null, null, "customer", { user: A.id }))), "sem segredo é recusado");
ok((await srv(null, secret, "customer", { user: A.id })) === "cus_ana", "com o segredo, o servidor lê o cliente (chave publishable)");
ok((await srv(A, secret, "order_subscription", { user: B.id, order: o3 })) === null, "porta respeita o dono do pedido");
ok(/billing_unknown_action/.test(await err(srv(null, secret, "drop_everything", {}))), "ação desconhecida é recusada");
const r2 = await srv(null, secret, "resolve", { subscription: "sub_card_ana", customer: null, value: 0 });
ok(r2?.id === o2, "resolver pedido pela porta do servidor");
const old = secret;
await db.query("select public.billing_new_secret()");
ok(/billing_forbidden/.test(await err(srv(null, old, "customer", { user: A.id }))), "gerar de novo troca o segredo (o antigo para na hora)");

// ── conectar pelo painel admin (2 fatores) ──
const ADM = { id: "dddddddd-0000-4000-8000-000000000024", email: "adm@teste.com" };
await db.query("insert into auth.users (id, email) values ($1, $2)", [ADM.id, ADM.email]);
await db.query("insert into public.admins (user_id) values ($1)", [ADM.id]);
const ADM2FA = { ...ADM, aal: "aal2", amr: [{ method: "totp", timestamp: Math.floor(Date.now() / 1000) }] };
const SERVER_SECRET = "segredo-do-worker-0123456789abcdefghijklmnop";
ok(/forbidden/.test(await err(as(db, A, "select public.billing_admin_connect($1)", [SERVER_SECRET]))), "quem não é admin não conecta");
ok(/mfa_required/.test(await err(as(db, ADM, "select public.billing_admin_connect($1)", [SERVER_SECRET]))), "admin sem o código de 2 fatores não conecta");
ok(/permission denied/.test(await err(as(db, null, "select public.billing_admin_connect($1)", [SERVER_SECRET]))), "visitante não conecta");
ok(/secret_too_short/.test(await err(as(db, ADM2FA, "select public.billing_admin_connect($1)", ["curto"]))), "segredo curto é recusado");
await as(db, ADM2FA, "select public.billing_admin_connect($1)", [SERVER_SECRET]);
ok((await srv(null, SERVER_SECRET, "ping", {})) === "ok", "depois de conectar, o servidor entra com o segredo dele");
ok(/billing_forbidden/.test(await err(srv(null, old, "ping", {}))), "segredo anterior deixa de valer");
await srv(null, SERVER_SECRET, "event_seen", { type: "PAYMENT_CREATED" });
await srv(null, SERVER_SECRET, "event_seen", { type: "PAYMENT_CONFIRMED" });
const status = (await as(db, ADM2FA, "select public.billing_admin_status() s"))[0].s;
ok(status.secret_set_at && status.last_event_type === "PAYMENT_CONFIRMED" && Number(status.events_total) === 2 && status.last_payment_at, "painel mostra conexão, último aviso do Asaas e último pagamento");
ok(/forbidden/.test(await err(as(db, A, "select public.billing_admin_status()"))), "status dos pagamentos só para admin");

// ── cartão: cadastro do cliente completo (celular e endereço no Asaas) ──
let full = await srv(null, SERVER_SECRET, "customer_full", { user: A.id });
ok(full?.id === "cus_ana" && full.card_ready === false, "cliente começa sem cadastro completo para cartão");
ok((await as(db, A, "select public.billing_my_status() s"))[0].s.card_ready === false, "conta sabe que ainda precisa pedir celular e endereço");
await srv(null, SERVER_SECRET, "card_ready", { user: A.id });
full = await srv(null, SERVER_SECRET, "customer_full", { user: A.id });
ok(full.card_ready === true && (await as(db, A, "select public.billing_my_status() s"))[0].s.card_ready === true, "depois de completar, não pede de novo");
ok((await srv(null, SERVER_SECRET, "customer_full", { user: J.id })) === null, "sem cliente no Asaas: nada");
ok(/billing_forbidden/.test(await err(srv(null, "segredo-errado-0123456789abcdefghijklmnop", "card_ready", { user: A.id }))), "marcar cadastro completo exige o segredo");

// ── conta mostra os valores; limpeza de pedidos abandonados ──
const myOrders = (await as(db, A, "select public.billing_my_status() s"))[0].s.orders;
ok(myOrders.every((o) => typeof o.monthly_cents === "number" && typeof o.first_cents === "number"), "conta recebe o valor do 1º pagamento e da renovação");
const J1 = await order(J, "essencial", "pix", 1900, 1900); // tentativa que não abriu cobrança
const J2 = await order(J, "crescimento", "card", 3900, 3900); // checkout aberto e nunca pago
await svc("select public.billing_order_link($1, 'chk_abandonado', null)", [J2]);
const J3 = await order(J, "negocios", "pix", 9900, 9900); // Pix aberto (o webhook cuida)
await svc("select public.billing_order_link($1, null, 'sub_pix_abandonado')", [J3]);
await db.query("update public.billing_orders set created_at = now() - interval '3 days' where id = any($1::uuid[])", [[J1, J2, J3]]);
await db.query("select public.billing_expire()");
const left = Object.fromEntries((await db.query("select id, status from public.billing_orders where id = any($1::uuid[])", [[J1, J2, J3]])).rows.map((r) => [r.id, r.status]));
ok(!left[J1], "tentativa que não abriu cobrança some depois de 1 dia");
ok(left[J2] === "canceled", "checkout de cartão nunca pago é encerrado depois de 2 dias");
ok(left[J3] === "pending", "Pix aberto continua pendente (o webhook cancela quando a 1ª cobrança vence)");

console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
