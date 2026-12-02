// Cobranças com o Asaas da pessoa: plano, conexão sem segredo aberto, webhook com token, totais e privacidade.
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
const A = { id: "aaaaaaaa-0000-4000-8000-000000000041", email: "ana@teste.com" }; // Builder
const B = { id: "bbbbbbbb-0000-4000-8000-000000000042", email: "bia@teste.com" }; // Forge
const C = { id: "cccccccc-0000-4000-8000-000000000043", email: "caio@teste.com" }; // sem plano
for (const u of [A, B, C]) await db.query("insert into auth.users (id, email) values ($1, $2)", [u.id, u.email]);
await db.query("insert into public.subscriptions (user_id, plan, status) values ($1, 'builder', 'active'), ($2, 'forge', 'active')", [A.id, B.id]);
const site = (await db.query("insert into public.sites (owner_id, name, doc) values ($1, 'Lume Pizzaria', '{}') returning id", [A.id])).rows[0].id;
const siteB = (await db.query("insert into public.sites (owner_id, name, doc) values ($1, 'Outro', '{}') returning id", [B.id])).rows[0].id;

const sha = (t) => createHash("sha256").update(t).digest("hex");
const TOKEN_A = "tok_conexao_ana_0123456789abcdefghij";
const one = (u, sql, params) => as(db, u, sql, params).then((r) => r[0].r);
const connect = (u, token, hint = "ab12") =>
  one(u, "select public.pay_connect($1, $2, 'sandbox', 'Ana Sites', $3, $4, true) r", ["v1.cifra-da-chave-xxxxxxxx", hint, "v1.cifra-do-token-xxxxxxxx", sha(token)]);
const overview = (u) => one(u, "select public.pay_overview() r");
const hook = (conn, token, event, data) => one(null, "select public.pay_webhook($1, $2, $3, $4) r", [conn, token, event, JSON.stringify(data)]);
const save = (u, p) => one(u, "select public.pay_charge_save($1) r", [JSON.stringify(p)]);
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

// ── acesso direto fechado ──
ok(/permission denied/.test(await err(as(db, A, "select * from public.pay_connections"))), "navegador não lê as conexões direto");
ok(/permission denied/.test(await err(as(db, A, "select * from public.pay_charges"))), "navegador não lê as cobranças direto");
ok(/permission denied/.test(await err(as(db, A, "select public.pay_totals($1)", [B.id]))), "totais de outra pessoa não são chamáveis");
ok(/permission denied/.test(await err(as(db, null, "select public.pay_overview()"))), "visitante sem login não vê cobranças");
ok(/permission denied/.test(await err(as(db, null, "select public.pay_connect('x','x','sandbox','x','x','x',true)"))), "visitante não conecta");

// ── plano ──
ok((await overview(C)) === null && (await one(C, "select public.pay_summary() r")) === null, "sem plano: nada de cobranças");
ok(/plan_required/.test(await err(connect(C, "tok_qualquer_0123456789abcdefghijkl"))), "sem plano: não conecta");

// ── conexão ──
const c1 = await connect(A, TOKEN_A);
ok(c1.id && c1.previous_webhook_id === null, "conecta e devolve o id público da conexão");
await as(db, A, "select public.pay_set_webhook('wh_123')");
const ov1 = await overview(A);
ok(ov1.connection.id === c1.id && ov1.connection.key_hint === "ab12" && ov1.connection.webhook === true && ov1.connection.environment === "sandbox", "tela mostra conexão, final da chave e webhook");
ok(!JSON.stringify(ov1).includes("cifra") && !JSON.stringify(ov1).includes(sha(TOKEN_A)), "tela nunca recebe chave cifrada nem hash do token");
const sec = await one(A, "select public.pay_secret() r");
ok(sec.key_cipher.startsWith("v1.") && sec.webhook_id === "wh_123", "servidor pega a cifra da própria conexão");
ok((await one(B, "select public.pay_secret() r")) === null, "outra pessoa não pega a cifra de ninguém");
ok(ov1.sites.length === 1 && ov1.sites[0].name === "Lume Pizzaria", "sites da própria pessoa para vincular a cobrança");

// trocar a chave mantém o id e devolve o webhook antigo para apagar
const TOKEN_A2 = "tok_conexao_ana_novo_0123456789abcdefgh";
const c2 = await connect(A, TOKEN_A2, "cd34");
ok(c2.id === c1.id && c2.previous_webhook_id === "wh_123" && (await overview(A)).connection.webhook === false, "trocar a chave mantém o endereço e pede um webhook novo");
await as(db, A, "select public.pay_set_webhook('wh_456')");

