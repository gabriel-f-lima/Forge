import { dateTimeBr, daysInStage, dueText, eventText, matches, nicheLabel, phoneBr, taskIcs, waMessage, waUrl } from "../format.ts";
import type { CrmLead } from "../types.ts";

let pass = 0;
let fail = 0;
const ok = (c: boolean, m: string) => {
  if (c) pass++;
  else fail++;
  console.log((c ? "PASS " : "FAIL ") + m);
};

ok(phoneBr("11988887777") === "(11) 98888-7777" && phoneBr("1133334444") === "(11) 3333-4444" && phoneBr("5511988887777") === "(11) 98888-7777", "telefone formatado (celular, fixo, com 55)");
ok(waUrl("(11) 98888-7777", "Olá")?.startsWith("https://wa.me/5511988887777?text=Ol%C3%A1") === true, "WhatsApp com DDI 55");
ok(waUrl("5511988887777", "x")?.startsWith("https://wa.me/5511988887777") === true && waUrl("123", "x") === null && waUrl(null, "x") === null, "aceita número já com 55; recusa número curto");

const base = { name: "Barbearia Navalha", contact: "Carlos Souza", site_slug: "navalha", site_published: true } as const;
ok(waMessage({ ...base, stage: "proposta" }, "https://forge.test/").includes("https://forge.test/sites/navalha") && waMessage({ ...base, stage: "proposta" }, "https://forge.test").startsWith("Olá, Carlos!"), "proposta com site no ar: manda o link do site");
ok(waMessage({ ...base, stage: "proposta", site_published: false }, "x").includes("proposta"), "proposta sem site no ar: pergunta da proposta");
ok(waMessage({ ...base, stage: "contato", contact: null }, "x").startsWith("Olá! Vi a Barbearia Navalha"), "primeiro contato sem nome: Olá!");

const today = "2026-12-02";
ok(dueText("2026-12-02", today) === "hoje" && dueText("2026-12-03", today) === "amanhã" && dueText("2026-12-01", today) === "ontem", "hoje, amanhã, ontem");
ok(dueText("2026-12-05", today) === "em 3 dias" && dueText("2026-11-25", today) === "há 7 dias" && dueText("2027-02-10", today) === "10/02/2027", "em N dias, há N dias, data em dd/mm/aaaa");
ok(daysInStage("2026-11-20T15:00:00Z", today) === 12 && daysInStage("2026-12-02T02:00:00Z", today) === 1, "dias parado na etapa pelo dia de São Paulo");
ok(/^2 de dez\.? de 2026/.test(dateTimeBr("2026-12-02T17:30:00Z")) && dateTimeBr("2026-12-02T17:30:00Z").includes("14:30"), "data e hora em pt-BR no horário de Brasília");

ok(eventText({ id: 1, kind: "stage", data: { from: "proposta", to: "fechado", auto: true }, created_at: "" }) === "Avançou sozinho: Proposta enviada → Fechado", "histórico: avanço automático");
ok(eventText({ id: 2, kind: "stage", data: { from: "contato", to: "perdido", reason: "Achou caro" }, created_at: "" }) === "Mudou: Primeiro contato → Perdido (Achou caro)", "histórico: perdido com motivo");
ok(eventText({ id: 3, kind: "charge_paid", data: { value_cents: 90000, description: "Site" }, created_at: "" }).replace(/ /g, " ") === "Cobrança paga: R$ 900,00 · Site", "histórico: cobrança paga com valor");
ok(eventText({ id: 4, kind: "created", data: { origin: "site" }, created_at: "" }) === "Cartão criado junto com o site", "histórico: criado junto com o site");

ok(nicheLabel("pizzarias") === "Pizzarias" && nicheLabel("Doceria artesanal") === "Doceria artesanal" && nicheLabel(null) === null, "ramo: id da Prospecção vira nome; texto livre fica");
const lead = { name: "Salão Bela", contact: "Rita", place: "Mooca", niche: "saloes", site_name: null, phone: "11977776666" } as unknown as CrmLead;
ok(matches(lead, "salao") && matches(lead, "MOOCA") && matches(lead, "9777") && !matches(lead, "pizza") && matches(lead, "  "), "busca sem acento e sem caixa (nome, bairro, telefone)");

const ics = taskIcs({ id: "abc", title: "Ligar, mostrar; site", due: "2026-12-31", lead: "Bela", stamp: "20261202T120000Z" });
ok(ics.includes("DTSTART;VALUE=DATE:20261231") && ics.includes("DTEND;VALUE=DATE:20270101"), ".ics: dia inteiro (fim no dia seguinte, virando o ano)");
ok(ics.includes(String.raw`SUMMARY:Ligar\, mostrar\; site · Bela`) && ics.includes("TRIGGER:PT9H") && ics.split("\r\n").length > 10, ".ics: texto escapado, alarme às 9h, quebras CRLF");

console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
