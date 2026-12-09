// Agente FORGE: plano, limites, dono das conversas e gravação das respostas.
import { as, createDb } from "./harness.mjs";

let pass = 0, fail = 0;
const ok = (c, m) => {
  if (c) pass++;
  else fail++;
  console.log((c ? "PASS " : "FAIL ") + m);
};
const err = async (p) => { try { await p; return null; } catch (e) { return e.message; } };

const db = await createDb();
const A = { id: "aaaaaaaa-0000-4000-8000-000000000021", email: "ana@teste.com" }; // Builder
const B = { id: "bbbbbbbb-0000-4000-8000-000000000022", email: "bia@teste.com" }; // Forge
const C = { id: "cccccccc-0000-4000-8000-000000000023", email: "caio@teste.com" }; // sem plano
const D = { id: "dddddddd-0000-4000-8000-000000000024", email: "dani@teste.com", aal: "aal2", amr: [{ method: "totp", timestamp: Math.floor(Date.now() / 1000) }] }; // admin
for (const u of [A, B, C, D]) await db.query("insert into auth.users (id, email) values ($1, $2)", [u.id, u.email]);
await db.query("insert into public.subscriptions (user_id, plan, status) values ($1, 'builder', 'active'), ($2, 'forge', 'active')", [A.id, B.id]);
await db.query("insert into public.admins (user_id) values ($1)", [D.id]);

const start = (u, cid, text) => as(db, u, "select public.agent_send_start($1, $2) r", [cid, text]).then((r) => r[0].r);
const reply = (u, cid, text) => as(db, u, "select public.agent_save_reply($1, $2, 120, 340)", [cid, text]);
const usage = (u) => as(db, u, "select public.agent_usage() r").then((r) => r[0].r);
const conv = (u, cid) => as(db, u, "select public.agent_conversation($1) r", [cid]).then((r) => r[0].r);
const list = (u) => as(db, u, "select public.agent_conversations_list() r").then((r) => r[0].r);
// libera o limite por minuto entre os testes (o diário continua contando)
const resetBurst = () => db.query("update public.rate_limits set window_start = now() - interval '2 minutes' where bucket = 'agent_burst'");

// ── acesso direto às tabelas está fechado ──
ok(/permission denied/.test(await err(as(db, A, "select * from public.agent_messages"))), "navegador não lê a tabela de mensagens");
ok(/permission denied/.test(await err(as(db, A, "insert into public.agent_conversations (user_id, title) values ($1, 'x')", [A.id]))), "navegador não grava conversas direto");
ok(/permission denied/.test(await err(as(db, A, "select public.agent_quota()"))), "cota interna não é chamável");
ok(/permission denied/.test(await err(as(db, null, "select public.agent_usage()"))), "visitante sem login não chama o agente");

// ── plano ──
ok((await usage(C)).limit === 0, "sem plano: limite 0");
ok(/plan_required/.test(await err(start(C, null, "Oi"))), "sem plano: não conversa");
ok((await usage(A)).limit === 120 && (await usage(B)).limit === 200 && (await usage(D)).limit === 200, "cota do mês: Builder 120, Forge 200, admin 200 mensagens médias");
ok((await usage(A)).budget === 120 * 20000 && (await usage(A)).period === "month", "cota medida em créditos de tokens (1 mensagem média = 20.000)");

// ── rodada completa ──
const r1 = await start(A, null, "  Quero   abrir uma loja\n de bolos  ");
const cid = r1.conversation_id;
ok(r1.title === "Quero abrir uma loja de bolos", "título vem da 1ª mensagem, sem espaços repetidos");
ok(r1.history.length === 1 && r1.history[0].role === "user", "histórico devolve a pergunta");
ok(r1.usage.used === 0, "mandar a pergunta não gasta nada sozinho: o gasto vem dos tokens");
const spent = (await as(db, A, "select public.agent_add_usage(4000, 0, 0, 1000) r"))[0].r;
ok(spent.credits === 9000 && spent.used === 0.5, "4.000 tokens de entrada + 1.000 de saída = 9.000 créditos (0,5 mensagem média)");
const cached = (await as(db, A, "select public.agent_add_usage(0, 1000, 10000, 0) r"))[0].r;
ok(cached.credits === 9000 + 1250 + 1000, "cache: escrita pesa 1,25 e leitura 0,1");
ok((await as(db, A, "select public.agent_add_usage(-500, -1, -1, -9) r"))[0].r.credits === 11250, "valores negativos não diminuem o gasto");
ok(/permission denied/.test(await err(as(db, A, "select * from public.ai_usage_month"))), "a tabela de uso não é lida nem mexida pelo navegador");
await reply(A, cid, "Ótimo! Vamos planejar.");
ok(/no_pending_turn/.test(await err(reply(A, cid, "Resposta inventada"))), "não grava resposta sem pergunta esperando");
await resetBurst();
const r2 = await start(A, cid, "E o orçamento?");
ok(r2.history.map((h) => h.role).join() === "user,assistant,user", "histórico em ordem");
ok(/agent_busy/.test(await err(start(A, cid, "Outra ao mesmo tempo"))), "duas perguntas seguidas na mesma conversa: espera a resposta");
await reply(A, cid, "Uns R$ 2 mil.");
const full = await conv(A, cid);
ok(full.messages.length === 4 && full.messages[3].content === "Uns R$ 2 mil.", "conversa completa com 4 mensagens");
const saved = (await db.query("select tokens_in, tokens_out from public.agent_messages where role = 'assistant' order by id desc limit 1")).rows[0];
ok(saved.tokens_in === 120 && saved.tokens_out === 340, "guarda os tokens usados (custo)");

