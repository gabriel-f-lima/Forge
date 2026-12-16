import { contrast } from "./color";
import { FONTS, LAYOUTS, SECTION_LABELS, TEXT_SIZES, PADDINGS, type ButtonStyle, type FontId, type SectionType, type SiteDoc, type SiteTheme } from "./doc";
import { applyLayout, nicheInfo, PALETTES, type SitePlan } from "./templates";

/**
 * Estilos FORGE: combinações prontas de paleta, fontes, forma dos botões, cantos e o layout
 * de cada seção, pensadas para os nichos da Prospecção. Sem foto: o estilo muda o visual e
 * mantém os textos e imagens que o site já tem.
 */
export type NicheGroup = "Comida" | "Beleza" | "Moda e casa" | "Eventos e serviços" | "Geral";

export interface SiteStyle {
  id: string;
  name: string;
  mood: string;
  groups: NicheGroup[];
  palette: string;
  fontHeading: FontId;
  fontBody: FontId;
  buttons: ButtonStyle;
  radius: SiteTheme["radius"];
  layouts: Partial<Record<SectionType, string>>;
}

export const SITE_STYLES: SiteStyle[] = [
  {
    id: "cantina",
    name: "Cantina aconchegante",
    mood: "Quente e caseiro: cores de terra, títulos com serifa macia e cardápio em lista.",
    groups: ["Comida"],
    palette: "terra",
    fontHeading: "fraunces",
    fontBody: "dmsans",
    buttons: "block",
    radius: "md",
    layouts: { hero: "immersive", about: "overlap", menu: "list", gallery: "mosaic", features: "lines", testimonials: "cards", contact: "split", cta: "band", footer: "columns" },
  },
  {
    id: "cafe",
    name: "Café de bairro",
    mood: "Claro e tranquilo: creme, letra literária e tudo centralizado.",
    groups: ["Comida"],
    palette: "creme",
    fontHeading: "lora",
    fontBody: "dmsans",
    buttons: "line",
    radius: "lg",
    layouts: { hero: "center", about: "split-right", menu: "center", gallery: "grid", features: "cards", testimonials: "quote", contact: "card", cta: "card", footer: "simple" },
  },
  {
    id: "noite",
    name: "Noite urbana",
    mood: "Escuro e marcante: para hamburguerias, japoneses e bares.",
    groups: ["Comida", "Geral"],
    palette: "noite",
    fontHeading: "bricolage",
    fontBody: "inter",
    buttons: "offset",
    radius: "md",
    layouts: { hero: "cover", about: "quote", menu: "cards", gallery: "strip", features: "cards", testimonials: "cards", contact: "center", cta: "band", footer: "columns" },
  },
  {
    id: "salao",
    name: "Salão leve",
    mood: "Delicado e elegante: rosa, serifa clássica e cantos bem redondos.",
    groups: ["Beleza"],
    palette: "rosa",
    fontHeading: "playfair",
    fontBody: "manrope",
    buttons: "line",
    radius: "lg",
    layouts: { hero: "split-left", features: "cards", about: "split-right", menu: "center", gallery: "strip", testimonials: "quote", contact: "card", cta: "card", footer: "simple" },
  },
  {
    id: "barbearia",
    name: "Barbearia clássica",
    mood: "Grafite e dourado, cantos retos e preços em lista.",
    groups: ["Beleza"],
    palette: "grafite",
    fontHeading: "dmserif",
    fontBody: "inter",
    buttons: "block",
    radius: "none",
    layouts: { hero: "cover", features: "lines", menu: "list", gallery: "mosaic", about: "split", testimonials: "quote", contact: "split", cta: "split", footer: "columns" },
  },
  {
    id: "clinica",
    name: "Clínica serena",
    mood: "Verde-menta, letra limpa e muito respiro: passa cuidado e confiança.",
    groups: ["Beleza", "Geral"],
    palette: "menta",
    fontHeading: "outfit",
    fontBody: "manrope",
    buttons: "block",
    radius: "lg",
    layouts: { hero: "split", features: "cards", about: "split-right", menu: "center", gallery: "grid", testimonials: "cards", contact: "card", cta: "card", footer: "simple" },
  },
  {
    id: "boutique",
    name: "Boutique editorial",
    mood: "Cara de revista: areia, serifa fina, cantos retos e fotos em faixa.",
    groups: ["Moda e casa"],
    palette: "areia",
    fontHeading: "cormorant",
    fontBody: "inter",
    buttons: "line",
    radius: "none",
    layouts: { hero: "immersive", gallery: "strip", about: "split", features: "split", menu: "cards", testimonials: "cards", contact: "split", cta: "split", footer: "columns" },
  },
  {
    id: "atelie",
    name: "Ateliê colorido",
    mood: "Alegre e criativo: coral, letra divertida e galeria em mosaico.",
    groups: ["Moda e casa", "Eventos e serviços"],
    palette: "coral",
    fontHeading: "bricolage",
    fontBody: "nunito",
    buttons: "offset",
    radius: "lg",
    layouts: { hero: "center", gallery: "mosaic", features: "cards", about: "overlap", menu: "cards", testimonials: "cards", contact: "card", cta: "band", footer: "simple" },
  },
  {
    id: "confianca",
    name: "Serviço de confiança",
    mood: "Azul, letra técnica e informação direta: para prestadores de serviço.",
    groups: ["Eventos e serviços", "Geral"],
    palette: "oceano",
    fontHeading: "spacegrotesk",
    fontBody: "dmsans",
    buttons: "block",
    radius: "md",
    layouts: { hero: "split", features: "cards", about: "split-right", menu: "list", gallery: "grid", testimonials: "cards", contact: "center", cta: "band", footer: "columns" },
  },
  {
    id: "pousada",
    name: "Pousada natural",
    mood: "Verde-floresta e dourado, foto grande na abertura: hotéis, pousadas e pet shops.",
    groups: ["Eventos e serviços"],
    palette: "floresta",
    fontHeading: "fraunces",
    fontBody: "manrope",
    buttons: "line",
    radius: "md",
    layouts: { hero: "cover", about: "overlap", gallery: "mosaic", features: "lines", menu: "cards", testimonials: "quote", contact: "split", cta: "card", footer: "columns" },
  },
  {
    id: "chapa",
    name: "Chapa quente",
    mood: "Fundo de carvão, laranja de brasa e títulos de impacto em caixa-alta, como letreiro de lanchonete.",
    groups: ["Comida"],
    palette: "brasa",
    fontHeading: "anton",
    fontBody: "inter",
    buttons: "block",
    radius: "sm",
    layouts: { hero: "immersive", menu: "cards", about: "split-right", gallery: "mosaic", features: "cards", testimonials: "cards", contact: "center", cta: "band", footer: "columns" },
  },
  {
    id: "forno",
    name: "Forno a lenha",
    mood: "Vermelho-tomate, letra de cantina antiga desenhada à mão e cardápio em lista.",
    groups: ["Comida"],
    palette: "tomate",
    fontHeading: "lobster",
    fontBody: "dmsans",
    buttons: "offset",
    radius: "md",
    layouts: { hero: "immersive", features: "lines", about: "overlap", menu: "list", gallery: "mosaic", testimonials: "quote", contact: "split", cta: "band", footer: "columns" },
  },
  {
    id: "tropical",
    name: "Tropical",
    mood: "Roxo de açaí, letra praiana e cantos redondos: açaí, sorvete e sucos.",
    groups: ["Comida"],
    palette: "lavanda",
    fontHeading: "pacifico",
    fontBody: "nunito",
    buttons: "offset",
    radius: "lg",
    layouts: { hero: "split-left", features: "cards", about: "overlap", menu: "cards", gallery: "grid", testimonials: "cards", contact: "card", cta: "band", footer: "simple" },
  },
  {
    id: "doceria",
    name: "Doceria artesanal",
    mood: "Rosa suave, caligrafia de convite e cardápio em cartões: bolos e doces sob encomenda.",
    groups: ["Comida", "Eventos e serviços"],
    palette: "rosa",
    fontHeading: "dancing",
    fontBody: "manrope",
    buttons: "offset",
    radius: "lg",
    layouts: { hero: "split", features: "cards", about: "overlap", menu: "cards", gallery: "grid", testimonials: "quote", contact: "card", cta: "card", footer: "simple" },
  },
  {
    id: "tinta",
    name: "Tinta e agulha",
    mood: "Preto, vermelho e letra de letreiro em caixa-alta: tatuagem, piercing e estúdios.",
    groups: ["Beleza"],
    palette: "carvao",
    fontHeading: "bebas",
    fontBody: "inter",
    buttons: "block",
    radius: "none",
    layouts: { hero: "immersive", gallery: "mosaic", about: "split", menu: "list", features: "lines", testimonials: "cards", contact: "split", cta: "band", footer: "columns" },
  },
  {
    id: "joia",
    name: "Joalheria",
    mood: "Escuro com dourado, letras monumentais e muito respiro: joias, relógios e óticas.",
    groups: ["Moda e casa"],
    palette: "noite",
    fontHeading: "cinzel",
    fontBody: "manrope",
    buttons: "line",
    radius: "none",
    layouts: { hero: "immersive", gallery: "strip", about: "split-right", menu: "cards", features: "lines", testimonials: "quote", contact: "split", cta: "split", footer: "columns" },
  },
  {
    id: "estudio",
    name: "Estúdio criativo",
    mood: "Areia e preto, título largo e ousado e galeria em faixa: fotografia e criação.",
    groups: ["Eventos e serviços", "Moda e casa"],
    palette: "areia",
    fontHeading: "syne",
    fontBody: "inter",
    buttons: "line",
    radius: "sm",
    layouts: { hero: "immersive", gallery: "strip", features: "lines", menu: "cards", about: "split", testimonials: "cards", contact: "center", cta: "band", footer: "simple" },
  },
  {
    id: "patinhas",
    name: "Patinhas",
    mood: "Amarelo alegre, letra arredondada e divertida: pet shops, creches e banho e tosa.",
    groups: ["Eventos e serviços"],
    palette: "citrico",
    fontHeading: "fredoka",
    fontBody: "nunito",
    buttons: "offset",
    radius: "lg",
    layouts: { hero: "split-left", features: "cards", about: "split", menu: "cards", gallery: "grid", testimonials: "cards", contact: "split", cta: "band", footer: "simple" },
  },
];

