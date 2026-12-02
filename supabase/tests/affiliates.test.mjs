import { as, createDb } from "./harness.mjs";

let pass = 0;
let fail = 0;
const ok = (c, m) => {
  if (c) pass++;
  else fail++;
  console.log((c ? "PASS " : "FAIL ") + m);
};
const err = async (p) => {
  try {
    await p;
    return null;
  } catch (e) {
    return e.message;
  }
};

const db = await createDb();
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
let seq = 0;
const newUser = async (email, hoursAgo = 0) => {
  const u = { id: uuid(++seq), email };
  await db.query("insert into auth.users (id, email, created_at) values ($1, $2, now() - make_interval(hours => $3))", [u.id, email, hoursAgo]);
  return u;
};
const fresh = (u) => ({ ...u, amr: [{ method: "otp", timestamp: Math.floor(Date.now() / 1000) }] });

const A = await newUser("joao@teste.com");
const B = await newUser("maria@teste.com");
const now = () => Math.floor(Date.now() / 1000);
// admin com o código do app autenticador (TOTP) confirmado agora
const D = { ...(await newUser("dani@teste.com")), aal: "aal2", amr: [{ method: "totp", timestamp: now() }, { method: "otp", timestamp: now() - 60 }] };
const D1 = { ...D, aal: "aal1", amr: [{ method: "otp", timestamp: now() }] };
await db.query("insert into public.admins (user_id) values ($1)", [D.id]);

// ── origem de toda conta ──
ok((await db.query("select topic from public.account_origins where user_id = $1", [A.id])).rows[0]?.topic === "dono", "conta nova fica marcada como \"dono\" automaticamente");

// ── cadastro do afiliado ──
const TERMS = (await db.query("select public.affiliate_terms_version() v")).rows[0].v;
const ALL = ["nome_titular", "pix_correto", "rede_social", "regras"];
const reg = (u, o = {}) =>
  as(db, u, "select public.affiliate_register($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)", [
    o.code ?? "joao",
    o.name ?? "João da Silva",
    o.phone ?? "5519999990000",
    o.email ?? "joao@teste.com",
    o.pixType ?? "cpf",
    o.pix ?? "52998224725",
    o.network ?? "instagram",
    o.social ?? "https://instagram.com/joao",
    o.terms ?? TERMS,
    o.conf ?? ALL,
  ]);
// ── tópico do link conferido na hora (cadastro em etapas) ──
const codeStatus = async (u, c) => (await as(db, u, "select public.affiliate_code_status($1) s", [c]))[0].s;
ok((await codeStatus(A, "joao")) === "free", "tópico livre aparece como livre");
ok((await codeStatus(A, "dono")) === "reserved", "tópico reservado aparece como reservado");
ok((await codeStatus(A, "a")) === "invalid" && (await codeStatus(A, "ab--cd")) === "invalid" && (await codeStatus(A, "-ab")) === "invalid", "formato inválido não consulta a tabela");
ok((await codeStatus(A, "  JOAO ")) === "free", "maiúsculas e espaços são normalizados");
ok(/permission denied/.test(await err(as(db, null, "select public.affiliate_code_status('joao')"))), "sem login não confere tópico");

