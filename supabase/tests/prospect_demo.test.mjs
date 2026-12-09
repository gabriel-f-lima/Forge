// Demonstração da prospecção (/demo): mostra uma busca real do cache sem nada que identifique as
// empresas. Só centro, raio, nicho, posição arredondada e a chance saem do banco.
import { as, createDb } from "./harness.mjs";

let pass = 0, fail = 0;
const ok = (c, m) => {
  if (c) pass++;
  else fail++;
  console.log((c ? "PASS " : "FAIL ") + m);
};
const err = async (p) => { try { await p; return null; } catch (e) { return e.message; } };

const db = await createDb();
const D = { id: "abababab-0000-4000-8000-000000000301", email: "dani@teste.com", aal: "aal2", amr: [{ method: "totp", timestamp: Math.floor(Date.now() / 1000) }] };
const U = { id: "abababab-0000-4000-8000-000000000302", email: "ana@teste.com" };
for (const u of [D, U]) await db.query("insert into auth.users (id, email) values ($1, $2)", [u.id, u.email]);
await db.query("insert into public.admins (user_id) values ($1)", [D.id]);

const ALLOWED = ["q:pizzaria", "beauty_salon", "restaurant"];
const one = async (u, sql, params) => Object.values((await as(db, u, sql, params))[0])[0];
const demo = (u = null, allowed = ALLOWED) => one(u, "select public.prospect_demo($1::text[]) d", [allowed]);

// empresas de mentira em volta de um centro (São Paulo), com nome, telefone, endereço e site
const C = [-46.6333, -23.5505];
const lead = (i, { site = false, phone = "+55 11 98888-0000", far = 0 } = {}) => ({
  id: `p${i}`,
  name: `Pizzaria Secreta ${i}`,
  category: "pizzaria",
  address: `Rua Escondida, ${100 + i}`,
  position: [C[0] + (i % 7) * 0.0011 + far, C[1] + Math.floor(i / 7) * 0.0009],
  phones: phone ? [phone] : [],
  websites: site ? ["https://site-secreto.com.br"] : [],
});
const put = (key, leads, ageMin = 0, expires = "30 days") =>
  db.query("insert into public.prospect_cache (key, payload, signature, created_at, expires_at) values ($1, $2, 'x', now() - make_interval(mins => $3), now() + $4::interval)", [
    key, { body: JSON.stringify(leads) }, ageMin, expires,
  ]);
const key = (what, r = 3000, c = C) => `d1|${what}|${c[0].toFixed(4)},${c[1].toFixed(4)}|${r}`;

ok((await demo()) === null, "cache vazio: nada para mostrar");

// busca pequena (menos de 15) não vira vitrine
await put(key("q:pizzaria", 1000), Array.from({ length: 5 }, (_, i) => lead(i)), 1);
ok((await demo()) === null, "busca com menos de 15 empresas não aparece");

// busca boa: 20 empresas (algumas com site, algumas só fixo, uma longe demais)
const good = Array.from({ length: 20 }, (_, i) => lead(i, { site: i % 4 === 0, phone: i % 5 === 0 ? "(11) 3333-4444" : "+55 11 98888-0000" }));
good.push(lead(99, { far: 1 })); // ~100 km: fora do círculo
await put(key("q:pizzaria"), good, 10);
let d = await demo();
ok(d && d.what === "q:pizzaria" && d.radius === 3000 && d.total === 20, "visitante vê a busca de pizzarias (20 empresas, a de longe fica de fora)");
ok(d.center[0] === -46.6333 && d.center[1] === -23.5505, "centro da busca");
ok(d.no_site === 15 && d.whatsapp === 16, "resumo: 15 sem site, 16 com WhatsApp");
const text = JSON.stringify(d);
ok(!/Secreta|Escondida|98888|3333|site-secreto/.test(text), "nenhum nome, endereço, telefone ou site sai do banco");
ok(d.points.every((p) => p.length === 3 && Math.round(p[0] * 1000) === p[0] * 1000 && ["alta", "media", "baixa"].includes(p[2])), "cada ponto: posição com 3 casas (~110 m) e a chance");
ok(d.points.some((p) => p[2] === "alta") && d.points.some((p) => p[2] !== "alta"), "chances calculadas como no score.ts (sem site + WhatsApp + perto = alta)");
ok(d.pinned === false, "escolha automática");

// a mais recente válida ganha; nicho fora da lista e JSON quebrado são ignorados
await put(key("q:palavrao"), Array.from({ length: 30 }, (_, i) => lead(i)), 0);
await db.query("insert into public.prospect_cache (key, payload, signature, expires_at) values ($1, $2, 'x', now() + interval '1 day')", [key("restaurant"), { body: "{nao é json" }]);
d = await demo();
ok(d.what === "q:pizzaria", "nicho fora da lista e conteúdo quebrado não aparecem");
await put(key("beauty_salon", 2000), Array.from({ length: 16 }, (_, i) => lead(i)), 5);
d = await demo();
ok(d.what === "beauty_salon" && d.radius === 2000, "a busca válida mais recente aparece (salões)");

// vencida não aparece
await db.query("update public.prospect_cache set expires_at = now() - interval '1 minute' where key = $1", [key("beauty_salon", 2000)]);
ok((await demo()).what === "q:pizzaria", "busca vencida no cache sai da vitrine");

// entrada inválida no pedido
ok((await demo(null, [])) === null, "sem lista de nichos: nada");

// ── admin fixa uma busca ──
ok(/./.test(await err(one(U, "select public.admin_set_prospect_demo($1)", [key("q:pizzaria")]))), "quem não é admin não fixa");
ok(/./.test(await err(one(null, "select public.admin_prospect_demo_list($1::text[])", [ALLOWED]))), "visitante não lista as buscas");
const list = await one(D, "select public.admin_prospect_demo_list($1::text[]) l", [ALLOWED]);
ok(list.items.length === 2 && list.items.every((i) => !("points" in i)) && !/Secreta|98888/.test(JSON.stringify(list)), "admin lista as buscas (só resumo, sem dados das empresas)");
ok(/not_found/.test(await err(one(D, "select public.admin_set_prospect_demo($1)", ["d1|q:pizzaria|0,0|1"]))), "fixar busca que não está no cache: recusado");
await one(D, "select public.admin_set_prospect_demo($1)", [key("q:pizzaria", 1000)]);
d = await demo();
ok(d.pinned === true && d.radius === 1000 && d.total === 5, "busca fixada aparece mesmo com poucas empresas");
await one(D, "select public.admin_set_prospect_demo(null)");
ok((await demo()).pinned === false, "tirar a fixação volta para a escolha automática");

// ── ninguém lê o cache bruto ──
ok(/./.test(await err(as(db, null, "select * from public.prospect_cache"))), "visitante não lê a tabela do cache");
ok(/./.test(await err(as(db, null, "select public.prospect_demo_clean('a', 'b', now(), array['a'])"))), "visitante não chama a função interna");
ok(/./.test(await err(as(db, U, "select * from public.prospect_demo_settings"))), "tabela de configuração fechada");

console.log(`\n${pass} passaram, ${fail} falharam`);
if (fail) process.exit(1);
