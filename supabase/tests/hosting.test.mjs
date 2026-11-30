// Hospedagem: sites no ar por plano e por pacote, e o que acontece quando o limite cai.
import { as, createDb } from "./harness.mjs";

let pass = 0, fail = 0;
const ok = (c, m) => {
  if (c) pass++;
  else fail++;
  console.log((c ? "PASS " : "FAIL ") + m);
};
const err = async (p) => { try { await p; return null; } catch (e) { return e.message; } };

const db = await createDb();
const A = { id: "aaaaaaaa-0000-4000-8000-000000000011", email: "ana@teste.com" }; // Builder
const B = { id: "bbbbbbbb-0000-4000-8000-000000000012", email: "bia@teste.com" }; // Forge
const D = { id: "dddddddd-0000-4000-8000-000000000014", email: "dani@teste.com" }; // admin (sem 2 fatores)
for (const u of [A, B, D]) await db.query("insert into auth.users (id, email) values ($1, $2)", [u.id, u.email]);
await db.query("insert into public.subscriptions (user_id, plan, status) values ($1, 'builder', 'active'), ($2, 'forge', 'active')", [A.id, B.id]);
await db.query("insert into public.admins (user_id) values ($1)", [D.id]);

const hero = { id: "hero01", type: "hero", variant: "cover", nodes: [{ id: "t00001", kind: "text", role: "title", text: "Olá" }] };
const doc = (name) => JSON.stringify({ v: 1, theme: { colors: { primary: "#123456" } }, business: { name, confirmed: true }, sections: [hero] });
let n = 0;
// sites criados com "idades" diferentes (o mais antigo tem prioridade)
async function site(u, name) {
  const id = (await db.query("insert into public.sites (owner_id, name, niche, doc, created_at) values ($1, $2, 'confeitarias', $3::jsonb, now() - make_interval(mins => $4)) returning id", [u.id, name, doc(name), 100 - ++n])).rows[0].id;
  return id;
}
const publish = (u, id, slug) => as(db, u, "select public.publish_site($1, $2) p", [id, slug]);
const isLive = async (slug) => (await as(db, null, "select public.public_site($1) p", [slug]))[0].p !== null;
const limits = async (u) => (await as(db, u, "select public.site_limits() l"))[0].l;

// ── Builder: nenhum site no ar sem pacote ──
const a1 = await site(A, "Ana 1");
const a2 = await site(A, "Ana 2");
ok((await limits(A)).max_published === 0 && (await limits(A)).included_published === 0, "Builder: 0 sites no ar incluídos");
ok(/hosting_required/.test(await err(publish(A, a1, "ana-um"))), "Builder sem pacote: publicar pede hospedagem");

// ── pacote Essencial (1 site) ──
await db.query("insert into public.hosting_subscriptions (user_id, package, status) values ($1, 'essencial', 'active')", [A.id]);
ok((await limits(A)).max_published === 1 && (await limits(A)).hosting_package === "essencial", "Essencial: 1 site no ar");
await publish(A, a1, "ana-um");
ok(await isLive("ana-um"), "site publicado com o pacote aparece");
ok(/limit_published/.test(await err(publish(A, a2, "ana-dois"))), "Essencial: 2º site no ar é bloqueado");
ok((await publish(A, a1, "ana-um"))[0].p.number === 2, "publicar de novo o mesmo site não conta como outro");

// ── pagamento pendente mantém; cancelado tira do ar ──
await db.query("update public.hosting_subscriptions set status = 'past_due' where user_id = $1", [A.id]);
ok(await isLive("ana-um"), "pagamento pendente: site continua no ar");
await db.query("update public.hosting_subscriptions set status = 'canceled' where user_id = $1", [A.id]);
ok(!(await isLive("ana-um")), "pacote cancelado: site sai do ar sozinho");
const listA = (await as(db, A, "select public.list_sites() l"))[0].l;
const rowA = listA.find((s) => s.id === a1);
ok(rowA.published === true && rowA.live === false, "Projetos mostra publicado, mas fora do ar (acima do limite)");
ok(/hosting_required/.test(await err(publish(A, a1, "ana-um"))), "sem pacote, não publica de novo");

// ── Forge: 2 incluídos + pacote; ao cancelar, os mais novos saem ──
const b = [];
for (let i = 1; i <= 4; i++) b.push(await site(B, `Bia ${i}`));
ok((await limits(B)).max_published === 2 && (await limits(B)).included_published === 2, "Forge: 2 sites no ar incluídos");
await publish(B, b[0], "bia-1");
await publish(B, b[1], "bia-2");
ok(/limit_published/.test(await err(publish(B, b[2], "bia-3"))), "Forge: 3º site no ar pede pacote");
await db.query("insert into public.hosting_subscriptions (user_id, package, status) values ($1, 'crescimento', 'active')", [B.id]);
ok((await limits(B)).max_published === 5, "Forge + Crescimento: 2 + 3 = 5 sites no ar");
await publish(B, b[2], "bia-3");
await publish(B, b[3], "bia-4");
ok((await Promise.all(["bia-1", "bia-2", "bia-3", "bia-4"].map(isLive))).every(Boolean), "os 4 sites ficam no ar");
await db.query("update public.hosting_subscriptions set status = 'canceled' where user_id = $1", [B.id]);
const after = await Promise.all(["bia-1", "bia-2", "bia-3", "bia-4"].map(isLive));
ok(after[0] && after[1] && !after[2] && !after[3], "pacote cancelado: ficam no ar os 2 mais antigos, os mais novos saem");
await as(db, B, "select public.unpublish_site($1)", [b[0]]);
ok(await isLive("bia-3"), "tirar um do ar libera a vaga para o próximo");
await db.query("update public.subscriptions set status = 'canceled' where user_id = $1", [B.id]);
ok(!(await isLive("bia-2")) && !(await isLive("bia-3")), "plano cancelado sem pacote: nenhum site no ar");

// ── admin ──
const d1 = await site(D, "Admin 1");
ok((await as(db, D, "select public.publish_site($1, 'admin-site') p", [d1]))[0].p.slug === "admin-site", "admin publica sem pacote");

// ── prévia na lista e proteção ──
await db.query("update public.subscriptions set status = 'active' where user_id = $1", [B.id]);
const listB = (await as(db, B, "select public.list_sites() l"))[0].l;
ok(listB[0].preview.theme.colors.primary === "#123456" && listB[0].preview.hero.type === "hero" && listB[0].preview.name.startsWith("Bia"), "lista traz a prévia (tema, abertura e nome)");
ok(/permission denied/.test(await err(as(db, A, "select * from public.hosting_subscriptions"))), "tabela de hospedagem não é legível direto");
ok(/permission denied/.test(await err(as(db, A, "insert into public.hosting_subscriptions (user_id, package, status) values ($1, 'negocios', 'active')", [A.id]))), "ninguém contrata pacote pela API (só o servidor de pagamentos)");
ok(/permission denied/.test(await err(as(db, A, "select public.published_allowance($1)", [A.id]))), "limite interno não é chamável pelo navegador");
ok(!!(await err(db.query("insert into public.payments (id, user_id, plan, gross_cents, net_cents, status, paid_at) values ('h1', $1, 'hospedagem', 1900, 1800, 'received', now())", [A.id]))), "pagamento de hospedagem não entra nas comissões de afiliado");
ok(/invalid_slug/.test(await err(publish(D, d1, "img"))), "endereço /sites/img é reservado");

console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