ok(/invalid_name/.test(await err(reg(A, { name: "João" }))), "nome completo obrigatório (nome e sobrenome)");
ok(/invalid_pix/.test(await err(reg(A, { pix: "12345678900" }))), "CPF inválido é recusado (dígito verificador)");
ok(/invalid_pix/.test(await err(reg(A, { pixType: "phone", pix: "19999990000" }))), "telefone PIX precisa do +55");
ok(/invalid_pix/.test(await err(reg(A, { pixType: "random", pix: "abc" }))), "chave aleatória fora do formato é recusada");
ok(/invalid_social/.test(await err(reg(A, { social: "https://site-falso.com/joao" }))), "link não bate com a rede social escolhida");
ok(/confirmations_required/.test(await err(reg(A, { conf: ["pix_correto", "rede_social", "regras"] }))), "sem confirmar que o nome é igual ao do titular, não cadastra");
ok(/terms_outdated/.test(await err(reg(A, { terms: "2020-01-01" }))), "termos desatualizados são recusados");
ok(/invalid_code/.test(await err(reg(A, { code: "dono" }))), "tópico reservado (dono) é recusado");
await reg(A);
ok(/already_affiliate/.test(await err(reg(A, { code: "outro" }))), "não cadastra duas vezes");
ok((await codeStatus(B, "joao")) === "taken", "tópico já cadastrado aparece como em uso");
{
  const L = await newUser("limite@teste.com");
  await db.query("insert into public.rate_limits (user_id, bucket, window_start, hits) values ($1, 'affiliate_code_check', now(), 120)", [L.id]);
  ok(/rate_limited/.test(await err(codeStatus(L, "qualquer"))), "conferir tópico tem limite de 120 por hora");
  ok((await codeStatus(L, "dono")) === "reserved", "formato e reservados respondem mesmo no limite (não consultam a tabela)");
}
ok(/code_taken/.test(await err(reg(B, { code: "joao", email: "maria@teste.com" }))), "tópico já usado é recusado");
await reg(B, { code: "maria", name: "Maria Souza", email: "maria@teste.com", pixType: "email", pix: "maria@teste.com", network: "tiktok", social: "https://www.tiktok.com/@maria" });

// ── atribuição pelo link ──
const R = [];
for (let i = 1; i <= 12; i++) R.push(await newUser(`cliente${i}@teste.com`));
ok((await as(db, R[0], "select public.attribute_account('joao') r"))[0].r === true, "conta nova criada pelo link fica no tópico do afiliado");
ok((await db.query("select topic, affiliate_id from public.account_origins where user_id = $1", [R[0].id])).rows[0].topic === "joao", "origem gravada com o tópico");
ok((await as(db, R[0], "select public.attribute_account('maria') r"))[0].r === false, "conta já atribuída não troca de afiliado");
const old = await newUser("antigo@teste.com", 3);
ok((await as(db, old, "select public.attribute_account('joao') r"))[0].r === false, "conta antiga (mais de 2 h) não pode ser puxada para um link");
ok((await as(db, A, "select public.attribute_account('joao') r"))[0].r === false, "afiliado não indica a si mesmo");
ok((await as(db, R[1], "select public.attribute_account('nao-existe') r"))[0].r === false, "tópico inexistente é ignorado");
for (const u of R.slice(1)) await as(db, u, "select public.attribute_account('joao')");

// ── pagamentos e comissões em degraus ──
// (custos zerados: lucro = líquido; o cálculo com custos é testado no fim)
await db.query(`update public.affiliate_costs set plan_costs = '{"builder": 0, "forge": 0}', fixed_items = '[]'`);
const pay = async (u, id, net, plan = "builder", daysAgo = 25) => {
  await db.query("insert into public.subscriptions (user_id, plan, status) values ($1, $2, 'active') on conflict (user_id) do update set status = 'active'", [u.id, plan]);
  await db.query("insert into public.payments (id, user_id, plan, gross_cents, net_cents, status, paid_at) values ($1, $2, $3, $4, $4, 'received', now() - make_interval(days => $5))", [id, u.id, plan, net, daysAgo]);
  return (await db.query("select rate, amount_cents, available_at - (select paid_at from public.payments where id = $1) as hold from public.affiliate_commissions where payment_id = $1 and kind = 'commission'", [id])).rows[0];
};
const c1 = await pay(R[0], "pay_1", 3333);
ok(c1.rate === 30 && c1.amount_cents === 999, "1ª assinatura: 30%, arredondado para baixo (R$ 33,33 → R$ 9,99)");
ok(c1.hold === "7 days", "comissão só fica disponível 7 dias depois do pagamento (garantia)");
await pay(R[1], "pay_2", 5000);
const c3 = await pay(R[2], "pay_3", 5000, "forge");
ok(c3.rate === 40 && c3.amount_cents === 2000, "3ª assinatura ativa: 40%");
for (let i = 3; i < 9; i++) await pay(R[i], `pay_${i + 1}`, 5000);
const c10 = await pay(R[9], "pay_10", 10000, "forge");
ok(c10.rate === 50 && c10.amount_cents === 5000, "10ª assinatura ativa: 50%");
const before = (await db.query("select rate from public.affiliate_commissions where payment_id = 'pay_1'")).rows[0].rate;
ok(before === 30, "taxa fica gravada: subir de degrau não muda comissões antigas");
await db.query("insert into public.payments (id, user_id, plan, gross_cents, net_cents, status, paid_at) values ('pay_1', $1, 'builder', 1, 1, 'received', now())", [R[0].id]).catch(() => {});
ok((await db.query("select count(*)::int n from public.affiliate_commissions where payment_id = 'pay_1'")).rows[0].n === 1, "mesmo pagamento não gera comissão duas vezes");

