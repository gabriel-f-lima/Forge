// Laboratórios: plano, cota diária, devolução quando a IA falha, dono da rodada e progresso.
import { as, createDb } from "./harness.mjs";
import { recipeFile } from "../../src/features/labs/recipes.ts";

let pass = 0, fail = 0;
const ok = (c, m) => {
  if (c) pass++;
  else fail++;
  console.log((c ? "PASS " : "FAIL ") + m);
};
const err = async (p) => { try { await p; return null; } catch (e) { return e.message; } };

const db = await createDb();
const A = { id: "aaaaaaaa-0000-4000-8000-000000000031", email: "ana@teste.com" }; // Builder
const B = { id: "bbbbbbbb-0000-4000-8000-000000000032", email: "bia@teste.com" }; // Forge
const C = { id: "cccccccc-0000-4000-8000-000000000033", email: "caio@teste.com" }; // sem plano
const D = { id: "dddddddd-0000-4000-8000-000000000034", email: "dani@teste.com", aal: "aal2", amr: [{ method: "totp", timestamp: Math.floor(Date.now() / 1000) }] }; // admin
for (const u of [A, B, C, D]) await db.query("insert into auth.users (id, email) values ($1, $2)", [u.id, u.email]);
await db.query("insert into public.subscriptions (user_id, plan, status) values ($1, 'builder', 'active'), ($2, 'forge', 'active')", [A.id, B.id]);
await db.query("insert into public.admins (user_id) values ($1)", [D.id]);

const start = (u, lab, calls, system = "Você é útil.", prompt = "Oi", b = null) =>
  as(db, u, "select public.lab_start($1, $2, $3, $4, $5) r", [lab, calls, system, prompt, b]).then((r) => r[0].r);
const finish = (u, run, okRun, result = [], passed = null) =>
  as(db, u, "select public.lab_finish($1, $2, $3, $4, 100, 50) r", [run, okRun, JSON.stringify(result), passed]).then((r) => r[0].r);
const usage = (u) => as(db, u, "select public.lab_usage() r").then((r) => r[0].r);
const overview = (u) => as(db, u, "select public.lab_overview() r").then((r) => r[0].r);

// ── acesso direto fechado ──
ok(/permission denied/.test(await err(as(db, A, "select * from public.lab_runs"))), "navegador não lê as rodadas direto");
ok(/permission denied/.test(await err(as(db, A, "insert into public.lab_progress (user_id, lab) values ($1, 'x1')", [A.id]))), "navegador não grava progresso direto");
ok(/permission denied/.test(await err(as(db, A, "select public.lab_quota()"))), "cota interna não é chamável");
ok(/permission denied/.test(await err(as(db, null, "select public.lab_usage()"))), "visitante sem login não usa os laboratórios");

// ── plano e cota ──
ok((await usage(C)).limit === 0 && /plan_required/.test(await err(start(C, "playground", 1))), "sem plano: limite 0 e não roda");
ok((await usage(A)).limit === 120 && (await usage(B)).limit === 360 && (await usage(D)).limit === 360, "cota do mês: Builder 120, Forge 360, admin 360");
ok(/invalid_run/.test(await err(start(A, "Lab Ruim", 1))) && /invalid_run/.test(await err(start(A, "playground", 7))), "nome de laboratório e número de chamadas validados");
ok(/too_long/.test(await err(start(A, "playground", 1, "x".repeat(8001)))), "instrução acima de 8.000 caracteres é recusada");

// ── rodada completa ──
const r1 = await start(A, "playground", 2, "Seja breve.", "Explique API", "Seja detalhado.");
ok(r1.usage.used === 2 && r1.usage.limit === 120, "comparação A/B desconta 2 chamadas");
const u1 = await finish(A, r1.run_id, true, [{ label: "A", text: "ok" }, { label: "B", text: "ok" }], null);
ok(u1.used === 2, "rodada concluída mantém o uso");
ok(/not_found/.test(await err(finish(A, r1.run_id, true))), "rodada não fecha duas vezes");
ok(/not_found/.test(await err(finish(B, (await start(A, "playground", 1)).run_id, true))), "ninguém fecha a rodada de outra pessoa");