// ── cobrança criada na FORGE ──
ok(/not_connected/.test(await err(save(B, { kind: "payment", asaas_id: "pay_b1", billing_type: "PIX", value_cents: 1000 }))), "sem conexão: não guarda cobrança");
const p1 = await save(A, {
  kind: "payment", asaas_id: "pay_001", customer_name: "Marta Souza", customer_phone: "11988887777", description: "Site Lume",
  billing_type: "PIX", value_cents: 120000, due_date: today, status: "PENDING", invoice_url: "https://sandbox.asaas.com/i/001", site_id: site,
});
ok(typeof p1 === "string", "cobrança guardada");
await save(A, { kind: "payment", asaas_id: "pay_002", customer_name: "João", billing_type: "CREDIT_CARD", value_cents: 5000, due_date: today, site_id: siteB });
let ov = await overview(A);
const p2 = ov.charges.find((c) => c.asaas_id === "pay_002");
ok(p2.site_id === null, "não vincula cobrança a site de outra pessoa");
ok(ov.charges.find((c) => c.asaas_id === "pay_001").site_name === "Lume Pizzaria", "cobrança mostra o site vinculado");
ok(/violates check constraint|invalid input/.test(await err(save(A, { kind: "payment", asaas_id: "pay 003", billing_type: "PIX", value_cents: 100 }))), "id do Asaas validado");
ok(/violates check constraint/.test(await err(save(A, { kind: "payment", asaas_id: "pay_004", billing_type: "PIX", value_cents: 0 }))), "valor precisa ser maior que zero");
ok(ov.totals.pending === 125000 && ov.totals.received_month === 0, "a receber soma as pendentes");

// ── webhook ──
ok((await hook(c1.id, TOKEN_A, "PAYMENT_RECEIVED", { id: "pay_001", status: "RECEIVED", value: 1200 })) === false, "token antigo (antes da troca) não vale mais");
ok((await hook(c1.id, "tok_errado_0123456789abcdefghijklmn", "PAYMENT_RECEIVED", { id: "pay_001" })) === false, "token errado é recusado");
ok((await hook("00000000-0000-4000-8000-000000000000", TOKEN_A2, "PAYMENT_RECEIVED", { id: "pay_001" })) === false, "conexão errada é recusada");
ok((await hook(c1.id, TOKEN_A2, "PAYMENT_RECEIVED", { id: "pay_001", status: "RECEIVED", value: 1200, netValue: 1198.01, paymentDate: today, invoiceUrl: "https://sandbox.asaas.com/i/001" })) === true, "aviso com o token certo é aceito");
ov = await overview(A);
const paid = ov.charges.find((c) => c.asaas_id === "pay_001");
ok(paid.status === "RECEIVED" && paid.net_cents === 119801 && paid.paid_on === today && paid.customer_name === "Marta Souza", "pagamento recebido: situação, líquido e data, mantendo o cliente");
ok(ov.totals.received_month === 120000 && ov.totals.received_month_net === 119801 && ov.totals.pending === 5000, "totais do mês: bruto, líquido e o que falta receber");
ok(ov.months.length === 12 && ov.months.at(-1).received === 120000 && ov.months.at(-1).month === today.slice(0, 7), "gráfico: 12 meses, recebido no mês atual");
ok(ov.months.at(-1).received_net === 119801 && ov.months.at(-1).count === 1, "mês traz o líquido e quantas vendas");
ok(ov.upcoming.length === 1 && ov.upcoming[0].asaas_id === "pay_002" && ov.upcoming_total === 5000, "próximos 30 dias: só o que ainda vai vencer");
ok(ov.connection.webhook_last_at !== null, "último aviso recebido aparece na tela");
await hook(c1.id, TOKEN_A2, "PAYMENT_OVERDUE", { id: "pay_002", status: "OVERDUE", value: 50 });
ov = await overview(A);
ok(ov.totals.overdue === 5000 && ov.months.at(-1).overdue === 5000, "vencida entra no total e no gráfico");
ok(ov.late.length === 1 && ov.late[0].customer_name === "João" && ov.upcoming.length === 0, "atrasada sai dos próximos e entra nas atrasadas (para o lembrete)");
await hook(c1.id, TOKEN_A2, "PAYMENT_DELETED", { id: "pay_002", status: "OVERDUE", deleted: true, value: 50 });
ok((await overview(A)).charges.find((c) => c.asaas_id === "pay_002").status === "DELETED" && (await overview(A)).totals.overdue === 0, "cobrança apagada sai dos totais");

