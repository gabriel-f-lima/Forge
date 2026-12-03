// Vitrine pública: configuração, endereço, privacidade e só sites no ar.
import { as, createDb } from "./harness.mjs";

let pass = 0, fail = 0;
const ok = (c, m) => {
  if (c) pass++;
  else fail++;
  console.log((c ? "PASS " : "FAIL ") + m);
};
const err = async (p) => { try { await p; return null; } catch (e) { return e.message; } };
const db = await createDb();
const A = { id: "aaaaaaaa-0000-4000-8000-000000000091", email: "ana@teste.com" }; // Forge (2 sites no ar incluídos)
const B = { id: "bbbbbbbb-0000-4000-8000-000000000092", email: "bia@teste.com" }; // Forge
for (const u of [A, B]) await db.query("insert into auth.users (id, email) values ($1, $2)", [u.id, u.email]);
await db.query("insert into public.subscriptions (user_id, plan, status) values ($1, 'forge', 'active'), ($2, 'forge', 'active')", [A.id, B.id]);
const one = (u, sql, params) => as(db, u, sql, params).then((r) => r[0]?.r);
const pub = (slug) => one(null, "select public.showcase_public($1) r", [slug]);
const save = (u, o = {}) =>
  one(u, "select public.showcase_save($1, $2, $3, $4, $5, $6, $7::uuid[]) r", [
    o.enabled ?? true, o.slug ?? "ana-sites", o.name ?? "Ana Paula", o.bio ?? "Faço sites para negócios do bairro.", o.city ?? "Campinas, SP", o.whatsapp ?? null, o.hidden ?? [],
  ]);

const hero = (t) => ({ id: "hero01", type: "hero", variant: "cover", nodes: [{ id: "t00001", kind: "text", role: "title", text: t }] });
const doc = (name, t) => JSON.stringify({ v: 1, theme: { colors: { primary: "#123456" } }, business: { name, confirmed: true, phone: "11999990000" }, sections: [hero(t)] });
let n = 0;
async function site(u, name) {
  return (await db.query("insert into public.sites (owner_id, name, niche, doc, created_at) values ($1, $2, 'pizzarias', $3::jsonb, now() - make_interval(mins => $4)) returning id", [u.id, name, doc(name, `${name} publicado`), 100 - ++n])).rows[0].id;
}
const publish = (u, id, slug) => as(db, u, "select public.publish_site($1, $2) p", [id, slug]);

// ── acesso ──
for (const fn of ["showcase_get()", "showcase_slug_free('x')"]) ok(/permission denied/.test(await err(one(null, `select public.${fn} r`))), `sem login: ${fn.split("(")[0]} fechado`);
ok(/permission denied/.test(await err(one(A, "select public.showcase_live_sites($1) r", [A.id]))), "lista interna de sites no ar não é chamável");
ok(/permission denied/.test(await err(as(db, A, "update public.profiles set showcase_enabled = true"))), "tabela fechada: só pelas funções");

// ── começa desligada ──
const g0 = await one(A, "select public.showcase_get() r");
ok(g0.enabled === false && g0.slug === null && g0.sites.length === 0, "vitrine começa desligada e sem sites");

// ── validação ──
ok(/invalid_slug/.test(await err(save(A, { slug: "A!" }))), "endereço com símbolos é recusado");
ok(/invalid_slug/.test(await err(save(A, { slug: "ab" }))), "endereço curto demais é recusado");
ok(/invalid_slug/.test(await err(save(A, { slug: "admin" }))), "endereço reservado é recusado");
ok(/invalid_slug/.test(await err(save(A, { slug: "ana--sites" }))), "hífen duplo é recusado");
ok(/invalid_name/.test(await err(save(A, { name: "ana@teste.com" }))), "e-mail não vale como nome");
ok(/invalid_bio/.test(await err(save(A, { bio: "x".repeat(281) }))), "apresentação passa de 280 letras");
ok(/invalid_bio/.test(await err(save(A, { bio: "Olá <script>alert(1)</script>" }))), "apresentação com tag é recusada");
ok(/invalid_whatsapp/.test(await err(save(A, { whatsapp: "12345" }))), "WhatsApp curto é recusado");
ok(/showcase_incomplete/.test(await err(save(A, { slug: "", name: "Ana" }))), "ligar sem endereço é recusado");
ok(/showcase_incomplete/.test(await err(save(A, { name: "" }))), "ligar sem nome é recusado");

