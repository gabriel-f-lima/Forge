// node --experimental-strip-types src/features/tools/__tests__/tools.test.ts
import { existsSync } from "node:fs";
import { OBJECTIVES, TOOLS } from "../../stack/catalog.ts";
import { CATALOG, CATEGORIES, COMPARISONS, COSTS, KITS, LEVELS, linksOf, priceOf } from "../catalog.ts";
import { categoryCounts, EMPTY, filterTools, parseFilters, toQuery } from "../query.ts";

let pass = 0;
let fail = 0;
function ok(cond: boolean, msg: string) {
  if (cond) pass++;
  else fail++;
  console.log((cond ? "PASS " : "FAIL ") + msg);
}

// ── catálogo ──
const ids = CATALOG.map((t) => t.id);
ok(new Set(ids).size === ids.length, `ids únicos (${ids.length} ferramentas)`);
ok(CATALOG.every((t) => t.id in Object.fromEntries(CATALOG.map((x) => [x.id, 1])) && t.category in CATEGORIES && t.cost in COSTS && t.level in LEVELS), "categoria, custo e nível válidos");
ok(CATALOG.every((t) => t.objectives.length > 0 && t.objectives.every((o) => OBJECTIVES.some((x) => x.id === o))), "cada ferramenta serve a pelo menos um tipo de projeto válido");
ok(CATALOG.every((t) => !t.stack || t.stack in TOOLS), "itens ligados ao Stack Builder existem lá");
ok(CATALOG.every((t) => priceOf(t).length > 3), "toda ferramenta diz como cobra");
ok(CATALOG.every((t) => !!t.stack !== !!t.priceNote), "preço vem do Stack Builder ou do catálogo, nunca dos dois");
ok(CATALOG.every((t) => linksOf(t).every((l) => (l.external ? /^https:\/\/[^\s]+$/.test(l.href) : /^\/[a-z]/.test(l.href)))), "links externos em https; internos começam com /");
ok(CATALOG.every((t) => t.summary.length <= 140 && t.bestFor.length <= 140 && t.watch.length <= 140), "textos curtos (cabem no cartão)");
const guides = CATALOG.flatMap((t) => t.guides ?? []).concat(COMPARISONS.flatMap((c) => (c.guide ? [c.guide] : [])));
ok(guides.every((g) => existsSync(new URL(`../../../content/library/${g}.ts`, import.meta.url))), "guias citados existem na Biblioteca");
ok(Object.values(KITS).every((k) => k.length >= 3 && k.every((id) => ids.includes(id))), "kits por projeto só com ferramentas do catálogo");
ok(OBJECTIVES.every((o) => KITS[o.id]), "todo tipo de projeto tem kit");
ok(COMPARISONS.every((c) => c.tools.length >= 2 && c.tools.length <= 3 && c.tools.every((id) => ids.includes(id))), "comparativos com 2 ou 3 ferramentas do catálogo");
ok(Object.keys(CATEGORIES).every((c) => CATALOG.some((t) => t.category === c)), "nenhuma categoria vazia");
ok(priceOf(CATALOG.find((t) => t.id === "supabase")!) === TOOLS.supabase.costNote, "preço do Supabase igual ao do Stack Builder");

// ── filtros ──
ok(filterTools(EMPTY).length === CATALOG.length, "sem filtros: todas");
ok(filterTools({ ...EMPTY, category: "pagamentos" }).map((t) => t.id).join() === "asaas,stripe,mercado-pago", "categoria pagamentos");
ok(filterTools({ ...EMPTY, br: true }).every((t) => t.br) && filterTools({ ...EMPTY, br: true }).some((t) => t.id === "asaas"), "bom no Brasil");
ok(filterTools({ ...EMPTY, q: "automacao" }).some((t) => t.id === "n8n"), "busca sem acento acha Automação");
ok(filterTools({ ...EMPTY, q: "pix boleto" }).every((t) => t.category === "pagamentos" || /pix/i.test(t.summary + t.bestFor)), "busca com várias palavras exige todas");
ok(filterTools({ ...EMPTY, objective: "site", cost: "gratis" }).every((t) => t.objectives.includes("site") && t.cost === "gratis"), "filtros combinados");
const counts = categoryCounts({ ...EMPTY, category: "ia", cost: "freemium" });
ok(counts.ia === 0 && counts.codigo >= 2, "contagem por categoria ignora a categoria escolhida e respeita o resto");

// ── endereço ──
const f = parseFilters(new URLSearchParams("categoria=pagamentos&custo=venda&nivel=x&projeto=saas&brasil=1&comparar=asaas,stripe,asaas,inexistente,n8n,make&busca=" + "a".repeat(80)));
ok(f.category === "pagamentos" && f.cost === "venda" && f.level === null && f.objective === "saas" && f.br, "lê filtros do endereço e ignora valores inválidos");
ok(f.compare.join() === "asaas,stripe,n8n" && f.q.length === 60, "comparar: sem repetidos, só ids válidos, no máximo 3; busca cortada");
ok(toQuery(parseFilters(new URLSearchParams(toQuery(f)))) === toQuery(f), "endereço vai e volta igual");
ok(toQuery(EMPTY) === "", "sem filtros: endereço limpo");
ok(parseFilters({ categoria: ["a", "b"] }).category === null, "parâmetro repetido não quebra");

console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
