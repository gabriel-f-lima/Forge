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
const A = { id: "00000000-0000-4000-8000-000000000001", email: "ana@teste.com" };
const B = { id: "00000000-0000-4000-8000-000000000002", email: "bia@teste.com" };
for (const u of [A, B]) await db.query("insert into auth.users (id, email) values ($1, $2)", [u.id, u.email]);

const add = (u, o = {}) =>
  as(db, u, "select public.prospect_saved_add($1, $2, $3, $4, $5::jsonb) id", [
    o.label ?? "Pizzarias · Piracicaba",
    o.category === undefined ? "pizzarias" : o.category,
    o.query ?? null,
    o.place ?? null,
    JSON.stringify(o.areas ?? [{ lon: -47.65, lat: -22.72, label: "Piracicaba, SP" }]),
  ]);
const list = async (u) => (await as(db, u, "select public.prospect_saved_list() l"))[0].l;

// ── salvar ──
const id1 = (await add(A))[0].id;
ok(typeof id1 === "string", "salva o pedido (nicho + área)");
ok((await add(A))[0].id === id1 && (await list(A)).length === 1, "o mesmo pedido não duplica (só renova a data)");
await add(A, { label: "Barbearias · Centro", category: "barbearias", areas: [], place: "Centro, Campinas" });
ok((await list(A))[0].label === "Barbearias · Centro", "lista da mais recente para a mais antiga");
await add(A, {
  label: "Três áreas",
  areas: [
    { lon: -47.65, lat: -22.72, label: "A" },
    { lon: -47.06, lat: -22.9, label: "B" },
    { lon: -46.63, lat: -23.55, label: "C" },
  ],
});
ok((await list(A)).some((q) => q.areas.length === 3), "aceita até 3 áreas");

// ── validação ──
ok(/invalid_saved_query/.test(await err(add(A, { areas: [{ lon: 1, lat: 1 }, { lon: 2, lat: 2 }, { lon: 3, lat: 3 }, { lon: 4, lat: 4 }] }))), "mais de 3 áreas é recusado");
ok(/invalid_saved_query/.test(await err(add(A, { areas: [{ lon: 2.35, lat: 48.85, label: "Paris" }] }))), "ponto fora do Brasil é recusado");
ok(/invalid_saved_query/.test(await err(add(A, { areas: [], place: null }))), "sem lugar nenhum é recusado");
ok(/invalid_saved_query/.test(await err(add(A, { category: null, query: null }))), "sem nicho nem texto é recusado");
ok(/invalid_saved_query/.test(await err(add(A, { category: "Pizza; drop" }))), "nicho fora do formato é recusado");
ok(/invalid_saved_query/.test(await err(add(A, { label: "x".repeat(81) }))), "nome longo demais é recusado");
ok(/invalid_saved_query/.test(await err(add(A, { areas: [{ lon: "-47", lat: -22 }] }))), "coordenada que não é número é recusada");

// ── limite de 20 ──
for (let i = 0; (await list(A)).length < 20; i++) await add(A, { label: `Busca ${i}`, query: `termo ${i}`, category: null });
ok(/saved_limit/.test(await err(add(A, { label: "Uma a mais", query: "mais uma", category: null }))), "no máximo 20 buscas salvas");

// ── isolamento e exclusão ──
ok((await list(B)).length === 0, "uma conta não vê as buscas da outra");
await as(db, B, "select public.prospect_saved_delete($1)", [id1]);
ok((await list(A)).some((q) => q.id === id1), "não apaga busca de outra conta");
await as(db, A, "select public.prospect_saved_delete($1)", [id1]);
ok(!(await list(A)).some((q) => q.id === id1), "apaga a própria busca");
ok(/permission denied/.test(await err(as(db, A, "select * from public.prospect_saved_queries"))), "tabela não é legível direto");
ok(/permission denied/.test(await err(as(db, null, "select public.prospect_saved_list()"))), "sem login não lista");
{
  await db.query("insert into public.rate_limits (user_id, bucket, window_start, hits) values ($1, 'prospect_saved', now(), 60)", [B.id]);
  ok(/rate_limited/.test(await err(add(B))), "salvar tem limite por hora");
}
const cols = (await db.query("select column_name from information_schema.columns where table_name = 'prospect_saved_queries'")).rows.map((r) => r.column_name);
ok(!cols.some((c) => /lead|result|phone|name$/.test(c)), "nenhuma coluna guarda resultado da busca");

// Forge enxuto: cota de 200 por mês e cache também para buscas de endereço
const F = { id: "00000000-0000-4000-8000-000000000003", email: "fabi@teste.com" };
await db.query("insert into auth.users (id, email) values ($1, $2)", [F.id, F.email]);
await db.query("insert into public.subscriptions (user_id, plan, status) values ($1, 'forge', 'active')", [F.id]);
const one = async (u, sql) => Object.values((await as(db, u, sql))[0])[0];
ok((await one(F, "select public.prospect_quota() q")) === 200, "Forge: 200 requisições de prospecção por mês");
const lim = (await db.query("select public.site_plan_limits($1) l", [F.id])).rows[0].l;
ok(lim.plan === "forge" && lim.ai_images_per_day === 10 && lim.ai_images_per_site === 6, "Forge: 10 fotos de IA por dia");
ok((await one(F, "select public.prospect_cache_get('g1|piracicaba sp') c")) === null, "sem busca no mês, não lê o cache");
await one(F, "select public.consume_prospect_geocode() g");
await db.query("insert into public.prospect_cache (key, payload, signature, expires_at) values ('g1|piracicaba sp', '{\"body\":\"{}\"}', 'x', now() + interval '1 day')");
const hit = await one(F, "select public.prospect_cache_get('g1|piracicaba sp') c");
ok(hit && hit.signature === "x", "depois de uma busca de endereço, pode ler o cache");
ok((await one(F, "select public.prospect_cache_get('g1|piracicaba sp') c")) === null, "lê no máximo uma vez por busca feita");
ok(!(await err(as(db, F, "select public.prospect_cache_put('g1|rio claro sp', '{\"body\":\"{}\"}'::jsonb, 'y')"))), "grava no cache depois de uma busca de endereço");
ok(/forbidden/.test(await err(as(db, F, "select public.prospect_cache_put('g1|limeira sp', '{\"body\":\"{}\"}'::jsonb, 'z')"))), "gravações limitadas às buscas feitas");

console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