// estorno
await db.query("update public.payments set status = 'refunded' where id = 'pay_2'");
const rev = (await db.query("select amount_cents from public.affiliate_commissions where payment_id = 'pay_2' and kind = 'reversal'")).rows[0];
ok(rev && rev.amount_cents === -1500, "reembolso gera estorno da comissão (R$ -15,00)");

// sem comissão para si mesmo e para banido
await db.query("update public.account_origins set affiliate_id = $1, topic = 'joao' where user_id = $1", [A.id]);
await pay(A, "pay_self", 5000);
ok((await db.query("select count(*)::int n from public.affiliate_commissions where payment_id = 'pay_self'")).rows[0].n === 0, "pagamento do próprio afiliado não gera comissão");
await db.query("update public.account_origins set affiliate_id = null, topic = 'dono' where user_id = $1", [A.id]);
await as(db, R[10], "select 1"); // já atribuído à joao
await db.query("update public.affiliates set status = 'banned' where code = 'maria'");
const RM = await newUser("cliente-maria@teste.com");
await db.query("update public.affiliates set status = 'active' where code = 'maria'");
await as(db, RM, "select public.attribute_account('maria')");
await db.query("update public.affiliates set status = 'banned' where code = 'maria'");
await pay(RM, "pay_maria", 5000);
ok((await db.query("select count(*)::int n from public.affiliate_commissions where payment_id = 'pay_maria'")).rows[0].n === 0, "afiliado banido não gera novas comissões");

// ── painel do afiliado ──
const dash = (await as(db, A, "select public.affiliate_dashboard() d"))[0].d;
ok(dash.code === "joao" && dash.pix_masked.includes("•") && !dash.pix_masked.includes("52998224725"), "painel mostra a chave PIX mascarada");
ok(dash.summary.signups.total === 12 && dash.summary.signups.today === 12, "painel conta os cadastros gerados (hoje e total)");
ok(dash.summary.subscriptions.builder.active === 8 && dash.summary.subscriptions.forge.active === 2, "painel separa Builder e Forge ativos (8 + 2)");
ok(dash.summary.rate === 50 && dash.summary.active_referred === 10, "painel mostra o degrau atual (10 ativos → 50%)");
const expectedDue = 999 + 1500 - 1500 + 2000 + 6 * 2000 + 5000;
ok(dash.summary.due_cents === expectedDue, `valor do próximo repasse correto (R$ ${(expectedDue / 100).toFixed(2)})`);
ok((await as(db, R[0], "select public.affiliate_dashboard() d"))[0].d === null, "quem não é afiliado não tem painel");
await db.query("update public.subscriptions set status = 'canceled' where user_id = $1", [R[0].id]);
const dash2 = (await as(db, A, "select public.affiliate_dashboard() d"))[0].d;
ok(dash2.summary.subscriptions.builder.canceled === 1 && dash2.summary.rate === 40, "cancelamento aparece e o degrau cai para 40% (9 ativos)");

