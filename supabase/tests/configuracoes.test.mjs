// Configurações: perfil, aparelhos, avisos, meus dados, plano (recibos e arrependimento) e suporte.
import { as, createDb } from "./harness.mjs";

let pass = 0, fail = 0;
const ok = (c, m) => {
  if (c) pass++;
  else fail++;
  console.log((c ? "PASS " : "FAIL ") + m);
};
const err = async (p) => { try { await p; return null; } catch (e) { return e.message; } };
const now = () => Math.floor(Date.now() / 1000);
const db = await createDb();
const A = { id: "aaaaaaaa-0000-4000-8000-000000000081", email: "ana@teste.com" }; // Builder
const B = { id: "bbbbbbbb-0000-4000-8000-000000000082", email: "bia@teste.com" }; // Forge
const C = { id: "cccccccc-0000-4000-8000-000000000083", email: "caio@teste.com" }; // sem plano
const D = { id: "dddddddd-0000-4000-8000-000000000084", email: "dani@teste.com", aal: "aal2", amr: [{ method: "totp", timestamp: now() }] }; // admin
for (const u of [A, B, C, D]) await db.query("insert into auth.users (id, email, last_sign_in_at) values ($1, $2, now())", [u.id, u.email]);
await db.query("insert into public.admins (user_id) values ($1)", [D.id]);
const one = (u, sql, params) => as(db, u, sql, params).then((r) => r[0]?.r);
const secret = (await db.query("select public.billing_new_secret() s")).rows[0].s;
const srv = (action, args) => as(db, null, "select public.billing_server($1, $2, $3::jsonb) r", [secret, action, JSON.stringify(args)]).then((r) => r[0].r);

// ── acesso ──
for (const fn of ["account_context()", "settings_sessions()", "notify_prefs_get()", "my_data_export()", "settings_plan()", "support_mine()"]) {
  ok(/permission denied/.test(await err(one(null, `select public.${fn} r`))), `sem login: ${fn} fechado`);
}
for (const t of ["profiles", "notify_prefs", "support_tickets", "billing_withdrawals"]) {
  ok(/permission denied/.test(await err(as(db, A, `select * from public.${t}`))), `tabela ${t} fechada: só pelas funções`);
}
for (const fn of ["billing_withdrawal_start($1)", "billing_withdrawal_options($1)"]) {
  ok(/permission denied/.test(await err(as(db, A, `select public.${fn}`, [A.id]))), `navegador não chama ${fn.split("(")[0]}`);
}

// ── perfil ──
ok((await one(A, "select public.account_context() r")).display_name === null, "sem nome de exibição no começo");
ok(/invalid_name/.test(await err(one(A, "select public.profile_save($1) r", ["ana@teste.com"]))), "e-mail não vale como nome");
ok(/invalid_name/.test(await err(one(A, "select public.profile_save($1) r", ["www.meusite.com"]))), "endereço de site não vale como nome");
ok(/invalid_name/.test(await err(one(A, "select public.profile_save($1) r", ["A"]))), "nome de 1 letra é recusado");
ok(/invalid_name/.test(await err(one(A, "select public.profile_save($1) r", ["12345"]))), "nome só com números é recusado");
ok((await one(A, "select public.profile_save($1) r", ["  Ana   Paula  "])) === "Ana Paula", "nome salvo sem espaços sobrando");
ok((await one(A, "select public.account_context() r")).display_name === "Ana Paula", "nome de exibição chega no contexto da conta");
ok((await one(B, "select public.account_context() r")).display_name === null, "nome de uma pessoa não vaza para outra");
ok((await one(A, "select public.profile_save($1) r", [""])) === null && (await one(A, "select public.account_context() r")).display_name === null, "vazio apaga o nome");
await one(A, "select public.profile_save($1) r", ["Ana Paula"]);

