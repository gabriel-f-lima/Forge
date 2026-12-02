// Cobranças v3: custo e lucro, venda fora do Asaas, modo só acompanhar e avisos no celular.
import { createHash } from "node:crypto";
import { as, createDb } from "./harness.mjs";

let pass = 0, fail = 0;
const ok = (c, m) => {
  if (c) pass++;
  else fail++;
  console.log((c ? "PASS " : "FAIL ") + m);
};
const err = async (p) => { try { await p; return null; } catch (e) { return e.message; } };
const db = await createDb();
const A = { id: "aaaaaaaa-0000-4000-8000-000000000051", email: "ana@teste.com" }; // Builder, chave completa
const B = { id: "bbbbbbbb-0000-4000-8000-000000000052", email: "bia@teste.com" }; // Forge, só acompanhar
const C = { id: "cccccccc-0000-4000-8000-000000000053", email: "caio@teste.com" }; // sem plano
for (const u of [A, B, C]) await db.query("insert into auth.users (id, email) values ($1, $2)", [u.id, u.email]);
await db.query("insert into public.subscriptions (user_id, plan, status) values ($1, 'builder', 'active'), ($2, 'forge', 'active')", [A.id, B.id]);
const sha = (t) => createHash("sha256").update(t).digest("hex");
const one = (u, sql, params) => as(db, u, sql, params).then((r) => r[0].r);
const TOKEN_A = "tok_conexao_ana_0123456789abcdefghij";
const TOKEN_B = "tok_conexao_bia_0123456789abcdefghij";
const hook = (conn, token, event, data) => one(null, "select public.pay_webhook($1, $2, $3, $4) r", [conn, token, event, JSON.stringify(data)]);
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
const overview = (u) => one(u, "select public.pay_overview() r");

const connA = await one(A, "select public.pay_connect($1, 'ab12', 'sandbox', 'Ana', $2, $3, true) r", ["v1.cifra-da-chave-xxxxxxxx", "v1.cifra-do-token-xxxxxxxx", sha(TOKEN_A)]);

// ── só acompanhar (sem chave) ──
ok(/plan_required/.test(await err(one(C, "select public.pay_watch_connect('v1.cifra-do-token-xxxxxxxx', $1) r", [sha("x")]))), "sem plano: não conecta nem só para acompanhar");
const connB = await one(B, "select public.pay_watch_connect('v1.cifra-do-token-xxxxxxxx', $1) r", [sha(TOKEN_B)]);
ok(typeof connB.id === "string", "conecta só para acompanhar, sem chave");
const ovB = await overview(B);
ok(ovB.connection.mode === "watch" && ovB.connection.key_hint === null, "tela sabe que é só acompanhar (sem final de chave)");
ok((await one(B, "select public.pay_secret() r")).key_cipher === null, "nenhuma chave guardada no modo só acompanhar");
ok(/already_connected/.test(await err(one(B, "select public.pay_watch_connect('v1.cifra-do-token-xxxxxxxx', $1) r", [sha(TOKEN_B)]))), "não cria duas conexões");
ok(await hook(connB.id, TOKEN_B, "PAYMENT_RECEIVED", { id: "pay_b1", status: "RECEIVED", value: 150, netValue: 148, paymentDate: today, billingType: "PIX", description: "Venda no Asaas" }), "webhook funciona sem chave");
ok((await overview(B)).totals.received_month === 15000, "venda feita no Asaas aparece no modo só acompanhar");
// trocar para chave completa
const upgraded = await one(B, "select public.pay_connect($1, 'cd34', 'production', 'Bia', $2, $3, true) r", ["v1.cifra-da-chave-yyyyyyyy", "v1.cifra-do-token-yyyyyyyy", sha("tok_novo_bia_0123456789abcdefghijklm")]);
ok(upgraded.id === connB.id && (await overview(B)).connection.mode === "full", "colar a chave depois passa para o modo completo (mesmo endereço)");

// ── custo, lucro e ticket médio ──
await hook(connA.id, TOKEN_A, "PAYMENT_RECEIVED", { id: "pay_a1", status: "RECEIVED", value: 1000, netValue: 990, paymentDate: today, billingType: "PIX" });
await hook(connA.id, TOKEN_A, "PAYMENT_RECEIVED", { id: "pay_a2", status: "RECEIVED", value: 500, netValue: 495, paymentDate: today, billingType: "PIX" });
const charges = (await overview(A)).charges;
const a1 = charges.find((c) => c.asaas_id === "pay_a1");
await as(db, A, "select public.pay_charge_cost($1, 30000)", [a1.id]);
let t = (await overview(A)).totals;
ok(t.count_month === 2 && t.cost_month === 30000 && t.costed_month === 1, "custo da venda entra nos totais do mês");
ok(t.received_month_net - t.cost_month === 118500 && Math.round(t.received_month / t.count_month) === 75000, "lucro (líquido − custos) e ticket médio");
ok((await overview(A)).charges.find((c) => c.id === a1.id).cost_cents === 30000, "lista mostra o custo de cada venda");
ok(/invalid_cost/.test(await err(as(db, A, "select public.pay_charge_cost($1, -5)", [a1.id]))), "custo negativo é recusado");
ok(/not_found/.test(await err(as(db, B, "select public.pay_charge_cost($1, 100)", [a1.id]))), "não mexe no custo de venda de outra pessoa");
await as(db, A, "select public.pay_charge_cost($1, null)", [a1.id]);
ok((await overview(A)).totals.cost_month === 0, "apagar o custo");

