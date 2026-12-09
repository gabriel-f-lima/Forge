import { as, createDb } from "./harness.mjs";

let pass = 0, fail = 0;
const ok = (c, m) => {
  if (c) pass++;
  else fail++;
  console.log((c ? "PASS " : "FAIL ") + m);
};
const err = async (p) => { try { await p; return null; } catch (e) { return e.message; } };

const db = await createDb();
const A = { id: "aaaaaaaa-0000-4000-8000-000000000001", email: "ana@teste.com" };   // Builder
const B = { id: "bbbbbbbb-0000-4000-8000-000000000002", email: "bia@teste.com" };   // Forge
const C = { id: "cccccccc-0000-4000-8000-000000000003", email: "caio@teste.com" };  // sem plano
const D = { id: "dddddddd-0000-4000-8000-000000000004", email: "dani@teste.com", aal: "aal2", amr: [{ method: "totp", timestamp: Math.floor(Date.now() / 1000) }] }; // admin com 2 fatores
for (const u of [A, B, C, D]) await db.query("insert into auth.users (id, email) values ($1, $2)", [u.id, u.email]);
await db.query("insert into public.subscriptions (user_id, plan, status) values ($1, 'builder', 'active'), ($2, 'forge', 'active')", [A.id, B.id]);
await db.query("insert into public.admins (user_id) values ($1)", [D.id]);

const doc = (name, confirmed = false, extra = {}) => JSON.stringify({ v: 1, theme: { colors: {} }, business: { name, confirmed }, sections: [], ...extra });
const create = (u, name) => as(db, u, "select public.create_site($1, 'confeitarias', $2::jsonb) id", [name, doc(name)]).then((r) => r[0].id);

// ── criação e limites por plano ──
const s1 = await create(A, "Doce Teste");
await create(A, "Segundo");
ok(/limit_sites_per_day/.test(await err(create(A, "Terceiro"))), "Builder: 3º site no mesmo dia é bloqueado (2/dia)");
ok(/plan_required/.test(await err(create(C, "Sem plano"))), "sem plano não cria site");
ok(/invalid_doc/.test(await err(as(db, B, "select public.create_site('x', null, '{\"v\":2}'::jsonb)"))), "documento fora do formato é recusado");
const big = doc("Grande", false, { pad: "x".repeat(250000) });
ok(/doc_too_large/.test(await err(as(db, B, "select public.create_site('x', null, $1::jsonb)", [big]))), "documento acima de 200 KB é recusado");
const lim = (await as(db, A, "select public.site_limits() l"))[0].l;
ok(lim.plan === "builder" && lim.sites_today === 2 && lim.ai_images_per_site === 5, "site_limits mostra plano e uso do dia");

// ── acesso de estranhos e acesso direto às tabelas ──
ok(/forbidden/.test(await err(as(db, B, "select public.get_site($1)", [s1]))), "outro usuário não lê o site");
ok(/forbidden/.test(await err(as(db, B, "select public.save_site_doc($1, $2::jsonb, 1)", [s1, doc("hack")]))), "outro usuário não salva no site");
ok((await as(db, B, "select public.list_sites() l"))[0].l.every((s) => s.id !== s1), "lista de sites não mostra sites alheios");
ok(/permission denied/.test(await err(as(db, A, "select * from public.sites"))), "tabela sites não é legível direto (nem pelo dono)");
ok(/permission denied/.test(await err(as(db, A, "update public.sites set name = 'x'"))), "tabela sites não é gravável direto");
ok(/permission denied/.test(await err(as(db, null, "select public.get_site($1)", [s1]))), "visitante anônimo não chama funções do editor");
ok(/permission denied/.test(await err(as(db, A, "select public.hit_rate_limit('x', 999, 1)"))), "funções internas não são chamáveis pelo navegador");
ok(/permission denied/.test(await err(as(db, A, "select public.site_plan_limits($1)", [B.id]))), "não dá para consultar o plano de outro usuário");

// ── salvar com controle de revisão ──
const conflict = (await as(db, A, "select public.save_site_doc($1, $2::jsonb, 99) r", [s1, doc("Doce Teste")]))[0].r;
ok(conflict.ok === false && conflict.conflict === true, "revisão desatualizada devolve conflito (não sobrescreve)");
const saved = (await as(db, A, "select public.save_site_doc($1, $2::jsonb, 1) r", [s1, doc("Doce Encanto")]))[0].r;
ok(saved.ok && saved.revision === 2, "salvar com a revisão certa avança a revisão");
ok((await as(db, A, "select public.get_site($1) s", [s1]))[0].s.name === "Doce Encanto", "nome do site acompanha o nome do estabelecimento");