// ── admin: 2 fatores e repasse ──
const next = (await db.query("select public.next_payout_date()::text d")).rows[0].d;
const cur = (await db.query("select public.current_payout_date()::text d")).rows[0].d;
const today = (await db.query("select public.sp_date()::text d")).rows[0].d;
ok(cur <= today && next >= today && /-(01|15)$/.test(cur) && /-(01|15)$/.test(next), "repasse atual (já venceu) e próximo são dias 1 ou 15");
const stale = { ...D, amr: [{ method: "totp", timestamp: now() - 13 * 3600 }] };
ok(/mfa_required/.test(await err(as(db, stale, "select public.admin_affiliates()"))), "código de 2 fatores com mais de 12 horas não vale");
ok(/mfa_required/.test(await err(as(db, { ...D, amr: [{ method: "otp", timestamp: now() }] }, "select public.admin_affiliates()"))), "aal2 sem TOTP não vale");
const ctx1 = (await as(db, D1, "select public.account_context() c"))[0].c;
const ctx2 = (await as(db, D, "select public.account_context() c"))[0].c;
ok(ctx1.is_admin === true && ctx1.admin_verified === false && ctx2.admin_verified === true, "contexto separa admin na lista e admin verificado");
ok((await as(db, D1, "select public.prospect_quota() q"))[0].q === 0 && (await as(db, D, "select public.prospect_quota() q"))[0].q === 300, "cota de admin só com 2 fatores");
const tries = [];
for (let i = 0; i < 6; i++) tries.push((await as(db, D1, "select public.admin_mfa_attempt() ok"))[0].ok);
ok(tries.slice(0, 5).every(Boolean) && tries[5] === false, "no máximo 5 tentativas de código a cada 15 minutos");
ok(/forbidden/.test(await err(as(db, A, "select public.admin_mfa_attempt()"))), "quem não é admin não usa o limite de tentativas");
ok(/mfa_required/.test(await err(as(db, D1, "select public.admin_affiliates()"))), "admin sem 2 fatores não vê afiliados");
ok(/mfa_required/.test(await err(as(db, D1, "select public.admin_overview()"))), "admin sem 2 fatores não vê o panorama");
ok(/forbidden/.test(await err(as(db, A, "select public.admin_affiliates()"))), "usuário comum não acessa o admin");
const list = (await as(db, D, "select public.admin_affiliates() l"))[0].l;
const row = list.affiliates.find((a) => a.code === "joao");
ok(list.period === cur && list.next_period === next && row.due_cents === expectedDue && row.payout === null, "admin vê o valor a pagar no repasse atual");
ok(row.pix_key === "52998224725" && row.revenue_cents > 0, "lista traz a chave PIX para copiar e a receita gerada");
ok(row.phone === "5519999990000" && row.email === "joao@teste.com", "admin vê telefone e e-mail para contato");
const detail = (await as(db, D, "select public.admin_affiliate_detail($1) d", [A.id]))[0].d;
ok(detail.pix_key === "52998224725" && detail.commissions.length > 0, "detalhe mostra a chave PIX completa e as comissões");
ok(/invalid_period/.test(await err(as(db, D, "select public.admin_mark_payout($1, '2026-01-10', 1)", [A.id]))), "repasse só nos dias 1 e 15");
if (next > today) ok(/invalid_period/.test(await err(as(db, D, "select public.admin_mark_payout($1, $2::date, $3)", [A.id, next, expectedDue]))), "não marca como pago antes do dia do repasse");
ok(/affiliate_blocked/.test(await err(as(db, D, "select public.admin_mark_payout($1, $2::date, 1)", [B.id, cur]))), "afiliado banido não recebe repasse");
ok(/amount_changed/.test(await err(as(db, D, "select public.admin_mark_payout($1, $2::date, $3)", [A.id, cur, expectedDue + 1]))), "valor diferente do que estava na tela é recusado");
ok(/mfa_required/.test(await err(as(db, stale, "select public.admin_mark_payout($1, $2::date, $3)", [A.id, cur, expectedDue]))), "marcar como pago exige 2 fatores recentes");
const marked = (await as(db, D, "select public.admin_mark_payout($1, $2::date, $3) r", [A.id, cur, expectedDue]))[0].r;
ok(marked.amount_cents === expectedDue, "marcar como pago grava exatamente o valor calculado");
ok(/already_paid/.test(await err(as(db, D, "select public.admin_mark_payout($1, $2::date, $3)", [A.id, cur, expectedDue]))), "não paga o mesmo repasse duas vezes");
const snap = (await db.query("select pix_key, affiliate_name from public.affiliate_payouts where id = $1", [marked.id])).rows[0];
ok(snap.pix_key === "52998224725" && snap.affiliate_name === "João da Silva", "repasse guarda nome e chave PIX usados no pagamento");
ok((await as(db, A, "select public.affiliate_dashboard() d"))[0].d.summary.paid_cents === expectedDue, "afiliado vê o valor pago");