// ── IA falhou: devolve ──
const before = (await usage(A)).used;
const r2 = await start(A, "playground", 1);
ok((await usage(A)).used === before + 1, "abrir rodada desconta da cota");
await finish(A, r2.run_id, false);
ok((await usage(A)).used === before, "falha da IA devolve a chamada");
ok(/not_found/.test(await err(finish(A, r2.run_id, false))), "devolução acontece uma vez só");

// ── limite do dia ──
await db.query("update public.rate_limits set hits = 119 where user_id = $1 and bucket like 'lab_m:%'", [A.id]);
ok(/limit_reached/.test(await err(start(A, "cardapio-json", 2))), "não passa do limite (119 + 2 > 120)");
const last = await start(A, "cardapio-json", 1);
ok(last.usage.used === 120, "a última chamada do mês ainda entra");

// ── experimento: progresso ──
await finish(A, last.run_id, true, [{ label: "Amostra 1", text: "[]", ok: true }], true);
const ov = await overview(A);
ok(ov.progress["cardapio-json"] && ov.usage.used === 120, "experimento aprovado entra no progresso");
const r3 = await start(B, "classificar-leads", 3);
await finish(B, r3.run_id, true, [{ label: "Amostra 1", ok: false }], false);
ok(!(await overview(B)).progress["classificar-leads"], "experimento reprovado não entra no progresso");
const r4 = await start(B, "playground", 1);
await finish(B, r4.run_id, true, [{ label: "A", text: "oi" }], true);
ok(!(await overview(B)).progress.playground, "playground não conta como experimento");
ok((await overview(A)).runs.length === 2 && (await overview(A)).runs.every((r) => r.lab), "histórico mostra só rodadas concluídas da própria pessoa");
ok(!(await overview(B)).runs.some((r) => r.system === "Seja breve."), "uma pessoa não vê as rodadas de outra");

// ── resultado grande ou malformado ──
const r5 = await start(B, "playground", 1);
ok(/invalid_run/.test(await err(as(db, B, "select public.lab_finish($1, true, $2, null, 1, 1)", [r5.run_id, JSON.stringify({ a: 1 })]))), "resultado precisa ser uma lista");

// ── receitas: o SQL de segurança roda como aparece na tela ──
await db.exec(recipeFile("rls-supabase", "supabase/pedidos.sql"));
await as(db, A, "insert into public.pedidos (cliente, valor) values ('Lume Pizzaria', 1200)");
await as(db, B, "insert into public.pedidos (cliente, valor) values ('Ofício Barbearia', 900)");
const seenA = await as(db, A, "select cliente from public.pedidos");
ok(seenA.length === 1 && seenA[0].cliente === "Lume Pizzaria", "receita RLS: cada pessoa só lê os próprios pedidos");
ok(/row-level security|violates/.test(await err(as(db, A, "insert into public.pedidos (user_id, cliente, valor) values ($1, 'x', 1)", [B.id]))), "receita RLS: ninguém cria pedido em nome de outra pessoa");
await as(db, A, "delete from public.pedidos");
ok((await as(db, B, "select count(*)::int n from public.pedidos"))[0].n === 1, "receita RLS: apagar tudo só apaga os próprios pedidos");
ok((await as(db, null, "select count(*)::int n from public.pedidos").catch(() => [{ n: -1 }]))[0].n <= 0, "receita RLS: visitante sem login não lê nada");
await db.exec(recipeFile("formulario-contato", "supabase/contatos.sql"));
await as(db, null, "insert into public.contatos (nome, email, mensagem) values ('Marta', 'marta@exemplo.com', 'Quero um site para a confeitaria.')");
ok((await db.query("select count(*)::int n from public.contatos")).rows[0].n === 1, "receita contato: visitante consegue enviar");
ok(/permission denied/.test(await err(as(db, null, "select * from public.contatos"))) && /permission denied/.test(await err(as(db, A, "select * from public.contatos"))), "receita contato: ninguém lê as mensagens pelo site");
ok(/violates check/.test(await err(as(db, null, "insert into public.contatos (nome, email, mensagem) values ('M', 'x@y.com', 'curta')"))), "receita contato: o banco também recusa dados fora do tamanho");

console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