// ── colaboração ──
await as(db, A, "select public.invite_site_member($1, 'BIA@teste.com')", [s1]);
ok(/invalid_email/.test(await err(as(db, A, "select public.invite_site_member($1, 'ana@teste.com')", [s1]))), "não convida a si mesmo");
ok((await as(db, B, "select public.claim_site_invites() n"))[0].n === 1, "convidado vira editor ao entrar com o e-mail");
ok((await as(db, B, "select public.get_site($1) s", [s1]))[0].s.role === "editor", "editor lê o site");
const bsave = (await as(db, B, "select public.save_site_doc($1, $2::jsonb, 2) r", [s1, doc("Doce Encanto")]))[0].r;
ok(bsave.ok, "editor salva alterações");
ok(/forbidden/.test(await err(as(db, B, "select public.publish_site($1, 'x-y')", [s1]))), "editor não publica");
ok(/forbidden/.test(await err(as(db, B, "select public.delete_site($1)", [s1]))), "editor não apaga o site");
ok(/forbidden/.test(await err(as(db, B, "select public.invite_site_member($1, 'z@z.com')", [s1]))), "editor não convida");
const members = (await as(db, B, "select public.list_site_members($1) m", [s1]))[0].m;
ok(members.owner === A.email && members.members.length === 1 && members.invites.length === 0, "editor vê membros mas não os convites pendentes");

// ── publicação (Builder publica só com pacote de hospedagem) ──
ok(/hosting_required/.test(await err(as(db, A, "select public.publish_site($1, 'doce-encanto')", [s1]))), "Builder sem pacote de hospedagem não publica");
await db.query("insert into public.hosting_subscriptions (user_id, package, status) values ($1, 'crescimento', 'active')", [A.id]);
ok(/business_not_confirmed/.test(await err(as(db, A, "select public.publish_site($1, 'doce-encanto')", [s1]))), "não publica sem confirmar os dados com o dono");
await as(db, A, "select public.save_site_doc($1, $2::jsonb, 3)", [s1, doc("Doce Encanto", true)]);
ok(/invalid_slug/.test(await err(as(db, A, "select public.publish_site($1, 'admin')", [s1]))), "endereço reservado é recusado");
ok(/invalid_slug/.test(await err(as(db, A, "select public.publish_site($1, '../x')", [s1]))), "endereço com caracteres inválidos é recusado");
const pub = (await as(db, A, "select public.publish_site($1, 'Doce-Encanto') p", [s1]))[0].p;
ok(pub.slug === "doce-encanto" && pub.number === 1, "publica com endereço normalizado e versão 1");
const live = (await as(db, null, "select public.public_site('doce-encanto') p"))[0].p;
ok(live && live.doc.business.name === "Doce Encanto", "visitante anônimo vê o site publicado");
await as(db, A, "select public.save_site_doc($1, $2::jsonb, 4)", [s1, doc("Rascunho novo", true)]);
ok((await as(db, null, "select public.public_site('doce-encanto') p"))[0].p.doc.business.name === "Doce Encanto", "rascunho não aparece no público até publicar de novo");
ok((await as(db, null, "select public.public_site('segundo') p"))[0].p === null, "site não publicado não aparece");
const sb = await create(B, "Outra");
await as(db, B, "select public.save_site_doc($1, $2::jsonb, 1)", [sb, doc("Outra", true)]);
ok(/slug_taken/.test(await err(as(db, B, "select public.publish_site($1, 'doce-encanto')", [sb]))), "endereço de outro site não pode ser usado");

// ── versões ──
const versions = (await as(db, A, "select public.list_site_versions($1) v", [s1]))[0].v;
ok(versions.length === 1 && versions[0].live && versions[0].author === A.email, "versões mostram a publicada e quem publicou");
await as(db, A, "select public.save_site_version($1)", [s1]);
const rest = (await as(db, A, "select public.restore_site_version($1, 5) r", [versions[0].id]))[0].r;
ok(rest.ok && rest.doc.business.name === "Doce Encanto", "restaurar versão volta o conteúdo para o rascunho");
ok(/permission denied/.test(await err(as(db, A, "select public.insert_site_version($1, 'published')", [s1]))), "criar versão 'publicada' direto pela API é bloqueado");