// estorno depois de pago: desconta no próximo
await db.query("update public.payments set status = 'chargeback' where id = 'pay_3'");
const after = (await as(db, A, "select public.affiliate_dashboard() d"))[0].d.summary;
ok(after.due_cents + after.pending_cents === -2000, "contestação depois do pagamento fica negativa para descontar no próximo repasse");
await as(db, D, "select public.admin_unmark_payout($1)", [marked.id]);
ok((await db.query("select count(*)::int n from public.affiliate_commissions where payout_id is not null")).rows[0].n === 0, "desfazer o pago devolve as comissões para o repasse");
ok((await db.query("select count(*)::int n from public.affiliate_events where action in ('payout_marked', 'payout_unmarked')")).rows[0].n === 2, "marcar e desmarcar ficam registrados na auditoria");

// ── alterar dados de pagamento exige login recente ──
const upd = (u) =>
  as(db, u, "select public.affiliate_update($1, $2, $3, $4, $5, $6, $7, $8)", [
    "João da Silva Santos", "5519988887777", "joao@teste.com", "random", "123e4567-e89b-42d3-a456-426614174000",
    "instagram", "https://instagram.com/joao", ["nome_titular", "pix_correto", "rede_social"],
  ]);
ok(/reauthentication_required/.test(await err(upd(A))), "trocar a chave PIX exige confirmar o login por código");
await upd(fresh(A));
const ev = (await db.query("select detail from public.affiliate_events where action = 'profile_updated'")).rows[0];
ok(ev?.detail.pix_changed === true, "troca de chave PIX fica registrada");

// reembolso ainda na carência: estorno vence junto com a comissão (não mexe no repasse atual)
const dueBefore = (await as(db, A, "select public.affiliate_dashboard() d"))[0].d.summary.due_cents;
await pay(R[1], "pay_hold", 5000, "builder", 2);
await db.query("update public.payments set status = 'refunded' where id = 'pay_hold'");
const hold = (await db.query("select kind, available_at from public.affiliate_commissions where payment_id = 'pay_hold' order by kind")).rows;
ok(hold.length === 2 && +hold[0].available_at === +hold[1].available_at, "estorno na carência fica disponível junto com a comissão");
const sAfter = (await as(db, A, "select public.affiliate_dashboard() d"))[0].d.summary;
ok(sAfter.due_cents === dueBefore, "reembolso na carência não desconta do repasse atual");
const e = sAfter.earnings;
const total = (await db.query("select sum(amount_cents)::int s from public.affiliate_commissions where affiliate_id = $1", [A.id])).rows[0].s;
ok(e.today === 0 && e.week === 0 && e.month === total && e.total === total, "ganhos por período contam pela data do pagamento; estorno anula no mesmo período");

// ── comissão sobre o lucro: líquido − custo do plano − parte dos custos fixos ──
const costs = (await as(db, D, "select public.admin_set_affiliate_costs($1, $2) c", [
  { builder: 3000, forge: 8000 },
  [{ name: "Supabase Pro", cents: 15000 }, { name: "Claude", cents: 11000 }, { name: "Cloudflare Workers", cents: 3000 }, { name: "TomTom", cents: 15000 }],
]))[0].c;
ok(costs.fixed_total === 44000 && costs.plan_costs.builder === 3000 && costs.plan_costs.forge === 8000, "admin grava os custos (R$ 440 fixos, R$ 30 Builder, R$ 80 Forge)");
ok((await db.query("select count(*)::int n from public.affiliate_events where action = 'costs_updated' and actor = $1", [D.id])).rows[0].n === 1, "mudança de custos fica registrada com quem mudou");
const oldC1 = (await db.query("select amount_cents from public.affiliate_commissions where payment_id = 'pay_1' and kind = 'commission'")).rows[0].amount_cents;
ok(oldC1 === 999, "mudar os custos não altera comissões já registradas");
ok(/forbidden/.test(await err(as(db, A, "select public.admin_set_affiliate_costs($1, $2)", [{ builder: 0, forge: 0 }, []]))), "só admin muda os custos");
ok(/mfa_required/.test(await err(as(db, D1, "select public.admin_set_affiliate_costs($1, $2)", [{ builder: 0, forge: 0 }, []]))), "mudar os custos exige os 2 fatores");
ok(/invalid_costs/.test(await err(as(db, D, "select public.admin_set_affiliate_costs($1, $2)", [{ builder: -1, forge: 0 }, []]))), "custo negativo é recusado");
ok(/invalid_costs/.test(await err(as(db, D, "select public.admin_set_affiliate_costs($1, $2)", [{ builder: 0, forge: 0 }, [{ name: "", cents: 10 }]]))), "custo fixo sem nome é recusado");
ok(/permission denied/.test(await err(as(db, A, "select * from public.affiliate_costs"))), "tabela de custos não é legível direto");