/** O estilo que mais combina com cada nicho da Prospecção (o resto cai no grupo). */
const NICHE_STYLE: Record<string, string> = {
  restaurantes: "cantina",
  pizzarias: "forno",
  hamburguerias: "chapa",
  japones: "noite",
  confeitarias: "doceria",
  cafeterias: "cafe",
  acai: "tropical",
  saloes: "salao",
  esmalterias: "salao",
  barbearias: "barbearia",
  tatuagem: "tinta",
  estetica: "clinica",
  moda: "boutique",
  oticas: "boutique",
  joias: "joia",
  moveis: "boutique",
  flores: "atelie",
  fotografia: "estudio",
  eventos: "atelie",
  hoteis: "pousada",
  pet: "patinhas",
};
const GROUP_STYLE: Record<NicheGroup, string> = { Comida: "cantina", Beleza: "salao", "Moda e casa": "boutique", "Eventos e serviços": "confianca", Geral: "confianca" };

export const styleById = (id: unknown): SiteStyle | null => SITE_STYLES.find((s) => s.id === id) ?? null;

/** O estilo indicado para o nicho (sem IA): é o primeiro da lista e o padrão se a IA falhar. */
export function nicheStyle(niche: string | null): SiteStyle {
  return styleById(NICHE_STYLE[niche ?? ""]) ?? styleById(GROUP_STYLE[nicheInfo(niche).group as NicheGroup])!;
}