// ── imagens: cota de fotos com IA do dia (por pessoa) e uploads só em caminho reservado ──
for (let i = 0; i < 10; i++) await as(db, A, "select public.reserve_site_image($1, 'ai', 'webp')", [s1]);
ok(/limit_ai_images_day/.test(await err(as(db, A, "select public.reserve_site_image($1, 'ai', 'webp')", [s1]))), "Builder: 11ª foto com IA do dia é bloqueada (10/dia)");
const today = (await as(db, A, "select public.get_site($1) s", [s1]))[0].s.images_today;
ok(today.used === 10 && today.limit === 10, "o editor recebe as fotos usadas hoje (10 de 10)");
const img = (await as(db, A, "select public.list_site_images($1) l", [s1]))[0].l;
ok(img.length === 0, "reservas sem arquivo não aparecem na biblioteca");
const some = (await db.query("select id from public.site_images where site_id = $1 limit 1", [s1])).rows[0].id;
await as(db, A, "select public.delete_site_image($1)", [some]);
ok(/limit_ai_images_day/.test(await err(as(db, A, "select public.reserve_site_image($1, 'ai', 'webp')", [s1]))), "apagar imagem não devolve foto da cota do dia");
const up = (await as(db, A, "select public.reserve_site_image($1, 'upload', 'jpg') r", [s1]))[0].r;
ok(up.path.startsWith(A.id + "/") && up.path.endsWith(".jpg"), "caminho reservado fica na pasta do dono");
await as(db, A, "insert into storage.objects (bucket_id, name) values ('site-images', $1)", [up.path]);
ok((await as(db, A, "select public.list_site_images($1) l", [s1]))[0].l.length === 1, "imagem enviada aparece na biblioteca");
ok(/row-level security/.test(await err(as(db, A, "insert into storage.objects (bucket_id, name) values ('site-images', $1)", [A.id + "/qualquer.jpg"]))), "storage recusa caminho não reservado");
ok(/row-level security/.test(await err(as(db, C, "insert into storage.objects (bucket_id, name) values ('site-images', $1)", [up.path + "x"]))), "storage recusa upload de quem não reservou");
const bup = (await as(db, B, "select public.reserve_site_image($1, 'upload', 'png') r", [s1]))[0].r;
ok(bup.path.startsWith(A.id + "/"), "editor envia imagem para a pasta (e cota) do dono");
ok(/invalid_image/.test(await err(as(db, A, "select public.reserve_site_image($1, 'upload', 'svg')", [s1]))), "SVG é recusado");

// ── IA de texto: 1 geração por site; volta só com o código do servidor ──
const gen = (await as(db, A, "select public.consume_site_ai_text($1) r", [s1]))[0].r;
ok(typeof gen.token === "string" && gen.runs === 1, "1ª geração devolve o código de devolução ao servidor");
ok(/limit_ai_text/.test(await err(as(db, A, "select public.consume_site_ai_text($1)", [s1]))), "IA de texto: 1 geração por site");
ok((await as(db, A, "select public.release_site_ai_text($1, 'chute') r", [s1]))[0].r === false, "devolver sem o código certo não funciona");
ok((await as(db, A, "select public.release_site_ai_text($1, $2) r", [s1, gen.token]))[0].r === true, "a IA falhou: o servidor devolve a geração");
ok((await as(db, A, "select public.release_site_ai_text($1, $2) r", [s1, gen.token]))[0].r === false, "o mesmo código não devolve duas vezes");
await as(db, A, "select public.consume_site_ai_text($1)", [s1]);
ok(/limit_ai_text/.test(await err(as(db, A, "select public.consume_site_ai_text($1)", [s1]))), "depois de devolvida, dá para gerar de novo só uma vez");
ok(/permission denied|42501/.test(await err(as(db, A, "select ai_text_pending from public.sites"))), "o código guardado não é lido pelo navegador");

// ── frequência (robôs) ──
let blocked = null;
for (let i = 0; i < 125 && !blocked; i++) {
  const rev = (await as(db, B, "select public.get_site($1) s", [sb]))[0].s.revision;
  blocked = await err(as(db, B, "select public.save_site_doc($1, $2::jsonb, $3)", [sb, doc("Outra", true), rev]));
}
ok(/rate_limited/.test(blocked ?? ""), "salvamentos em excesso por minuto são bloqueados");

// ── moderação e exclusão ──
ok(/forbidden/.test(await err(as(db, A, "select public.admin_unpublish_site('doce-encanto')"))), "só admin tira site do ar");
ok((await as(db, D, "select public.admin_published_sites() l"))[0].l.length === 1, "admin vê os sites publicados");
ok((await as(db, D, "select public.admin_unpublish_site('doce-encanto') r"))[0].r === true, "admin tira o site do ar");
ok((await as(db, null, "select public.public_site('doce-encanto') p"))[0].p === null, "site tirado do ar some do público");
await as(db, B, "select public.remove_site_member($1, $2)", [s1, B.id]);
ok(/forbidden/.test(await err(as(db, B, "select public.get_site($1)", [s1]))), "editor que sai perde o acesso");
await as(db, A, "select public.delete_site($1)", [s1]);
ok((await db.query("select count(*)::int n from public.site_versions where site_id = $1", [s1])).rows[0].n === 0, "apagar o site apaga as versões");

console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
