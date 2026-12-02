import { applyStyle, designMd, SITE_STYLES, stylesFor } from "../styles.ts";
import { contrast } from "../color.ts";
import { LAYOUTS, type SectionType } from "../doc.ts";
import { PALETTES, starterDoc } from "../templates.ts";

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
ok(next.theme.palette === "grafite" && next.theme.fontHeading === "dmserif" && next.theme.buttons === "square" && next.theme.radius === "none", "tema do estilo aplicado");
ok(next.sections.find((s) => s.type === "hero")?.variant === "cover" && next.sections.find((s) => s.type === "menu")?.variant === "list", "layout de cada seção trocado");
ok(next.sections.length === doc.sections.length && next.business.name === doc.business.name, "seções, textos e dados do negócio ficam");
const textsBefore = JSON.stringify(doc.sections.map((s) => s.nodes.filter((n) => n.kind === "text").map((n) => (n.kind === "text" ? n.text : ""))));
const textsAfter = JSON.stringify(next.sections.map((s) => s.nodes.filter((n) => n.kind === "text").map((n) => (n.kind === "text" ? n.text : ""))));
ok(textsBefore === textsAfter, "textos continuam os mesmos");

const md = designMd(next, { name: "Barbearia do Zé", style });
ok(md.startsWith("# DESIGN.md · Barbearia do Zé") && md.includes("Barbearia clássica") && md.includes(PALETTES.grafite.colors.primary), "DESIGN.md com nome, estilo e cores");
ok(md.includes("DM Serif Display") && md.includes("Botões: retos") && md.includes("1. Abertura: foto de fundo"), "DESIGN.md com fontes, formas e seções");
ok(!md.includes(doc.business.phone || "@@") && !/whatsapp\s*:\s*\d/i.test(md), "DESIGN.md não leva dados do negócio além do nome");

console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