/** Estilos com os do nicho do site primeiro (o indicado na frente) e se cada um é recomendado. */
export function stylesFor(niche: string | null): { style: SiteStyle; recommended: boolean }[] {
  const group = nicheInfo(niche).group as NicheGroup;
  const best = nicheStyle(niche).id;
  const rank = (s: SiteStyle) => (s.id === best ? 2 : s.groups.includes(group) ? 1 : 0);
  return SITE_STYLES.map((style) => ({ style, recommended: rank(style) > 0 })).sort((a, b) => rank(b.style) - rank(a.style));
}

/**
 * Como gerar o visual: "auto" = a IA escolhe um dos estilos FORGE pelo nicho e pelas notas;
 * "livre" = a IA cria cores e fontes só para este site; um id = o estilo que a pessoa escolheu.
 */
export type StyleChoice = "auto" | "livre" | (string & {});
export const parseStyleChoice = (v: unknown): StyleChoice => (v === "livre" ? "livre" : styleById(v) ? (v as string) : "auto");

/** O plano da IA vestido com o estilo: tema e layouts do estilo; ordem e escolha das seções ficam. */
export function planWithStyle(plan: SitePlan, style: SiteStyle): SitePlan {
  const palette = PALETTES[style.palette] ? style.palette : plan.palette;
  return {
    ...plan,
    palette,
    colors: { ...(PALETTES[palette]?.colors ?? plan.colors) },
    fontHeading: style.fontHeading,
    fontBody: style.fontBody,
    buttons: style.buttons,
    radius: style.radius,
    sections: plan.sections.map((s) => ({ type: s.type, layout: style.layouts[s.type] ?? s.layout, ...(s.tone ? { tone: s.tone } : {}) })),
  };
}