// assinatura criada na FORGE e as cobranças que o Asaas gera todo mês
await save(A, { kind: "subscription", asaas_id: "sub_100", customer_name: "Pedro Lima", customer_phone: "21977776666", description: "Hospedagem mensal", billing_type: "PIX", value_cents: 4900, due_date: today, status: "ACTIVE", site_id: site });
ov = await overview(A);
ok(ov.totals.mrr === 4900 && ov.totals.active_subscriptions === 1, "assinatura ativa entra na receita mensal");
await hook(c1.id, TOKEN_A2, "PAYMENT_CREATED", { id: "pay_sub_1", subscription: "sub_100", status: "PENDING", value: 49, billingType: "PIX", dueDate: today, invoiceUrl: "https://sandbox.asaas.com/i/s1" });
ov = await overview(A);
const gen = ov.charges.find((c) => c.asaas_id === "pay_sub_1");
ok(gen && gen.origin === "forge" && gen.customer_name === "Pedro Lima" && gen.description === "Hospedagem mensal" && gen.site_id === site && gen.subscription_ref === "sub_100", "cobrança do mês herda cliente, descrição e site da assinatura");
await hook(c1.id, TOKEN_A2, "SUBSCRIPTION_DELETED", { id: "sub_100", status: "ACTIVE", deleted: true, value: 49 });
ok((await overview(A)).totals.mrr === 0, "assinatura cancelada sai da receita mensal");

// cobrança feita direto no Asaas também aparece (sem nome do cliente)
await hook(c1.id, TOKEN_A2, "PAYMENT_RECEIVED", { id: "pay_fora", status: "RECEIVED", value: 300, netValue: 299, billingType: "BOLETO", paymentDate: today, description: "Venda no balcão" });
const ext = (await overview(A)).charges.find((c) => c.asaas_id === "pay_fora");
ok(ext.origin === "asaas" && ext.customer_name === null && ext.description === "Venda no balcão", "venda feita direto no Asaas entra no gráfico");

// avisos estranhos não derrubam o webhook nem gravam lixo
ok((await hook(c1.id, TOKEN_A2, "PAYMENT_RECEIVED", { id: "x y", status: "RECEIVED", value: 10 })) === true, "id estranho é ignorado");
ok((await hook(c1.id, TOKEN_A2, "PAYMENT_RECEIVED", { id: "pay_data", status: "RECEIVED", value: 10, paymentDate: "ontem" })) === true, "data estranha é ignorada sem erro");
ok((await hook(c1.id, TOKEN_A2, "PAYMENT_CREATED", { id: "pay_neg", status: "PENDING", value: 10, netValue: -5 })) === true, "líquido negativo é ignorado sem erro");
ok((await hook(c1.id, TOKEN_A2, "ACCOUNT_STATUS_UPDATED", { id: "acc_1" })) === true, "evento que não interessa é aceito e ignorado");
ok(!(await overview(A)).charges.some((c) => ["pay_data", "pay_neg"].includes(c.asaas_id)), "nada estranho foi gravado");

// ── conferência ao abrir a tela ──
const n = await one(A, "select public.pay_charge_sync($1) r", [JSON.stringify([{ asaas_id: "pay_sub_1", status: "RECEIVED", net_cents: 4851, paid_on: today }, { asaas_id: "nao_existe", status: "RECEIVED" }, { asaas_id: "pay_001", status: "ruim" }])]);
ok(n === 1 && (await overview(A)).charges.find((c) => c.asaas_id === "pay_sub_1").status === "RECEIVED", "conferência atualiza só cobranças da pessoa e com situação válida");
ok((await one(B, "select public.pay_charge_sync($1) r", [JSON.stringify([{ asaas_id: "pay_001", status: "REFUNDED" }])])) === 0, "uma pessoa não mexe nas cobranças de outra");

// ── outra pessoa não vê nada ──
await connect(B, "tok_conexao_bia_0123456789abcdefghijk");
ok((await overview(B)).charges.length === 0, "cada um vê só as próprias cobranças");

// ── limite de pedidos ao Asaas ──
const rate = (u, a) => one(u, "select public.pay_rate($1) r", [a]);
let okCount = 0;
for (let i = 0; i < 11; i++) if (await rate(B, "connect")) okCount++;
ok(okCount === 10 && (await rate(B, "charge")) === true, "limite: 10 conexões por hora (cobranças contam à parte)");
ok(/permission denied/.test(await err(as(db, null, "select public.pay_rate('charge')"))), "visitante não usa o limite");

// ── desconectar apaga chave e histórico ──
await as(db, A, "select public.pay_disconnect()");
const after = await overview(A);
ok(after.connection === null && after.charges.length === 0 && after.totals.mrr === 0, "desconectar apaga a chave e o histórico");
ok((await hook(c1.id, TOKEN_A2, "PAYMENT_RECEIVED", { id: "pay_001", status: "RECEIVED", value: 1 })) === false, "depois de desconectar, o webhook não vale mais");
ok((await db.query("select count(*)::int n from public.pay_charges where user_id = $1", [A.id])).rows[0].n === 0, "nada fica guardado no banco");

console.log(`\n${pass} passaram, ${fail} falharam`);
if (fail) process.exit(1);