// ── aparelhos (entradas recentes) ──
const S1 = "51515151-0000-4000-8000-000000000001", S2 = "51515151-0000-4000-8000-000000000002", S3 = "51515151-0000-4000-8000-000000000003";
await db.query(
  `insert into auth.sessions (id, user_id, created_at, updated_at, refreshed_at, user_agent, ip, not_after) values
   ($1, $4, now() - interval '3 days', now() - interval '1 hour', null, 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1', '189.45.10.20', null),
   ($2, $4, now() - interval '1 day', now(), now()::timestamp, 'Mozilla/5.0 (Windows NT 10.0) Chrome/120.0', '2804:14c:1:2::5', null),
   ($3, $5, now(), now(), null, 'Mozilla/5.0 (X11; Linux) Firefox/120.0', '10.0.0.1', null),
   ('51515151-0000-4000-8000-000000000004', $4, now() - interval '9 days', now() - interval '9 days', null, 'antiga', '1.2.3.4', now() - interval '1 day')`,
  [S1, S2, S3, A.id, B.id],
);
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1", WIN = "Mozilla/5.0 (Windows NT 10.0) Chrome/120.0";
const rec = (sid, ua, ip, method = "email") => one({ ...A, session_id: sid }, "select public.signin_record($1, $2, $3) r", [ua, ip, method]);
ok(/invalid_method/.test(await err(rec(S1, IPHONE, "189.45.x.x", "senha"))), "forma de entrar desconhecida é recusada");
await rec(S1, IPHONE, "189.45.x.x");
await rec(S1, IPHONE, "189.45.x.x");
await rec(S2, WIN, "2804:14c:…");
await rec("51515151-0000-4000-8000-000000000004", "antiga", "189.45.10.20", "google");
await one({ ...B, session_id: S3 }, "select public.signin_record($1, $2, $3) r", ["Firefox", "10.0.x.x", "google"]);
let ses = await one({ ...A, session_id: S2 }, "select public.settings_sessions() r");
ok(ses.available === true && ses.signins.length === 3, "entradas recentes só da própria pessoa (a mesma sessão não repete)");
ok(ses.signins.find((x) => x.user_agent === WIN)?.current === true && ses.signins.filter((x) => x.current).length === 1, "marca este aparelho (pelo session_id do token)");
ok(ses.signins.find((x) => x.user_agent === IPHONE)?.active === true && ses.signins.find((x) => x.user_agent === "antiga")?.active === false, "diz quais seguem conectadas e quais saíram");
ok(ses.others === 1, "conta os outros aparelhos conectados");
ok(ses.signins.find((x) => x.user_agent === "antiga").ip === null, "IP inteiro nunca é guardado (só a metade)");
ok(ses.signins.find((x) => x.user_agent === IPHONE).ip === "189.45.x.x" && ses.signins.find((x) => x.user_agent === WIN).ip === "2804:14c:…", "IP pela metade (IPv4 e IPv6)");
ok(!JSON.stringify(ses).includes(S1) && !JSON.stringify(ses).includes(B.id), "não devolve o id da sessão nem de outra pessoa");
for (let i = 0; i < 25; i++) await db.query("insert into public.account_signins (user_id, method) values ($1, 'email')", [A.id]);
await rec("51515151-0000-4000-8000-000000000009", WIN, "189.45.x.x");
ok(Number((await db.query("select count(*) n from public.account_signins where user_id = $1", [A.id])).rows[0].n) === 20, "guarda só as 20 últimas entradas");
ok(ses.last_sign_in_at !== null, "último login aparece");

// ── avisos ──
let prefs = await one(A, "select public.notify_prefs_get() r");
ok(prefs.sale_paid === true && prefs.charge_overdue === false && prefs.devices === 0, "avisos: venda paga ligado, vencida desligado (padrão)");
// A tem um aparelho; venda paga gera aviso; vencida só com a escolha ligada
await as(db, A, "select public.push_subscribe($1, $2, $3)", ["https://push.exemplo.com/a1", "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM", "tBHItJI5svbpez7KI4CCXg"]);
await db.query("insert into public.pay_connections (user_id, key_cipher, key_hint, environment, webhook_hash) values ($1, 'cifrado-segredo', '1234', 'sandbox', 'hash-segredo')", [A.id]).catch(() => null);
const outbox = async () => (await db.query("select title from public.push_outbox where user_id = $1 order by created_at", [A.id])).rows.map((r) => r.title);
const charge = async (id, status) =>
  (await db.query("insert into public.pay_charges (user_id, kind, origin, asaas_id, billing_type, value_cents, status, customer_name) values ($1, 'payment', 'forge', $2, 'PIX', 15000, $3, 'Zé') returning id", [A.id, id, status])).rows[0].id;