// ── dono ──
ok((await conv(B, cid)) === null, "outra pessoa não lê a conversa");
ok(/not_found/.test(await err(start(B, cid, "Invadir"))), "outra pessoa não escreve na conversa");
ok(/not_found/.test(await err(reply(B, cid, "Invadir"))), "outra pessoa não grava resposta");
await as(db, B, "select public.agent_conversation_delete($1)", [cid]);
ok((await conv(A, cid)) !== null, "outra pessoa não apaga a conversa");
ok(/not_found/.test(await err(as(db, B, "select public.agent_conversation_rename($1, 'x')", [cid]))), "outra pessoa não renomeia");
ok((await list(B)).length === 0 && (await list(A)).length === 1, "lista mostra só as próprias conversas");

// ── renomear e validar ──
await as(db, A, "select public.agent_conversation_rename($1, $2)", [cid, "  Loja   de bolos  "]);
ok((await conv(A, cid)).title === "Loja de bolos", "renomeia (limpa espaços)");
ok(/invalid_title/.test(await err(as(db, A, "select public.agent_conversation_rename($1, '   ')", [cid]))), "título vazio é recusado");
await resetBurst();
ok(/invalid_message/.test(await err(start(A, cid, "   "))), "mensagem vazia é recusada");
ok(/invalid_message/.test(await err(start(A, cid, "x".repeat(8001)))), "mensagem acima de 8000 caracteres é recusada");

// ── falha da IA: tira a pergunta; conversa nova vazia some ──
await resetBurst();
const before = (await usage(A)).used;
const r3 = await start(A, null, "Pergunta que vai falhar");
await as(db, A, "select public.agent_turn_failed($1)", [r3.conversation_id]);
ok((await conv(A, r3.conversation_id)) === null, "falha na 1ª pergunta: conversa vazia some");
ok((await usage(A)).used === before, "falha sem tokens não gasta (o servidor registra os tokens que a IA chegou a usar)");
await resetBurst();
await start(A, cid, "Outra que falha");
await as(db, A, "select public.agent_turn_failed($1)", [cid]);
ok((await conv(A, cid)).messages.length === 4, "falha numa conversa: só a pergunta sem resposta sai");

// ── rodada que travou há mais de 2 minutos não bloqueia ──
await resetBurst();
await start(A, cid, "Ficou sem resposta");
await db.query("update public.agent_messages set created_at = now() - interval '3 minutes' where conversation_id = $1 and content = 'Ficou sem resposta'", [cid]);
const r4 = await start(A, cid, "Tentando de novo");
ok(r4.history.at(-1).content === "Tentando de novo" && !r4.history.some((h) => h.content === "Ficou sem resposta"), "pergunta travada sai e a nova entra");
await reply(A, cid, "Agora sim.");

// ── limite por minuto ──
await resetBurst();
let burst = null;
for (let i = 0; i < 7 && !burst; i++) {
  const r = await err(start(B, null, `Pergunta ${i}`));
  if (r) burst = { i, r };
}
ok(burst?.i === 6 && /rate_limited/.test(burst.r), "7ª mensagem no mesmo minuto é bloqueada");

// ── cota do mês ──
await resetBurst();
await db.query("update public.ai_usage_month set agent_credits = 120 * 20000 where user_id = $1", [A.id]);
ok(/limit_agent_monthly/.test(await err(start(A, cid, "Mais uma"))), "Builder: gastou os créditos do mês, bloqueia");
ok((await usage(A)).used === 120, "uso mostra 120 de 120");
await db.query("update public.ai_usage_month set month = '2000-01' where user_id = $1", [A.id]);
ok((await usage(A)).used === 0, "mês novo começa do zero");

// ── limites de tamanho ──
await db.query("insert into public.agent_messages (conversation_id, role, content) select $1, case when g % 2 = 1 then 'user' else 'assistant' end, 'm' from generate_series(1, 200 - 6) g", [cid]);
await db.query("update public.rate_limits set hits = 0 where user_id = $1", [A.id]);
ok(/conversation_full/.test(await err(start(A, cid, "Cheia"))), "conversa com 200 mensagens pede uma nova");
await db.query("insert into public.agent_conversations (user_id, title, updated_at) select $1, 'antiga ' || g, now() - make_interval(days => g) from generate_series(1, 105) g", [B.id]);
await resetBurst();
await start(B, null, "A mais nova");
ok((await list(B)).length === 100 && (await list(B))[0].title === "A mais nova", "até 100 conversas: as mais antigas saem");

// ── conta apagada leva as conversas ──
await db.query("delete from auth.users where id = $1", [A.id]);
ok(Number((await db.query("select count(*) n from public.agent_conversations where user_id = $1", [A.id])).rows[0].n) === 0, "conta apagada: conversas apagadas junto");

console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