/** O site com o estilo aplicado (cópia): tema novo e o layout de cada seção; textos e fotos ficam. */
export function applyStyle(doc: SiteDoc, style: SiteStyle): SiteDoc {
  const next: SiteDoc = structuredClone(doc);
  const palette = PALETTES[style.palette];
  next.theme = {
    palette: palette ? style.palette : doc.theme.palette,
    colors: palette ? { ...palette.colors } : { ...doc.theme.colors },
    fontHeading: style.fontHeading,
    fontBody: style.fontBody,
    buttons: style.buttons,
    radius: style.radius,
    // o estilo muda o visual; as animações escolhidas ficam
    motion: doc.theme.motion,
  };
  for (const section of next.sections) {
    const layout = style.layouts[section.type];
    if (layout) applyLayout(section, layout);
  }
  return next;
}

const FAMILY: Record<FontId, string> = {
  fraunces: "Fraunces",
  playfair: "Playfair Display",
  cormorant: "Cormorant Garamond",
  dmserif: "DM Serif Display",
  lora: "Lora",
  bricolage: "Bricolage Grotesque",
  spacegrotesk: "Space Grotesk",
  outfit: "Outfit",
  archivo: "Archivo",
  inter: "Inter",
  dmsans: "DM Sans",
  manrope: "Manrope",
  nunito: "Nunito",
  anton: "Anton",
  bebas: "Bebas Neue",
  oswald: "Oswald",
  alfaslab: "Alfa Slab One",
  abril: "Abril Fatface",
  righteous: "Righteous",
  bungee: "Bungee",
  cinzel: "Cinzel",
  italiana: "Italiana",
  syne: "Syne",
  unbounded: "Unbounded",
  fredoka: "Fredoka",
  pacifico: "Pacifico",
  lobster: "Lobster",
  yellowtail: "Yellowtail",
  caveat: "Caveat",
  dancing: "Dancing Script",
  marker: "Permanent Marker",
};
export const fontName = (id: FontId) => `${FAMILY[id]} (${FONTS[id].label.toLowerCase()})`;
const BUTTONS: Record<ButtonStyle, string> = { block: "bloco com a seta num quadrado à parte (firme, direto)", offset: "sombra dura deslocada que afunda ao passar o mouse (divertido, chama atenção)", line: "link grande sublinhado que se preenche ao passar o mouse (elegante, editorial)" };
const RADIUS: Record<SiteTheme["radius"], string> = { none: "retos (0px)", sm: "leves (6px)", md: "médios (14px)", lg: "redondos (26px)" };
const layoutLabel = (type: SectionType, id: string) => LAYOUTS[type].find((l) => l.id === id)?.label ?? id;

