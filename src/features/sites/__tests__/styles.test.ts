import { applyStyle, designMd, nicheStyle, parseStyleChoice, planWithStyle, SITE_STYLES, stylesFor } from "../styles.ts";
import { contrast } from "../color.ts";
import { BODY_FONT_IDS, FONTS, LAYOUTS, type SectionType } from "../doc.ts";
import { composeSite, defaultContent, defaultPlan, PALETTES, parsePlan, starterDoc } from "../templates.ts";
import { planSchema } from "../ai-schema.ts";

let pass = 0;
let fail = 0;
const ok = (c: boolean, m: string) => {
  if (c) pass++;
  else fail++;
  console.log((c ? "PASS " : "FAIL ") + m);
};

ok(SITE_STYLES.length >= 10 && new Set(SITE_STYLES.map((s) => s.id)).size === SITE_STYLES.length, "10 estilos, sem id repetido");
ok(
  SITE_STYLES.every((s) => PALETTES[s.palette] && (Object.entries(s.layouts) as [SectionType, string][]).every(([t, l]) => LAYOUTS[t].some((x) => x.id === l))),
  "todo estilo usa paleta e layouts que existem",
);
ok(SITE_STYLES.every((s) => contrast(PALETTES[s.palette].colors.text, PALETTES[s.palette].colors.bg) >= 4.5), "texto legível sobre o fundo em todos os estilos");
ok(stylesFor("barbearias")[0].recommended && stylesFor("barbearias")[0].style.groups.includes("Beleza"), "estilos do nicho vêm primeiro");

const doc = starterDoc("Barbearia do Zé", "barbearias");
const before = JSON.stringify(doc);
const style = SITE_STYLES.find((s) => s.id === "barbearia")!;
const next = applyStyle(doc, style);
ok(JSON.stringify(doc) === before, "aplicar não altera o original (cópia)");
ok(next.theme.palette === "grafite" && next.theme.fontHeading === "dmserif" && next.theme.buttons === "block" && next.theme.radius === "none", "tema do estilo aplicado");
ok(next.sections.find((s) => s.type === "hero")?.variant === "cover" && next.sections.find((s) => s.type === "menu")?.variant === "list", "layout de cada seção trocado");
ok(next.sections.length === doc.sections.length && next.business.name === doc.business.name, "seções, textos e dados do negócio ficam");
const textsBefore = JSON.stringify(doc.sections.map((s) => s.nodes.filter((n) => n.kind === "text").map((n) => (n.kind === "text" ? n.text : ""))));
const textsAfter = JSON.stringify(next.sections.map((s) => s.nodes.filter((n) => n.kind === "text").map((n) => (n.kind === "text" ? n.text : ""))));
ok(textsBefore === textsAfter, "textos continuam os mesmos");

const md = designMd(next, { name: "Barbearia do Zé", style });
ok(md.startsWith("# DESIGN.md · Barbearia do Zé") && md.includes("Barbearia clássica") && md.includes(PALETTES.grafite.colors.primary), "DESIGN.md com nome, estilo e cores");
ok(md.includes("DM Serif Display") && md.includes("Botões: bloco com a seta") && md.includes("1. Abertura: foto de fundo"), "DESIGN.md com fontes, formas e seções");
ok(!md.includes(doc.business.phone || "@@") && !/whatsapp\s*:\s*\d/i.test(md), "DESIGN.md não leva dados do negócio além do nome");

// ── estilo escolhido pelo nicho (item 34) ──
ok(nicheStyle("pizzarias").id === "forno" && nicheStyle("restaurantes").id === "cantina" && nicheStyle("barbearias").id === "barbearia" && nicheStyle("hoteis").id === "pousada" && nicheStyle(null).id === "confianca", "cada nicho tem um estilo indicado (e um padrão sem nicho)");
ok(stylesFor("japones")[0].style.id === "noite" && stylesFor("japones")[0].recommended, "o indicado para o nicho vem primeiro na lista");
ok(parseStyleChoice("livre") === "livre" && parseStyleChoice("boutique") === "boutique" && parseStyleChoice("x;drop") === "auto" && parseStyleChoice(undefined) === "auto", "escolha de estilo validada (padrão: a IA escolhe)");
const base = defaultPlan("pizzarias");
const dressed = planWithStyle({ ...base, sections: [{ type: "hero", layout: "split" }, { type: "about", layout: "split" }, { type: "footer", layout: "simple" }] }, style);
ok(dressed.palette === "grafite" && dressed.fontHeading === "dmserif" && dressed.buttons === "block" && dressed.radius === "none" && dressed.colors.bg === PALETTES.grafite.colors.bg, "plano vestido com o tema do estilo");
ok(dressed.sections.map((s) => `${s.type}:${s.layout}`).join(",") === "hero:cover,about:split,footer:columns", "ordem das seções da IA, layout de cada uma do estilo");
const keys = (m: "auto" | "fixed" | "livre") => Object.keys((planSchema(m) as { properties: object }).properties);
ok(keys("auto").includes("style") && keys("auto").includes("styleReason") && !keys("auto").includes("palette"), "modo auto: a IA escolhe o estilo e diz por quê, sem inventar paleta");
ok(!keys("fixed").includes("style") && !keys("fixed").includes("colors") && keys("fixed").includes("images"), "estilo da pessoa: nem estilo nem cores no esquema");
ok(keys("livre").includes("colors") && !keys("livre").includes("style"), "modo livre: cores e fontes só deste site");
ok(["auto", "fixed", "livre"].every((m) => { const sc = planSchema(m as "auto") as { required: string[]; properties: object }; return sc.required.length === Object.keys(sc.properties).length; }), "todo campo do esquema é obrigatório (saída estruturada)");