const c1 = await charge("pay_cfg1", "PENDING");
await db.query("update public.pay_charges set status = 'OVERDUE' where id = $1", [c1]);
ok((await outbox()).length === 0, "cobrança vencida não avisa com a escolha desligada");
await db.query("update public.pay_charges set status = 'RECEIVED' where id = $1", [c1]);
ok((await outbox()).join() === "Pagamento recebido", "venda paga avisa");
await db.query("delete from public.push_outbox");
prefs = await one(A, "select public.notify_prefs_save(false, true) r");
ok(prefs.sale_paid === false && prefs.charge_overdue === true && prefs.devices === 1, "escolhas salvas");
const c2 = await charge("pay_cfg2", "PENDING");
await db.query("update public.pay_charges set status = 'OVERDUE' where id = $1", [c2]);
await db.query("update public.pay_charges set status = 'RECEIVED' where id = $1", [c2]);
ok((await outbox()).join() === "Cobrança vencida", "com as escolhas trocadas: avisa a vencida e não a paga");
await db.query("update public.pay_charges set status = 'OVERDUE' where id = $1", [c2]);
await db.query("update public.pay_charges set status = 'OVERDUE' where id = $1", [c2]);
ok((await outbox()).length === 2, "vencida avisa só na mudança de status (não repete)");
ok((await one(B, "select public.notify_prefs_get() r")).charge_overdue === false, "escolhas de uma pessoa não mexem nas de outra");

// ── plano: pagamentos, recibos e arrependimento ──
await srv("set_customer", { user: B.id, customer: "cus_bia" });
const oB = await srv("order_create", { user: B.id, product: "forge", method: "card", first: 29990, monthly: 39990 });
await srv("order_link", { order: oB, checkout: "chk_bia", subscription: "sub_bia" });
const applied = await srv("apply_payment", { order: oB, payment: "pay_bia_1", gross: 29990, net: 28990, paid_at: new Date().toISOString() });
ok(applied.applied === true, "pagamento aplicado pela porta do servidor");
await srv("apply_payment", { order: oB, payment: "pay_bia_1", gross: 1, net: 1, paid_at: new Date().toISOString() });
let plan = await one(B, "select public.settings_plan() r");
ok(plan.receipts.length === 1 && plan.receipts[0].cents === 29990 && plan.receipts[0].payment === "pay_bia_1" && plan.receipts[0].refunded === false, "recibo com o valor pago (reenvio do aviso não muda)");
ok(plan.status.plan.plan === "forge" && plan.status.plan.status === "active", "situação do plano junto");
ok(plan.usage.prospect.quota === 300 && plan.usage.agent_today.limit === 200 && plan.usage.sites.max_published === 2, "uso e limites do plano Forge");
ok(plan.withdrawal.orders.length === 1 && plan.withdrawal.orders[0].cents === 29990 && plan.withdrawal.blocked === false, "dentro de 7 dias: pode desistir");
ok((await one(A, "select public.settings_plan() r")).receipts.length === 0, "recibos de uma pessoa não aparecem para outra");
ok((await one(B, "select public.my_receipt($1) r", ["pay_bia_1"])) === true, "recibo é da própria pessoa");
ok((await one(A, "select public.my_receipt($1) r", ["pay_bia_1"])) === false, "outra pessoa não abre o recibo");

// pagamento antigo (sem valor gravado, mais de 7 dias): não dá mais para desistir pelo painel
await srv("set_customer", { user: A.id, customer: "cus_ana" });
const oA = await srv("order_create", { user: A.id, product: "builder", method: "pix", first: 24990, monthly: 24990 });
await db.query("select public.billing_apply_payment($1, 'pay_ana_old', 24990, 24000, now())", [oA]);
await db.query("update public.billing_applied set applied_at = now() - interval '8 days', gross_cents = null, paid_at = null where payment_id = 'pay_ana_old'");
plan = await one(A, "select public.settings_plan() r");
ok(plan.receipts[0].cents === 24990, "recibo antigo usa o valor do pedido");
ok(plan.withdrawal.orders.length === 0, "depois de 7 dias: sem arrependimento pelo painel");
ok(/withdrawal_expired/.test(await err(srv("withdrawal_start", { user: A.id }))), "servidor recusa fora do prazo");

// B desiste
const w = await srv("withdrawal_start", { user: B.id });
ok(w.cents === 29990 && w.payments.join() === "pay_bia_1" && w.subscriptions.join() === "sub_bia", "começa o arrependimento: pagamentos e assinatura para estornar");
const w2 = await srv("withdrawal_start", { user: B.id });
ok(w2.id === w.id, "pedir de novo retoma o mesmo (não duplica)");
ok((await one(B, "select public.settings_plan() r")).withdrawal.pending === true, "tela sabe que está em andamento");
ok(/not_found/.test(await err(srv("withdrawal_done", { user: A.id, id: w.id }))), "outra pessoa não conclui o arrependimento");
await srv("withdrawal_done", { user: B.id, id: w.id });
await srv("withdrawal_done", { user: B.id, id: w.id });
const sub = (await db.query("select status, current_period_end <= now() ended from public.subscriptions where user_id = $1", [B.id])).rows[0];
ok(sub.status === "canceled" && sub.ended === true, "plano encerrado na hora");
ok((await one(B, "select public.account_context() r")).plan === null, "conta volta ao acesso gratuito");
ok((await db.query("select status from public.billing_orders where id = $1", [oB])).rows[0].status === "canceled", "pedido cancelado");
plan = await one(B, "select public.settings_plan() r");
ok(plan.receipts[0].refunded === true && plan.withdrawal.blocked === true && plan.withdrawal.orders.length === 0, "recibo marcado como estornado e sem novo arrependimento");
// assina de novo: nos 12 meses seguintes, só pelo suporte
const oB2 = await srv("order_create", { user: B.id, product: "forge", method: "card", first: 39990, monthly: 39990 });
await srv("apply_payment", { order: oB2, payment: "pay_bia_2", gross: 39990, net: 38000, paid_at: new Date().toISOString() });
ok(/withdrawal_blocked/.test(await err(srv("withdrawal_start", { user: B.id }))), "segundo arrependimento em 12 meses vai pelo suporte");