/** Seções do estilo em uma linha ("Abertura: Imersiva · Cardápio: Lista com preços…"). */
export function styleSections(style: SiteStyle): string {
  return (Object.entries(style.layouts) as [SectionType, string][])
    .filter(([t]) => t !== "footer")
    .slice(0, 4)
    .map(([t, l]) => `${SECTION_LABELS[t]}: ${layoutLabel(t, l).toLowerCase()}`)
    .join(" · ");
}

/**
 * DESIGN.md do site: a direção visual em texto (cores, fontes, formas e seções) para usar
 * com outra IA ou ferramenta. Só o visual: nenhum dado do negócio além do nome.
 */
const MOTION_MD: Record<SiteTheme["motion"], string> = {
  none: "Sem animações: tudo aparece parado.",
  soft: "Animações suaves: a abertura entra com calma e o conteúdo sobe devagar ao rolar a página.",
  lively: "Animações marcantes: abertura com zoom lento e profundidade ao rolar, fotos que se revelam com zoom e detalhes que se movem.",
};

export function designMd(doc: SiteDoc, opts: { name: string; style?: SiteStyle | null }): string {
  const t = doc.theme;
  const c = t.colors;
  const ratio = (a: string, b: string) => `${contrast(a, b).toFixed(1).replace(".", ",")}:1`;
  const rows: [string, string, string][] = [
    ["Fundo", c.bg, "fundo das seções"],
    ["Superfície", c.surface, "cartões e faixas"],
    ["Texto", c.text, "títulos e textos principais"],
    ["Texto suave", c.muted, "legendas e textos de apoio"],
    ["Principal", c.primary, "botões e destaques (uma por tela)"],
    ["Destaque", c.accent, "detalhes e fundos de apoio"],
    ["Texto no principal", c.onPrimary, "texto dentro dos botões"],
  ];
  const sections = doc.sections.filter((s) => !s.hidden);
  return [
    `# DESIGN.md · ${opts.name.trim() || "Site"}`,
    "",
    "Direção visual gerada pela FORGE. Use como guia ao pedir telas para outra IA ou ferramenta: siga as cores, as fontes e as formas abaixo.",
    "",
    "## Estilo",
    "",
    `- Nome: ${opts.style?.name ?? "Personalizado"}`,
    ...(opts.style ? [`- Clima: ${opts.style.mood}`] : []),
    "",
    "## Cores",
    "",
    "| Papel | Cor | Uso |",
    "| --- | --- | --- |",
    ...rows.map(([role, hex, use]) => `| ${role} | \`${hex}\` | ${use} |`),
    "",
    `Contraste: texto sobre fundo ${ratio(c.text, c.bg)}; texto do botão ${ratio(c.onPrimary, c.primary)} (o mínimo para leitura é 4,5:1).`,
    "",
    "## Tipografia",
    "",
    `- Títulos: ${fontName(t.fontHeading)}, peso ${FONTS[t.fontHeading].bold}, espaçamento ${FONTS[t.fontHeading].tracking}.`,
    `- Textos: ${fontName(t.fontBody)}, peso 400.`,
    `- Escala (px): ${Object.values(TEXT_SIZES).join(" / ")}.`,
    "",
    "## Formas",
    "",
    `- Botões: ${BUTTONS[t.buttons]}.`,
    `- Cantos de fotos e cartões: ${RADIUS[t.radius]}.`,
    `- Espaço vertical das seções (px): ${Object.values(PADDINGS).join(" / ")}.`,
    "",
    "## Movimento",
    "",
    `- ${MOTION_MD[t.motion]}`,
    "- Quem pede menos movimento no aparelho (prefers-reduced-motion) vê tudo parado.",
    "",
    "## Seções (na ordem)",
    "",
    ...sections.map((s, i) => `${i + 1}. ${SECTION_LABELS[s.type]}: ${layoutLabel(s.type, s.variant).toLowerCase()}`),
    "",
    "## Regras",
    "",
    "- Site em português, frases curtas e diretas.",
    "- Telefone e WhatsApp sempre fáceis de achar; botão principal sempre na cor Principal.",
    "- Fotos reais do negócio; texto sobre foto só com a foto escurecida.",
    "- Respeite o contraste mínimo de 4,5:1 em todo texto.",
    "",
  ].join("\n");
}