// ── animações ──
ok(["auto", "fixed", "livre"].every((m) => keys(m as "auto").includes("motion")), "a IA escolhe as animações em todos os modos");
ok(starterDoc("Café", "cafeterias").theme.motion === "none", "site inicial (antes da IA) fica sem animação");
const moving = { ...doc, theme: { ...doc.theme, motion: "lively" as const } };
ok(applyStyle(moving, style).theme.motion === "lively", "trocar de estilo mantém as animações escolhidas");
ok(parsePlan({ motion: "lively" }, null).motion === "lively" && parsePlan({ motion: "rápido" }, null).motion === undefined, "nível da IA validado");
ok(composeSite({ name: "X", plan: { ...defaultPlan(null), motion: "soft" }, content: defaultContent("X", null) }).theme.motion === "soft", "o site gerado leva as animações do plano");
ok(designMd(moving, { name: "X" }).includes("## Movimento") && designMd(moving, { name: "X" }).includes("marcantes"), "DESIGN.md descreve as animações");

// fontes por tipo de negócio
ok(nicheStyle("hamburguerias").fontHeading === "anton" && nicheStyle("acai").fontHeading === "pacifico" && nicheStyle("tatuagem").fontHeading === "bebas" && nicheStyle("joias").fontHeading === "cinzel", "nichos com fonte de título marcante (lanchonete, açaí, tatuagem, joias)");
ok(SITE_STYLES.every((s) => BODY_FONT_IDS.includes(s.fontBody)), "todo estilo usa fonte de leitura no texto");
ok(SITE_STYLES.every((s) => PALETTES[s.palette]), "todo estilo aponta para uma paleta existente");
ok(new Set(SITE_STYLES.map((s) => s.id)).size === SITE_STYLES.length, "ids dos estilos não se repetem");
ok((planSchema("livre").properties.fontBody as { enum: string[] }).enum.every((id) => FONTS[id as keyof typeof FONTS].kind !== "script" && FONTS[id as keyof typeof FONTS].kind !== "display"), "IA só escolhe fonte de leitura para o texto");
ok(parsePlan({ fontHeading: "lobster", fontBody: "lobster" }, "pizzarias").fontBody !== "lobster" && parsePlan({ fontHeading: "lobster", fontBody: "lobster" }, "pizzarias").fontHeading === "lobster", "plano da IA com fonte desenhada no texto é corrigido");
for (const id of ["brasa", "carvao", "tomate"]) {
  const c = PALETTES[id].colors;
  ok(contrast(c.text, c.bg) >= 7 && contrast(c.muted, c.bg) >= 4.5 && contrast(c.onPrimary, c.primary) >= 4.5, `paleta ${id} com contraste AA`);
}

// botões sem repetição: com chamada final, o contato não repete o botão
{
  const withCta = composeSite({ name: "Lume", plan: { ...defaultPlan("pizzarias"), sections: [{ type: "hero", layout: "immersive" }, { type: "contact", layout: "split" }, { type: "cta", layout: "band" }, { type: "footer", layout: "simple" }] }, content: defaultContent("Lume", "pizzarias") });
  const noCta = composeSite({ name: "Lume", plan: { ...defaultPlan("pizzarias"), sections: [{ type: "hero", layout: "immersive" }, { type: "contact", layout: "split" }, { type: "footer", layout: "simple" }] }, content: defaultContent("Lume", "pizzarias") });
  const buttons = (d: typeof withCta, t: string) => d.sections.filter((x) => x.type === t).flatMap((x) => x.nodes).filter((n) => n.kind === "button").length;
  ok(buttons(withCta, "contact") === 0 && buttons(withCta, "cta") === 1 && buttons(withCta, "hero") === 1, "com chamada final: contato sem botão (abertura e chamada final com um cada)");
  ok(buttons(noCta, "contact") === 1, "sem chamada final: o contato mantém o botão");
}

console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
