// Vídeo da abertura (a IA anima a foto): cota do mês por plano, um pedido por vez, só o servidor
// avança ou devolve um pedido e o armazenamento só aceita o vídeo no caminho reservado.
import { as, createDb } from "./harness.mjs";

let pass = 0, fail = 0;
const ok = (c, m) => {
  if (c) pass++;
  else fail++;
  console.log((c ? "PASS " : "FAIL ") + m);
};
const err = async (p) => { try { await p; return null; } catch (e) { return e.message; } };

const db = await createDb();
const B = { id: "b1b1b1b1-0000-4000-8000-000000000201", email: "bruna@teste.com" }; // Builder
const F = { id: "b2b2b2b2-0000-4000-8000-000000000202", email: "fabio@teste.com" }; // Forge
const E = { id: "b3b3b3b3-0000-4000-8000-000000000203", email: "elisa@teste.com" }; // Explorer
const C = { id: "b4b4b4b4-0000-4000-8000-000000000204", email: "caio@teste.com" }; // colaborador Builder no site da Elisa
const O = { id: "b5b5b5b5-0000-4000-8000-000000000205", email: "otto@teste.com" }; // sem acesso ao site
for (const u of [B, F, E, C, O]) await db.query("insert into auth.users (id, email) values ($1, $2)", [u.id, u.email]);
await db.query(
  "insert into public.subscriptions (user_id, plan, status) values ($1, 'builder', 'active'), ($2, 'forge', 'active'), ($3, 'explorer', 'active'), ($4, 'builder', 'active'), ($5, 'forge', 'active')",
  [B.id, F.id, E.id, C.id, O.id],
);

const one = (u, sql, params) => as(db, u, sql, params).then((r) => Object.values(r[0])[0]);
const doc = (name) => JSON.stringify({ v: 1, theme: { colors: {} }, business: { name, confirmed: false }, sections: [] });
const create = (u, name) => one(u, "select public.create_site($1, 'confeitarias', $2::jsonb) id", [name, doc(name)]);
const uuid = () => crypto.randomUUID();
const TOKEN = "t".repeat(40);
const reserve = (u, sid, job, token = TOKEN) => one(u, "select public.reserve_site_video($1, $2, $3) r", [sid, job, token]);
const advance = (u, job, next, request = null, token = TOKEN) => one(u, "select public.advance_site_video($1, $2, $3, $4) r", [job, token, next, request]);
const failJob = (u, job, token = TOKEN) => one(u, "select public.fail_site_video($1, $2) r", [job, token]);
const state = (u, sid) => one(u, "select public.site_video_state($1) r", [sid]);
const REQ = "0a1b2c3d-0000-4000-8000-00000000abcd";

const sb = await create(B, "Doceria da Bruna");
const sf = await create(F, "Doceria do Fábio");
const se = await create(E, "Doceria da Elisa");

// ── cota e plano ──
let st = await state(B, sb);
ok(st.used === 0 && st.limit === 5 && st.latest === null, "Builder: 5 vídeos por mês, nenhum usado");
ok((await state(F, sf)).limit === 10, "Forge: 10 vídeos por mês");
ok((await state(E, se)).limit === 0, "Explorer: sem vídeo");
ok(/plan_required_video/.test(await err(reserve(E, se, uuid()))), "Explorer não pede vídeo");
ok(/forbidden/.test(await err(reserve(O, sb, uuid()))), "quem não é do site não pede vídeo");
ok(/invalid_video/.test(await err(reserve(B, sb, uuid(), "curto"))), "código curto é recusado");

// colaborador com Builder num site de dono Explorer: o site do dono não tem vídeo
await one(E, "select public.invite_site_member($1, $2) r", [se, C.email]).catch(() => null);
await one(C, "select public.claim_site_invites() r").catch(() => null);
const member = (await db.query("select 1 from public.site_members where site_id = $1 and user_id = $2", [se, C.id])).rows.length === 1;
if (member) ok(/plan_required_video/.test(await err(reserve(C, se, uuid()))), "site de dono Explorer não recebe vídeo, nem com colaborador Builder");