// ── salva ──
const g1 = await save(A, { slug: "  Ana-Sites ", whatsapp: "(19) 99876-5432" });
ok(g1.enabled && g1.slug === "ana-sites" && g1.name === "Ana Paula" && g1.whatsapp === "5519998765432", "salva endereço em minúsculas e WhatsApp com 55");
ok((await one(A, "select public.account_context() r")).display_name === "Ana Paula", "o nome da vitrine é o nome de exibição do Perfil");
ok(/slug_taken/.test(await err(save(B, { slug: "ana-sites", name: "Bia" }))), "endereço de outra pessoa: ocupado");
ok((await one(B, "select public.showcase_slug_free($1) r", ["ana-sites"])) === false && (await one(A, "select public.showcase_slug_free($1) r", ["ana-sites"])) === true, "conferir endereço: ocupado para os outros, livre para a dona");
ok((await one(B, "select public.showcase_slug_free($1) r", ["vitrine"])) === false, "conferir endereço: reservado não está livre");

// ── página pública: só sites no ar ──
let p = await pub("ana-sites");
ok(p && p.name === "Ana Paula" && p.city === "Campinas, SP" && p.whatsapp === "5519998765432" && p.sites.length === 0, "vitrine ligada aparece, mesmo sem sites");
const json = JSON.stringify(p);
ok(!json.includes(A.id) && !json.includes("ana@teste.com"), "página pública não leva id da conta nem e-mail");
const s1 = await site(A, "Pizzaria Bella");
const s2 = await site(A, "Cantina Nona");
const s3 = await site(A, "Rascunho");
await publish(A, s1, "pizzaria-bella");
await publish(A, s2, "cantina-nona");
// muda o rascunho depois de publicar: a vitrine mostra a versão publicada
await db.query("update public.sites set doc = $2::jsonb where id = $1", [s1, doc("Pizzaria Bella", "rascunho novo")]);
p = await pub("ana-sites");
ok(p.sites.length === 2 && p.sites.every((s) => s.slug !== null) && !JSON.stringify(p).includes("Rascunho"), "só sites publicados (rascunho fica fora)");
ok(p.sites.find((s) => s.slug === "pizzaria-bella").hero.nodes[0].text === "Pizzaria Bella publicado", "prévia usa a versão publicada, não o rascunho");
ok(!JSON.stringify(p).includes("11999990000"), "dados do negócio (telefone) não entram na vitrine");
ok((await one(A, "select public.showcase_get() r")).sites.length === 2, "configuração lista os sites no ar");

// ── esconder um site ──
await save(A, { hidden: [s2, "99999999-0000-4000-8000-000000000000"] });
p = await pub("ana-sites");
ok(p.sites.length === 1 && p.sites[0].slug === "pizzaria-bella", "site escondido sai da vitrine");
ok(JSON.stringify((await one(A, "select public.showcase_get() r")).hidden) === JSON.stringify([s2]), "só ids de sites da própria pessoa ficam na lista de escondidos");

// ── fora do ar: sai sozinho ──
await db.query("update public.subscriptions set status = 'canceled' where user_id = $1", [A.id]);
ok((await pub("ana-sites")).sites.length === 0, "sem vaga (plano cancelado): sites saem da vitrine");
await db.query("update public.subscriptions set status = 'active' where user_id = $1", [A.id]);

// ── desligar e exclusão de conta ──
await save(A, { enabled: false });
ok((await pub("ana-sites")) === null, "vitrine desligada: página não existe");
await save(A, { enabled: true });
await db.query("insert into public.account_deletions (user_id, delete_after) values ($1, now() + interval '15 days')", [A.id]);
ok((await pub("ana-sites")) === null, "conta em exclusão: vitrine some na hora");
await db.query("delete from public.account_deletions where user_id = $1", [A.id]);
ok((await pub("ANA-SITES")) !== null && (await pub("nao-existe")) === null, "endereço sem diferenciar maiúsculas; inexistente: nada");

// ── meus dados inclui a vitrine ──
const exp = await one(A, "select public.my_data_export() r");
ok(exp.perfil?.showcase_slug === "ana-sites", "baixar meus dados inclui a vitrine");

console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