// ── meus dados ──
await as(db, A, "select public.crm_lead_save($1)", [JSON.stringify({ name: "Pizzaria do Zé", phone: "11988887777" })]);
const data = await one(A, "select public.my_data_export() r");
const dump = JSON.stringify(data);
ok(data.conta.email === A.email && data.perfil.display_name === "Ana Paula", "dados da conta e do perfil");
ok(data.funil.clientes.length === 1 && data.cobrancas.vendas.length === 2 && data.pagamentos.length === 1, "funil, vendas e pagamentos no arquivo");
ok(!dump.includes("cifrado-segredo") && !dump.includes("hash-segredo") && !dump.includes("push.exemplo.com") && !dump.includes("cus_ana"), "sem chave, webhook, aparelho nem id do Asaas");
ok(!dump.includes(B.email) && !dump.includes("pay_bia"), "nada de outra pessoa");
await one(A, "select public.my_data_export() r");
await one(A, "select public.my_data_export() r");
ok(/rate_limited/.test(await err(one(A, "select public.my_data_export() r"))), "no máximo 3 arquivos por hora");

// ── suporte ──
ok(/invalid_topic/.test(await err(one(C, "select public.support_open('reclamar', 'Uma mensagem longa', null, null) r"))), "assunto desconhecido é recusado");
ok(/invalid_message/.test(await err(one(C, "select public.support_open('duvida', 'curta', null, null) r"))), "mensagem curta é recusada");
const t1 = await one(C, "select public.support_open('problema', $1, $2, $3) r", ["O botão de publicar não responde.", "/projetos/abc", "Chrome 120 · Windows · 1920×1080"]);
ok(typeof t1 === "string", "sem plano também pede ajuda");
let mine = await one(C, "select public.support_mine() r");
ok(mine.length === 1 && mine[0].page === "/projetos/abc" && mine[0].status === "aberto", "pedido aparece com a tela");
ok((await one(A, "select public.support_mine() r")).length === 0, "pedido de uma pessoa não aparece para outra");
ok(/forbidden|mfa/.test(await err(one(A, "select public.admin_support_list() r"))), "quem não é admin não lista o suporte");
ok(/forbidden/.test(await err(one({ ...D, aal: "aal1", amr: [] }, "select public.admin_support_list() r"))), "admin sem os 2 fatores não lista");
const list = await one(D, "select public.admin_support_list() r");
ok(list.open === 1 && list.tickets[0].message.startsWith("O botão") && !JSON.stringify(list).includes(C.email), "admin vê o pedido sem o e-mail da pessoa");
ok(/invalid_reply/.test(await err(one(D, "select public.admin_support_reply($1, ' ') r", [t1]))), "resposta vazia é recusada");
await one(D, "select public.admin_support_reply($1, $2) r", [t1, "Corrigimos, pode tentar de novo."]);
mine = await one(C, "select public.support_mine() r");
ok(mine[0].status === "respondido" && mine[0].reply.startsWith("Corrigimos"), "pessoa vê a resposta");
ok(/not_found/.test(await err(one(A, "select public.support_close($1) r", [t1]))), "outra pessoa não fecha o pedido");
await one(C, "select public.support_close($1) r", [t1]);
ok((await one(C, "select public.support_mine() r"))[0].status === "fechado", "pessoa encerra o pedido");
for (let i = 0; i < 5; i++) await one(C, "select public.support_open('duvida', 'Mais uma dúvida qualquer', null, null) r");
ok(/rate_limited/.test(await err(one(C, "select public.support_open('duvida', 'Mais uma dúvida qualquer', null, null) r"))), "no máximo 6 pedidos por dia");

console.log(`\n${pass} passaram, ${fail} falharam`);
if (fail) process.exit(1);