// ── pedido normal ──
const j1 = uuid();
const r1 = await reserve(B, sb, j1);
ok(r1.id === j1 && r1.poster.startsWith(B.id + "/") && r1.poster.endsWith(".jpg") && r1.video === `${B.id}/${j1}.mp4`, "reserva devolve a foto e o vídeo na pasta do dono");
ok(/video_busy/.test(await err(reserve(B, sb, uuid()))), "um pedido por vez em cada site");
st = await state(B, sb);
ok(st.used === 1 && st.latest.id === j1 && st.latest.status === "reserved" && st.latest.mine === true && st.latest.fresh === true, "estado mostra o pedido em andamento");

// armazenamento: a foto entra na reserva; o vídeo só quando a fal terminar
const upload = (u, name) => as(db, u, "insert into storage.objects (bucket_id, name) values ('site-images', $1)", [name]);
ok((await err(upload(B, r1.poster))) === null, "foto da abertura entra no caminho reservado");
ok(/row-level security/.test(await err(upload(B, r1.video)) ?? ""), "vídeo ainda não entra (a fal não terminou)");
ok(/row-level security/.test(await err(upload(O, `${O.id}/${uuid()}.mp4`)) ?? ""), "caminho não reservado é recusado");

// só o servidor (com o código) avança
ok(/forbidden/.test(await err(advance(B, j1, "animating", REQ, "x".repeat(40)))), "sem o código do servidor não avança");
ok(/forbidden/.test(await err(advance(B, j1, "done"))), "não pula etapas");
ok(/forbidden/.test(await err(advance(B, j1, "animating", null))), "gerando precisa do pedido da fal");
ok((await advance(B, j1, "animating", REQ)).status === "animating", "servidor marca: gerando");
ok((await one(B, "select public.site_video_job($1, $2) r", [j1, TOKEN])).request_id === REQ, "servidor lê o pedido com o código");
ok((await one(B, "select public.site_video_job($1, $2) r", [j1, "x".repeat(40)])) === null, "sem o código não lê");
ok((await one(F, "select public.site_video_job($1, $2) r", [j1, TOKEN])) === null, "outra pessoa não lê o pedido");
ok((await advance(B, j1, "ready")).status === "ready", "servidor marca: pronto na fal");
ok((await err(upload(B, r1.video))) === null, "vídeo entra no caminho reservado depois de pronto");
ok((await advance(B, j1, "done")).status === "done", "servidor marca: no ar");
ok((await failJob(B, j1)) === false, "vídeo pronto não volta para a cota");
st = await state(B, sb);
ok(st.used === 1 && st.latest.status === "done", "vídeo pronto conta na cota");

// ── falha devolve a cota ──
const j2 = uuid();
await reserve(B, sb, j2);
ok(/check/.test((await err(advance(B, j2, "animating", "https://exemplo.com/x"))) ?? ""), "pedido da fal só entra como id (nunca um endereço)");
ok((await failJob(B, j2, "y".repeat(40))) === false, "sem o código não devolve");
ok((await failJob(B, j2)) === true, "servidor devolve quando a fal falha");
ok((await state(B, sb)).used === 1, "pedido que falhou não conta");

// ── limite do mês ──
for (let i = 0; i < 4; i++) {
  const j = uuid();
  await reserve(B, sb, j);
  await advance(B, j, "animating", REQ);
  await advance(B, j, "ready");
  await advance(B, j, "done");
}
ok((await state(B, sb)).used === 5, "Builder usou os 5 do mês");
ok(/limit_videos_month/.test(await err(reserve(B, sb, uuid()))), "6º vídeo do mês é recusado");
ok((await reserve(F, sf, uuid())).id, "Forge continua com a cota dele");

// ── tabela fechada ao navegador ──
ok(/permission denied/.test(await err(as(db, B, "select * from public.site_videos")) ?? ""), "tabela dos vídeos não é lida direto");
ok(/permission denied/.test(await err(as(db, B, "update public.site_videos set status = 'failed'")) ?? ""), "tabela dos vídeos não é alterada direto");
ok((await db.query("select allowed_mime_types from storage.buckets where id = 'site-images'")).rows[0].allowed_mime_types.includes("video/mp4"), "armazenamento aceita mp4");

console.log(`\n${pass} ok, ${fail} falharam`);
if (fail) process.exit(1);