const payNow = async (u, id, net, plan) => {
  await db.query("insert into public.subscriptions (user_id, plan, status) values ($1, $2, 'active') on conflict (user_id) do update set status = 'active', plan = $2", [u.id, plan]);
  await db.query("insert into public.payments (id, user_id, plan, gross_cents, net_cents, status, paid_at) values ($1, $2, $3, $4, $4, 'received', now())", [id, u.id, plan, net]);
  return (await db.query("select rate, base_cents, amount_cents, net_cents, plan_cost_cents, fixed_share_cents from public.affiliate_commissions where payment_id = $1 and kind = 'commission'", [id])).rows[0];
};
const payers = async () => (await db.query("select count(distinct user_id)::int n from public.payments where status = 'received' and paid_at > now() - interval '31 days'")).rows[0].n;
const cp = await payNow(R[10], "pay_profit", 24791, "builder");
const share = Math.ceil(44000 / (await payers()));
const profit = 24791 - 3000 - share;
ok(cp.net_cents === 24791 && cp.plan_cost_cents === 3000 && cp.fixed_share_cents === share, `grava líquido, custo do plano e parte dos custos fixos (R$ 440 ÷ ${await payers()} clientes = ${share} centavos)`);
ok(cp.base_cents === profit && cp.amount_cents === Math.floor((profit * cp.rate) / 100), `comissão = ${cp.rate}% do lucro (${profit} centavos), arredondada para baixo`);
await as(db, D, "select public.admin_set_affiliate_costs($1, $2)", [{ builder: 3000, forge: 50000 }, [{ name: "Supabase Pro", cents: 15000 }]]);
const cz = await payNow(R[11], "pay_loss", 29791, "forge");
ok(cz.base_cents === 0 && cz.amount_cents === 0, "lucro negativo vira comissão zero (o afiliado nunca fica devendo por um pagamento)");
await db.query("update public.payments set status = 'refunded' where id = 'pay_profit'");
const rp = (await db.query("select amount_cents, base_cents, fixed_share_cents from public.affiliate_commissions where payment_id = 'pay_profit' and kind = 'reversal'")).rows[0];
ok(rp && rp.amount_cents === -cp.amount_cents && rp.base_cents === cp.base_cents && rp.fixed_share_cents === cp.fixed_share_cents, "estorno devolve exatamente a comissão sobre o lucro");
const detailC = (await as(db, D, "select public.admin_affiliate_detail($1) d", [A.id]))[0].d.commissions.find((c) => c.kind === "commission" && c.base_cents === profit);
ok(detailC && detailC.net_cents === 24791 && detailC.plan_cost_cents === 3000 && detailC.fixed_share_cents === share, "admin vê líquido, custos e lucro de cada comissão");
const view = (await as(db, D, "select public.admin_affiliate_costs() c"))[0].c;
ok(view.fixed_total === 15000 && view.plan_costs.forge === 50000 && view.payers_31d >= 1, "admin vê os custos atuais e quantos clientes pagaram no mês");

// ── acesso direto bloqueado ──
ok(/permission denied/.test(await err(as(db, A, "select * from public.affiliates"))), "tabela de afiliados não é legível direto");
ok(/permission denied/.test(await err(as(db, A, "select * from public.payments"))), "pagamentos não são legíveis direto");
ok(/permission denied/.test(await err(as(db, A, "select public.record_payment('x', $1, 'forge', 100, 100, 'received', now())", [A.id]))), "navegador não registra pagamento");
ok(/permission denied/.test(await err(as(db, A, "select public.affiliate_summary($1, current_date)", [B.id]))), "não dá para consultar números de outro afiliado");
ok(/forbidden/.test(await err(as(db, A, "select public.admin_affiliate_detail($1)", [B.id]))), "afiliado não vê detalhes de outro");

console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
