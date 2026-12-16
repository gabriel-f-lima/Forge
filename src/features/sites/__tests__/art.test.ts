import { bandVars, DEFAULT_ART, parseArt, parseTone, resolveTones, type Tone } from "../art.ts";
import { contrast, fixColors } from "../color.ts";
import type { SectionType, TextNode } from "../doc.ts";
import { ANTI_AI_SKILL, AGENT_DESIGN_GUIDE, directorSkills, writerSkills } from "../design-skills.ts";
import { planSchema } from "../ai-schema.ts";
import { composeSite, defaultContent, defaultPlan, PALETTES, parsePlan, starterDoc } from "../templates.ts";
import { planWithStyle, SITE_STYLES } from "../styles.ts";

let pass = 0;
let fail = 0;
const ok = (c: boolean, m: string) => {
  if (c) pass++;
  else fail++;
  console.log((c ? "PASS " : "FAIL ") + m);
};
const S = (type: SectionType, layout: string, tone?: Tone) => ({ type, layout, ...(tone ? { tone } : {}) });

// ── direção de arte vinda da IA ──
ok(JSON.stringify(parseArt(null)) === JSON.stringify(DEFAULT_ART), "sem direção de arte: padrão");
ok(JSON.stringify(parseArt({ typeScale: "editorial", spacing: "airy", eyebrows: "none" })) === JSON.stringify({ typeScale: "editorial", spacing: "airy", eyebrows: "none" }), "direção de arte válida é mantida");
ok(parseArt({ typeScale: "gigante", spacing: 3, eyebrows: "<script>" }).typeScale === "balanced", "valor fora da lista volta ao padrão");
ok(parseTone("inverse") === "inverse" && parseTone("neon") === undefined, "tom fora da lista é descartado");

// ── ritmo de fundos ──
const plain = [S("hero", "split"), S("about", "split"), S("features", "cards"), S("menu", "list"), S("testimonials", "cards"), S("contact", "split"), S("cta", "band"), S("footer", "simple")];
ok(resolveTones(plain).join() === "base,base,soft,base,soft,base,brand,soft", "sem tons da IA: o visual de sempre");
ok(resolveTones([S("hero", "split"), S("about", "quote", "inverse"), S("features", "cards", "brand"), S("footer", "simple")]).join() === "base,inverse,soft,soft", "faixas fortes não ficam coladas");
ok(resolveTones([S("hero", "split", "inverse"), S("about", "quote", "base"), S("features", "cards", "brand"), S("menu", "list", "base"), S("gallery", "mosaic", "inverse"), S("contact", "split", "base"), S("cta", "band", "brand"), S("footer", "simple", "inverse")]).join() === "inverse,base,brand,base,inverse,base,brand,soft", "no máximo 3 faixas fortes (fora a chamada final)");
ok(resolveTones([S("hero", "immersive", "inverse"), S("cta", "card", "brand"), S("contact", "split"), S("cta", "split", "inverse")])[0] === "base", "abertura com foto de fundo ignora o tom");
ok(resolveTones([S("cta", "card", "inverse")])[0] === "base" && resolveTones([S("cta", "split", "brand")])[0] === "soft" && resolveTones([S("cta", "band", "inverse")])[0] === "inverse", "chamada final: cada layout só com os tons que funcionam");
ok(resolveTones([S("about", "split"), S("cta", "band", "brand"), S("footer", "columns", "inverse")]).join() === "base,brand,inverse", "chamada final + rodapé escuro podem ficar juntos");
ok(resolveTones([S("testimonials", "quote", "inverse")])[0] === "soft", "depoimentos (ocultos no começo) não viram faixa forte");