// ── venda fora do Asaas ──
const manual = (u, p) => one(u, "select public.pay_manual_add($1) r", [JSON.stringify(p)]);
const m1 = await manual(A, { description: "Site pago em dinheiro", customer_name: "Seu João", value_cents: 80000, cost_cents: 10000 });
t = (await overview(A)).totals;
ok(t.received_month === 230000 && t.manual_month === 80000 && t.count_month === 3, "venda fora do Asaas conta como recebida no mês");
const row = (await overview(A)).charges.find((c) => c.id === m1);
ok(row.origin === "manual" && row.billing_type === "MANUAL" && row.status === "RECEIVED_IN_CASH" && row.asaas_id.startsWith("manual_"), "venda manual marcada como fora do Asaas");
ok(/invalid_manual/.test(await err(manual(A, { description: "", value_cents: 100 }))), "venda manual sem descrição é recusada");
ok(/invalid_manual/.test(await err(manual(A, { description: "x", value_cents: 100, paid_on: "2999-01-01" }))), "venda com data no futuro é recusada");
ok(/not_connected/.test(await err(manual(C, { description: "x", value_cents: 100 }))) || /plan_required/.test(await err(manual(C, { description: "x", value_cents: 100 }))), "sem conexão/plano não lança venda");
await as(db, A, "select public.pay_manual_delete($1)", [a1.id]);
ok((await overview(A)).charges.some((c) => c.id === a1.id), "apagar venda manual não apaga venda do Asaas");
await as(db, A, "select public.pay_manual_delete($1)", [m1]);
ok(!(await overview(A)).charges.some((c) => c.id === m1), "apaga a venda lançada à mão");

// ── avisos no celular ──
const P256 = "B" + "A".repeat(86);
const AUTH = "abcdefghijklmnopqrstuv";
await as(db, A, "select public.push_subscribe($1, $2, $3)", ["https://push.exemplo.com/abc", P256, AUTH]);
ok((await one(A, "select public.push_my_devices() r")).length === 1, "aparelho cadastrado para avisos");
ok((await one(B, "select public.push_my_devices() r")).length === 0, "uma conta não vê os aparelhos da outra");
ok(/check/.test((await err(as(db, A, "select public.push_subscribe($1, $2, $3)", ["http://inseguro.com/x", P256, AUTH]))) ?? ""), "endereço de push só https");
ok((await one(null, "select public.push_claim($1, $2) r", [connA.id, TOKEN_A])) === null, "sem venda paga nova, nenhum aparelho é entregue");
await hook(connA.id, TOKEN_A, "PAYMENT_CREATED", { id: "pay_a3", status: "PENDING", value: 250, billingType: "PIX", description: "Hospedagem" });
ok((await one(null, "select public.push_claim($1, $2) r", [connA.id, TOKEN_A])) === null, "cobrança criada (não paga) não avisa");
await hook(connA.id, TOKEN_A, "PAYMENT_RECEIVED", { id: "pay_a3", status: "RECEIVED", value: 250, netValue: 248, paymentDate: today, billingType: "PIX" });
ok((await one(null, "select public.push_claim($1, $2) r", [connA.id, "tok_errado_0123456789abcdefghijklmn"])) === null, "token errado não pega nada");
const claim = await one(null, "select public.push_claim($1, $2) r", [connA.id, TOKEN_A]);
ok(claim && claim.messages.length === 1 && claim.messages[0].title === "Pagamento recebido" && claim.messages[0].body.includes("R$ 250,00") && claim.messages[0].body.includes("Hospedagem"), "venda paga vira aviso com valor e descrição: " + claim?.messages?.[0]?.body);
ok(claim.devices.length === 1 && claim.devices[0].endpoint === "https://push.exemplo.com/abc", "aviso vai para os aparelhos da conta");
ok((await one(null, "select public.push_claim($1, $2) r", [connA.id, TOKEN_A])) === null, "aviso é entregue uma vez só");
await one(A, "select public.pay_manual_add($1) r", [JSON.stringify({ description: "Dinheiro", value_cents: 1000 })]);
ok((await one(null, "select public.push_claim($1, $2) r", [connA.id, TOKEN_A])) === null, "venda lançada à mão não avisa (você mesmo lançou)");
await one(null, "select public.push_forget($1, $2, $3) r", [connA.id, TOKEN_A, "https://push.exemplo.com/abc"]);
ok((await one(A, "select public.push_my_devices() r")).length === 0, "aparelho expirado é esquecido");
ok(/permission denied/.test(await err(as(db, A, "select * from public.push_subscriptions"))), "tabela de aparelhos não é legível direto");
ok(/permission denied/.test(await err(as(db, A, "select * from public.push_outbox"))), "fila de avisos não é legível direto");

// ── limites novos ──
for (let i = 0; i < 10; i++) await one(A, "select public.pay_rate('summary') r");
ok((await one(A, "select public.pay_rate('summary') r")) === false, "resumo por IA: até 10 por dia");
ok((await one(A, "select public.pay_rate('push_test') r")) === true, "teste do aviso tem limite próprio");

console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
