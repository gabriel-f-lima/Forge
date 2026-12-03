import { salesTips, tipAction, tipQuestion } from "../tips.ts";
import type { CrmLead } from "../types.ts";

let pass = 0;
let fail = 0;
const ok = (c: boolean, m: string) => {
  if (c) pass++;
  else fail++;
  console.log((c ? "PASS " : "FAIL ") + m);
};

const today = "2026-12-03";
const lead = (o: Partial<CrmLead> = {}): CrmLead => ({
  id: "1",
  name: "Barbearia Navalha",
  contact: "Carlos Souza",
  phone: "11988887777",
  niche: "barbearias",
  place: "Pinheiros",
  stage: "contato",
  origin: "manual",
  site_id: null,
  site_name: null,
  site_slug: null,
  site_published: false,
  expected_cents: null,
  received_cents: 0,
  priority: false,
  lost_reason: null,
  archived: false,
  created_at: "2026-12-03T12:00:00Z",
  stage_changed_at: "2026-12-03T12:00:00Z",
  open_tasks: 0,
  late_tasks: 0,
  next_due: null,
  notes: 0,
  ...o,
});
const ids = (l: CrmLead) => salesTips(l, today).map((t) => t.id);

ok(ids(lead()).join() === "prever-site", "primeiro contato sem site: chegar com o site pronto");
ok(ids(lead({ site_id: "s", site_slug: "navalha", site_published: true }))[0] === "mostrar-previa" && salesTips(lead({ site_id: "s", site_slug: "navalha", site_published: true }), today)[0].title === "Mande o link do site", "primeiro contato com site no ar: mandar o link");
ok(salesTips(lead({ site_id: "s" }), today)[0].title === "Publique e mostre a prévia", "primeiro contato com site em rascunho: publicar");
ok(ids(lead({ stage_changed_at: "2026-11-25T12:00:00Z" }))[0] === "contato-parado", "contato parado há 8 dias: aparece primeiro");
ok(ids(lead({ stage: "site" })).join() === "pedir-material", "fazendo o site: pedir fotos e horário");
ok(ids(lead({ stage: "site", stage_changed_at: "2026-11-20T12:00:00Z" }))[0] === "site-parado", "site parado há mais de uma semana");
ok(ids(lead({ stage: "proposta" })).join() === "definir-valor,facilitar-sim", "proposta recente sem valor: definir valor e facilitar o sim");
const late = salesTips(lead({ stage: "proposta", expected_cents: 90000, stage_changed_at: "2026-11-28T12:00:00Z" }), today);
ok(late[0].id === "retomar" && late[0].title === "Proposta há 5 dias sem resposta" && late[0].tone === "agora", "proposta parada: retomar hoje");
ok(salesTips(lead({ stage: "proposta", expected_cents: 90000 }), today).find((t) => t.id === "facilitar-sim")!.text.replace(/ /g, " ").includes("R$ 900,00"), "facilitar o sim usa o valor do cartão");
ok(ids(lead({ late_tasks: 2, stage: "site" }))[0] === "atrasada" && salesTips(lead({ late_tasks: 2 }), today)[0].title === "2 tarefas atrasadas", "tarefa atrasada vem primeiro");
ok(ids(lead({ stage: "fechado", late_tasks: 1 })).join() === "depoimento,manutencao", "fechado: depoimento e manutenção (sem cobrar tarefa)");
ok(ids(lead({ stage: "perdido", lost_reason: "Achou caro demais" })).join() === "perdido-preco", "perdido por preço: oferta menor");
ok(ids(lead({ stage: "perdido", lost_reason: "Já tem site com o sobrinho" })).join() === "perdido-tem-site", "perdido porque já tem site");
ok(ids(lead({ stage: "perdido", lost_reason: "Sem resposta" })).join() === "perdido-retomar" && salesTips(lead({ stage: "perdido", lost_reason: "Sem resposta" }), today)[0].title.startsWith("Sumiu"), "perdido sem resposta: outro canal");
ok(ids(lead({ stage: "perdido", lost_reason: "Agora não, talvez ano que vem" })).join() === "perdido-depois", "perdido para depois");
ok(ids(lead({ stage: "perdido", phone: null })).join() === "perdido-retomar", "perdido sem motivo nem telefone: só a porta aberta");
ok(ids(lead({ phone: null })).includes("sem-whatsapp"), "sem WhatsApp: lembra de colocar o número");
const many = salesTips(lead({ stage: "proposta", phone: null, late_tasks: 1, stage_changed_at: "2026-11-20T12:00:00Z" }), today);
ok(many.length === 3 && many[0].tone === "agora" && many[1].tone === "agora", "no máximo 3 dicas, urgentes primeiro");

const q = tipQuestion(lead({ stage: "proposta", site_id: "s", site_name: "Navalha Site", site_slug: "navalha", site_published: true, expected_cents: 90000, stage_changed_at: "2026-11-28T12:00:00Z" }), late[0], today, "https://forge.test/");
ok(q.startsWith("Mandei a proposta há 5 dias") && q.includes("Cliente: Barbearia Navalha") && q.includes("Pessoa de contato: Carlos\n"), "pedido ao Agente: dica + resumo do cliente (só o primeiro nome)");
ok(q.includes("Site no ar: https://forge.test/sites/navalha") && q.includes("Etapa no funil: Proposta enviada (há 5 dias)") && q.includes("Ramo: Barbearias") && q.includes("Nome do site na FORGE: Navalha Site"), "pedido leva o link e o nome do site (para o Agente ler), a etapa e o ramo");
ok(!q.includes("98888") && !q.includes("11988887777"), "pedido não leva o telefone do cliente");
ok(tipQuestion(lead({ stage: "perdido", lost_reason: "Achou caro" }), salesTips(lead({ stage: "perdido", lost_reason: "Achou caro" }), today)[0], today, "x").includes("Motivo de não ter fechado: Achou caro"), "perdido: pedido leva o motivo");
ok(tipQuestion(lead(), salesTips(lead(), today)[0], today, "x").includes("Site: ainda não criei"), "sem site: diz que ainda não criou");

const a1 = tipAction(lead(), salesTips(lead(), today)[0]);
ok(a1?.label === "Criar o site agora" && a1.href.startsWith("/projetos?") && a1.href.endsWith("#novo-site"), "sem site: atalho para criar o site");
const q1 = new URLSearchParams(a1!.href.split("?")[1].split("#")[0]);
ok(q1.get("cliente") === "1" && q1.get("nome") === "Barbearia Navalha" && q1.get("nicho") === "barbearias" && q1.get("de") === "funil", "atalho leva o cartão, o nome e o nicho (site nasce ligado)");
const draftLead = lead({ site_id: "s9" });
ok(tipAction(draftLead, salesTips(draftLead, today)[0])?.href === "/editor/s9", "site em rascunho: atalho para o editor");
const liveLead = lead({ site_id: "s9", site_slug: "x", site_published: true });
ok(tipAction(liveLead, salesTips(liveLead, today)[0]) === null, "site no ar: sem atalho (manda o link)");

console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