// ── montagem com a direção de arte ──
const name = "Cantina da Nona";
const base = defaultPlan("restaurantes");
const sectionsWithTones = base.sections.map((s) => ({ ...s, tone: (s.type === "about" ? "inverse" : s.type === "footer" ? "inverse" : undefined) as Tone | undefined }));
const docArt = composeSite({ name, plan: { ...base, sections: sectionsWithTones, art: { typeScale: "editorial", spacing: "airy", eyebrows: "none" } }, content: defaultContent(name, "restaurantes") });
const title = (type: SectionType) => docArt.sections.find((s) => s.type === type)?.nodes.find((n): n is TextNode => n.kind === "text" && n.role === "title");
ok(docArt.sections.find((s) => s.type === "about")?.bg === "text" && docArt.sections.at(-1)?.bg === "text", "tom inverse vira faixa escura (fundo na cor do texto)");
ok(title("hero")?.size === 96 && title("features")?.size === "3xl", "editorial: títulos maiores");
ok(docArt.sections.filter((s) => s.type !== "hero" && s.type !== "footer").every((s) => s.padding === "lg"), "airy: mais respiro entre as seções");
ok(docArt.sections.every((s) => !s.nodes.some((n) => n.kind === "text" && n.role === "eyebrow")), "eyebrows none: sem sobretítulos");
const some = composeSite({ name, plan: { ...base, art: { typeScale: "compact", spacing: "tight", eyebrows: "some" } }, content: defaultContent(name, "restaurantes") });
const withEyebrow = some.sections.filter((s) => s.nodes.some((n) => n.kind === "text" && n.role === "eyebrow")).map((s) => s.type);
ok(withEyebrow.every((t) => ["hero", "menu", "contact"].includes(t)) && withEyebrow.includes("hero"), "eyebrows some: só na abertura, cardápio e contato");
ok(some.sections.find((s) => s.type === "features")?.padding === 56, "tight: seções mais juntas");
const compactHero = some.sections[0].nodes.find((n): n is TextNode => n.kind === "text" && n.role === "title");
ok(typeof compactHero?.size === "number" && compactHero.size <= 72, "compact: título da abertura contido");
ok(JSON.stringify(starterDoc(name, "restaurantes").sections.map((s) => [s.type, s.bg, s.padding])) === JSON.stringify(composeSite({ name, plan: defaultPlan("restaurantes"), content: defaultContent(name, "restaurantes") }).sections.map((s) => [s.type, s.bg, s.padding])), "sem direção de arte o site sai como antes");
const parsed = parsePlan({ sections: [{ type: "hero", layout: "split", tone: "inverse" }, { type: "about", layout: "quote", tone: "lol" }, { type: "menu", layout: "list", tone: "brand" }, { type: "contact", layout: "split", tone: "base" }], art: { typeScale: "editorial", spacing: "airy", eyebrows: "some" } }, "restaurantes");
ok(parsed.sections[0].tone === "inverse" && parsed.sections[1].tone === undefined && parsed.art?.typeScale === "editorial", "parsePlan guarda tons e direção de arte válidos");
ok(parsePlan({}, "restaurantes").art === undefined, "parsePlan sem direção de arte não inventa uma");
const styled = planWithStyle(parsed, SITE_STYLES[0]);
ok(styled.sections[0].tone === "inverse" && styled.art?.spacing === "airy", "estilo FORGE mantém os tons e a direção de arte da IA");

// ── contraste garantido nas faixas fortes, em todas as paletas ──
let allText = true;
let allBrand = true;
let allButtons = true;
for (const [id, p] of Object.entries(PALETTES)) {
  const c = fixColors(p.colors);
  const inv = bandVars("text", c)!;
  if (!inv || contrast(inv["--s-text"], c.text) < 4.5 || contrast(inv["--s-muted"], c.text) < 4.5) {
    allText = false;
    console.log("  faixa escura", id);
  }
  if (contrast(inv["--s-primary"], c.text) < 3 || contrast(inv["--s-on-primary"], inv["--s-primary"]) < 4.5) {
    allButtons = false;
    console.log("  botão na faixa escura", id);
  }
  const br = bandVars("primary", c)!;
  if (contrast(br["--s-text"], c.primary) < 4.5 || contrast(br["--s-muted"], c.primary) < 4.5 || contrast(br["--s-on-primary"], br["--s-primary"]) < 4.5 || contrast(br["--s-edge"], br["--s-primary"]) < 3) {
    allBrand = false;
    console.log("  faixa de destaque", id);
  }
}
ok(allText, "faixa escura: texto e texto suave legíveis (4,5:1) em todas as paletas");
ok(allButtons, "faixa escura: botão visível e com texto legível em todas as paletas");
ok(allBrand, "faixa de destaque: textos, botões e a sombra dura dos botões visíveis em todas as paletas");
ok(bandVars("bg", PALETTES.creme.colors) === null && bandVars("surface", PALETTES.noite.colors) === null, "fundos claros não mudam nada");
ok(bandVars("accent", PALETTES.creme.colors) === null, "faixa clara (detalhe em paleta clara) mantém o texto normal");

// ── esquema e skills ──
for (const mode of ["auto", "fixed", "livre"] as const) {
  const sc = planSchema(mode) as { required: string[]; properties: Record<string, { items?: { required: string[] } }> };
  ok(sc.required.includes("art") && !!sc.properties.sections.items?.required.includes("tone"), `esquema (${mode}): direção de arte e tom de cada seção`);
}
ok(directorSkills(true).includes("Skill: paleta própria") && !directorSkills(false).includes("Skill: paleta própria"), "skill de paleta só no modo livre");
ok(["direção de arte", "tipografia", "cor e contraste", "layout e ritmo", "direção de fotografia", "evitar a cara"].every((k) => directorSkills(false).includes(k)), "diretor recebe as skills de direção, tipografia, cor, layout, fotografia e anti-IA");
ok(writerSkills().includes("UX writing") && writerSkills().includes(ANTI_AI_SKILL), "redator recebe texto/UX e a lista anti-IA");
ok(ANTI_AI_SKILL.includes("Bem-vindo") && ANTI_AI_SKILL.includes("roxo-azul"), "lista anti-IA cobre texto e visual");
ok(AGENT_DESIGN_GUIDE.length < 1200 && AGENT_DESIGN_GUIDE.includes("mundo de referência"), "resumo de design para o Agente");
ok(directorSkills(true).length < 9000, "skills cabem no prompt sem exagero");

console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
