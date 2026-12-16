import { prospectCategories } from "@/features/prospect/config";
import { applyArt, applyTone, parseArt, parseTone, resolveTones, type ArtDirection, type Tone } from "./art";
import { fixColors } from "./color";
import {
  buttonStyle,
  cleanText,
  BODY_FONT_IDS,
  FONT_IDS,
  layoutIds,
  SECTION_TYPES,
  THEME_RADII,
  uid,
  type Business,
  type ButtonNode,
  type ButtonStyle,
  type FontId,
  type GroupNode,
  type ImageNode,
  type Motion,
  type Section,
  type SectionType,
  type SiteDoc,
  type SiteTheme,
  type TextNode,
  type ThemeColors,
} from "./doc";

// ── paletas (todas passam por fixColors) ─────────────────────────────────

export const PALETTES: Record<string, { label: string; colors: ThemeColors }> = {
  terra: { label: "Terra", colors: { bg: "#faf5ee", surface: "#f0e5d6", text: "#2e2018", muted: "#6e5a4b", primary: "#a8532c", accent: "#e2b48c", onPrimary: "#ffffff" } },
  creme: { label: "Creme", colors: { bg: "#fbf8f2", surface: "#f1ebdf", text: "#2b241d", muted: "#6b6155", primary: "#3d2b1f", accent: "#d8c3a5", onPrimary: "#fbf8f2" } },
  rosa: { label: "Rosa", colors: { bg: "#fff8f6", surface: "#fbe7e4", text: "#43252a", muted: "#7d5a5f", primary: "#c24f66", accent: "#f2b6c0", onPrimary: "#ffffff" } },
  coral: { label: "Coral", colors: { bg: "#fffaf6", surface: "#ffe9dd", text: "#2d1d17", muted: "#72574b", primary: "#d9532f", accent: "#ffc2a6", onPrimary: "#ffffff" } },
  oliva: { label: "Oliva", colors: { bg: "#f7f7f1", surface: "#e8ebdb", text: "#232b20", muted: "#5b6656", primary: "#55702f", accent: "#c8d5a0", onPrimary: "#ffffff" } },
  floresta: { label: "Floresta", colors: { bg: "#f4f6f1", surface: "#e2e9dd", text: "#17261d", muted: "#52645a", primary: "#1f4d36", accent: "#c9a75f", onPrimary: "#ffffff" } },
  menta: { label: "Menta", colors: { bg: "#f3fbf8", surface: "#dcf2e9", text: "#12312a", muted: "#4d7066", primary: "#16805f", accent: "#9fdec5", onPrimary: "#ffffff" } },
  oceano: { label: "Oceano", colors: { bg: "#f5f9fc", surface: "#e1ecf5", text: "#13263a", muted: "#506880", primary: "#1c64a8", accent: "#9cc6ea", onPrimary: "#ffffff" } },
  lavanda: { label: "Lavanda", colors: { bg: "#f9f7fe", surface: "#ece7fa", text: "#272140", muted: "#675f86", primary: "#6a4fc4", accent: "#c8bbf1", onPrimary: "#ffffff" } },
  vinho: { label: "Vinho", colors: { bg: "#fbf6f5", surface: "#f1e2e2", text: "#36161d", muted: "#765860", primary: "#7f1f33", accent: "#d8a2ac", onPrimary: "#ffffff" } },
  areia: { label: "Areia", colors: { bg: "#f6f3ee", surface: "#ebe5db", text: "#1a1917", muted: "#625e58", primary: "#1a1917", accent: "#c9b99f", onPrimary: "#f6f3ee" } },
  citrico: { label: "Cítrico", colors: { bg: "#ffffff", surface: "#fff3d9", text: "#1f1a12", muted: "#665d4f", primary: "#e0761c", accent: "#ffd27a", onPrimary: "#ffffff" } },
  grafite: { label: "Grafite", colors: { bg: "#111214", surface: "#1b1d21", text: "#f2f1ee", muted: "#a5a8ae", primary: "#e7c068", accent: "#34373e", onPrimary: "#111214" } },
  noite: { label: "Noite", colors: { bg: "#0f0e13", surface: "#1b1922", text: "#f6f1e9", muted: "#a8a2b3", primary: "#cba86e", accent: "#2c2937", onPrimary: "#0f0e13" } },
  marinho: { label: "Marinho", colors: { bg: "#0d1626", surface: "#16223a", text: "#eef3fb", muted: "#9fb0c8", primary: "#5fb3ff", accent: "#22324f", onPrimary: "#0d1626" } },
  brasa: { label: "Brasa", colors: { bg: "#121011", surface: "#1d1a18", text: "#f7efe6", muted: "#b3a79c", primary: "#ff6a2b", accent: "#3a2b23", onPrimary: "#121011" } },
  carvao: { label: "Carvão", colors: { bg: "#0e0e0f", surface: "#1a1a1c", text: "#f1efe9", muted: "#a3a09a", primary: "#d22b3b", accent: "#2a2a2d", onPrimary: "#ffffff" } },
  tomate: { label: "Tomate", colors: { bg: "#fbf6ef", surface: "#f3e6d4", text: "#2a1a12", muted: "#6f5848", primary: "#b8321b", accent: "#e9c27a", onPrimary: "#ffffff" } },
};
export const PALETTE_IDS = Object.keys(PALETTES);

// ── peças ────────────────────────────────────────────────────────────────

const ROLE_DEFAULTS: Record<TextNode["role"], Omit<TextNode, "id" | "kind" | "role" | "text">> = {
  eyebrow: { size: "sm", color: "primary", weight: "bold", align: "start", font: "body" },
  title: { size: "2xl", color: "text", weight: "bold", align: "start", font: "heading" },
  subtitle: { size: "lg", color: "muted", weight: "normal", align: "start", font: "body" },
  body: { size: "md", color: "muted", weight: "normal", align: "start", font: "body" },
  caption: { size: "sm", color: "muted", weight: "medium", align: "start", font: "body" },
  price: { size: "md", color: "primary", weight: "bold", align: "start", font: "body" },
};

export const text = (role: TextNode["role"], value: string, extra: Partial<TextNode> = {}): TextNode => ({
  id: uid(),
  kind: "text",
  role,
  text: value,
  ...ROLE_DEFAULTS[role],
  ...extra,
});

export const image = (role: ImageNode["role"], prompt: string, extra: Partial<ImageNode> = {}): ImageNode => ({
  id: uid(),
  kind: "image",
  role,
  src: null,
  alt: "",
  width: "full",
  ratio: role === "hero" ? "4:3" : "1:1",
  radius: "md",
  fit: "cover",
  prompt,
  ...extra,
});

export const button = (label: string, extra: Partial<ButtonNode> = {}): ButtonNode => ({
  id: uid(),
  kind: "button",
  label,
  action: "whatsapp",
  target: "",
  variant: "solid",
  color: "primary",
  size: "md",
  ...extra,
});

export const group = (...children: GroupNode["children"]): GroupNode => ({ id: uid(), kind: "group", children });

// ── nichos ───────────────────────────────────────────────────────────────

type NicheGroup = "Comida" | "Beleza" | "Moda e casa" | "Eventos e serviços" | "Geral";

export function nicheInfo(niche: string | null): { label: string; group: NicheGroup } {
  const category = prospectCategories.find((c) => c.id === niche);
  return { label: category?.label ?? "negócio local", group: (category?.group as NicheGroup) ?? "Geral" };
}

/** Plano visual: paleta, fontes, forma dos botões e o layout de cada seção. */
export interface SitePlan {
  palette: string;
  colors: ThemeColors;
  fontHeading: FontId;
  fontBody: FontId;
  buttons: ButtonStyle;
  radius: SiteTheme["radius"];
  sections: { type: SectionType; layout: string; tone?: Tone }[];
  /** Direção de arte da IA (escala dos títulos, respiro, sobretítulos). Sem ela, o visual padrão. */
  art?: ArtDirection;
  /** Animações que a IA escolheu (a rota de geração zera se o plano do dono não tiver). */
  motion?: Motion;
}

const plan = (palette: string, fontHeading: FontId, fontBody: FontId, buttons: ButtonStyle, radius: SiteTheme["radius"], sections: [SectionType, string][]): SitePlan => ({
  palette,
  colors: PALETTES[palette].colors,
  fontHeading,
  fontBody,
  buttons,
  radius,
  sections: sections.map(([type, layout]) => ({ type, layout })),
});

const PLANS: Record<NicheGroup, SitePlan> = {
  Comida: plan("terra", "fraunces", "dmsans", "offset", "md", [
    ["hero", "immersive"], ["about", "overlap"], ["menu", "list"], ["gallery", "mosaic"], ["features", "lines"], ["testimonials", "cards"], ["contact", "split"], ["cta", "band"], ["footer", "columns"],
  ]),
  Beleza: plan("rosa", "playfair", "manrope", "line", "lg", [
    ["hero", "split-left"], ["features", "cards"], ["about", "split-right"], ["menu", "center"], ["gallery", "strip"], ["testimonials", "quote"], ["contact", "card"], ["cta", "card"], ["footer", "simple"],
  ]),
  "Moda e casa": plan("areia", "cormorant", "inter", "line", "none", [
    ["hero", "immersive"], ["gallery", "strip"], ["about", "split"], ["features", "split"], ["menu", "cards"], ["testimonials", "cards"], ["contact", "split"], ["cta", "split"], ["footer", "columns"],
  ]),
  "Eventos e serviços": plan("oceano", "bricolage", "dmsans", "block", "md", [
    ["hero", "immersive"], ["features", "cards"], ["about", "split-right"], ["menu", "cards"], ["gallery", "grid"], ["testimonials", "cards"], ["contact", "center"], ["cta", "band"], ["footer", "columns"],
  ]),
  Geral: plan("oliva", "outfit", "inter", "block", "md", [
    ["hero", "immersive"], ["about", "split"], ["features", "cards"], ["menu", "list"], ["gallery", "grid"], ["testimonials", "cards"], ["contact", "split"], ["cta", "band"], ["footer", "simple"],
  ]),
};

const NICHE_PALETTE: Record<string, string> = { confeitarias: "rosa", acai: "lavanda", japones: "noite", tatuagem: "grafite", flores: "menta", cafeterias: "creme", sorveterias: "coral", pizzarias: "terra", hamburguerias: "citrico", padarias: "creme", barbearias: "grafite", joias: "noite" };

export function defaultPlan(niche: string | null): SitePlan {
  const base = PLANS[nicheInfo(niche).group];
  const palette = NICHE_PALETTE[niche ?? ""] ?? base.palette;
  return { ...base, palette, colors: PALETTES[palette]?.colors ?? base.colors };
}

// ── conteúdo (o mesmo formato que a IA devolve) ──────────────────────────

export interface SiteContent {
  hero: { eyebrow: string; title: string; subtitle: string; button: string };
  about: { eyebrow: string; title: string; text: string };
  features: { eyebrow: string; title: string; items: { title: string; text: string }[] };
  menu: { eyebrow: string; title: string; subtitle: string; items: { name: string; description: string }[] };
  gallery: { eyebrow: string; title: string; subtitle: string };
  contact: { eyebrow: string; title: string; text: string; button: string };
  cta: { title: string; text: string; button: string };
  footer: { tagline: string };
  images: { hero: string; about: string; gallery: string[] };
  alts: { hero: string; about: string; gallery: string[] };
}

const COPY: Record<NicheGroup, { eyebrow: string; subtitle: string; action: string; features: [string, string][]; menu: string; menuHint: string; cta: string; ctaText: string }> = {
  Comida: {
    eyebrow: "Feito com carinho",
    subtitle: "Sabores preparados com ingredientes selecionados, do jeito que você gosta.",
    action: "Pedir pelo WhatsApp",
    features: [
      ["Ingredientes selecionados", "Cada ingrediente é escolhido para garantir sabor e frescor."],
      ["Feito na hora", "Preparado com calma para chegar perfeito até você."],
      ["Atendimento próximo", "Fale direto com a gente e faça seu pedido do seu jeito."],
    ],
    menu: "Cardápio",
    menuHint: "Alguns dos nossos destaques.",
    cta: "Bateu a vontade?",
    ctaText: "Faça seu pedido pelo WhatsApp e a gente prepara para você.",
  },
  Beleza: {
    eyebrow: "Cuidado e bem-estar",
    subtitle: "Atendimento atencioso para você sair se sentindo ainda melhor.",
    action: "Agendar pelo WhatsApp",
    features: [
      ["Atendimento dedicado", "Cada atendimento é feito com calma e atenção aos detalhes."],
      ["Produtos de qualidade", "Trabalhamos com produtos escolhidos para cuidar de você."],
      ["Ambiente acolhedor", "Um espaço pensado para você relaxar."],
    ],
    menu: "Serviços",
    menuHint: "Conheça o que fazemos.",
    cta: "Reserve seu horário",
    ctaText: "Escolha o melhor dia para você e fale com a gente.",
  },
  "Moda e casa": {
    eyebrow: "Estilo com personalidade",
    subtitle: "Peças escolhidas com cuidado para o seu dia a dia.",
    action: "Falar pelo WhatsApp",
    features: [
      ["Curadoria própria", "Seleção feita a dedo para você encontrar o que procura."],
      ["Atendimento personalizado", "Tire dúvidas e receba indicações direto com a gente."],
      ["Novidades sempre", "Peças novas chegando com frequência."],
    ],
    menu: "Destaques",
    menuHint: "Algumas das nossas peças.",
    cta: "Venha conhecer de perto",
    ctaText: "Fale com a gente e veja as novidades da semana.",
  },
  "Eventos e serviços": {
    eyebrow: "Do seu jeito",
    subtitle: "Atendimento próximo e cuidadoso, do primeiro contato ao resultado.",
    action: "Pedir orçamento",
    features: [
      ["Atendimento próximo", "Conversamos para entender exatamente o que você precisa."],
      ["Cuidado nos detalhes", "Cada trabalho é feito com atenção do começo ao fim."],
      ["Resposta rápida", "Fale com a gente pelo WhatsApp e receba retorno."],
    ],
    menu: "Serviços",
    menuHint: "Conheça o que oferecemos.",
    cta: "Vamos conversar?",
    ctaText: "Conte o que você precisa e receba uma proposta.",
  },
  Geral: {
    eyebrow: "Bem-vindo",
    subtitle: "Conheça o nosso trabalho e fale com a gente.",
    action: "Falar pelo WhatsApp",
    features: [
      ["Atendimento próximo", "Fale direto com quem faz."],
      ["Qualidade", "Trabalho feito com cuidado."],
      ["Confiança", "Compromisso com cada cliente."],
    ],
    menu: "O que fazemos",
    menuHint: "Alguns destaques.",
    cta: "Vamos conversar?",
    ctaText: "Tire suas dúvidas pelo WhatsApp.",
  },
};

const photo = (label: string, what: string) =>
  `Fotografia profissional para o site de ${label.toLowerCase()}: ${what}. Luz natural, composição elegante, cores harmoniosas.`;

/** Conteúdo padrão (sem IA). Textos que só o dono pode confirmar ficam como exemplo. */
export function defaultContent(name: string, niche: string | null): SiteContent {
  const { label, group: g } = nicheInfo(niche);
  const c = COPY[g];
  return {
    hero: { eyebrow: c.eyebrow, title: name, subtitle: c.subtitle, button: c.action },
    about: { eyebrow: "Sobre nós", title: "", text: "" },
    features: { eyebrow: "Por que escolher a gente", title: "O que faz a diferença", items: c.features.map(([title, text]) => ({ title, text })) },
    menu: { eyebrow: c.menu, title: c.menu, subtitle: c.menuHint, items: [] },
    gallery: { eyebrow: "Galeria", title: "Um pouco do nosso dia a dia", subtitle: "" },
    contact: { eyebrow: "Contato", title: "Fale com a gente", text: "Tire dúvidas e faça seu pedido pelo WhatsApp.", button: c.action },
    cta: { title: c.cta, text: c.ctaText, button: c.action },
    footer: { tagline: "Todos os direitos reservados." },
    images: {
      hero: photo(label, "o produto ou o ambiente principal em destaque"),
      about: photo(label, "o ambiente ou os bastidores do trabalho"),
      gallery: [photo(label, "detalhe de um produto ou serviço"), photo(label, "outro produto ou serviço em destaque"), photo(label, "o ambiente ou uma composição bonita")],
    },
    alts: { hero: name, about: `Ambiente de ${name}`, gallery: [] },
  };
}

// ── layouts: alinhamento e cores de cada um ──────────────────────────────

const CENTERED: Partial<Record<SectionType, string[]>> = {
  hero: ["center", "immersive"],
  about: ["quote"],
  features: ["cards", "lines"],
  menu: ["cards", "center"],
  gallery: ["grid", "mosaic", "strip"],
  testimonials: ["cards", "quote"],
  contact: ["center"],
  cta: ["band", "card"],
};
const ITEMS_CENTERED: Partial<Record<SectionType, string[]>> = { menu: ["center"], testimonials: ["quote"] };

/** Ajusta alinhamentos e cores quando o layout de uma seção muda. */
export function applyLayout(section: Section, layout: string): void {
  if (!layoutIds(section.type).includes(layout)) return;
  section.variant = layout;
  const center = CENTERED[section.type]?.includes(layout) ?? false;
  const itemsCenter = ITEMS_CENTERED[section.type]?.includes(layout) ?? false;
  for (const n of section.nodes) {
    if (n.kind === "text") n.align = center ? "center" : "start";
    if (n.kind === "group") for (const c of n.children) if (c.kind === "text") c.align = itemsCenter ? "center" : "start";
  }
  if (section.type === "cta") {
    const onColor = layout === "split" ? null : "onPrimary";
    if (layout === "band") section.bg = "primary";
    else if (section.bg === "primary") section.bg = layout === "split" ? "surface" : "bg";
    for (const n of section.nodes) {
      if (n.kind === "text") n.color = onColor ?? (n.role === "title" ? "text" : "muted");
      if (n.kind === "button") {
        n.color = onColor ?? "primary";
        n.variant = "solid";
      }
    }
  }
}

// ── montagem das seções ──────────────────────────────────────────────────

type Val = { text: string; draft?: boolean };
const draft = (value: string, placeholder: string): Val => (value ? { text: value } : { text: placeholder, draft: true });

function heroSection(c: SiteContent, layout: string): Section["nodes"] {
  const big = layout === "cover" || layout === "center";
  return [
    text("eyebrow", c.hero.eyebrow),
    text("title", c.hero.title, { size: layout === "immersive" ? 96 : big ? "4xl" : 64 }),
    text("subtitle", c.hero.subtitle),
    button(c.hero.button || "Falar pelo WhatsApp", { size: "lg" }),
    image("hero", c.images.hero, { alt: c.alts.hero, ratio: "4:3" }),
  ];
}

function buildNodes(type: SectionType, layout: string, c: SiteContent, name: string): Section["nodes"] {
  switch (type) {
    case "hero":
      return heroSection(c, layout);
    case "about": {
      const title = draft(c.about.title, `Conheça a ${name}`);
      const body = draft(c.about.text, "Conte aqui a história do negócio: como começou, o que faz de especial e quem está por trás. Combine esse texto com o dono.");
      return [
        text("eyebrow", c.about.eyebrow || "Sobre nós"),
        text("title", title.text, { draft: title.draft, ...(layout === "quote" ? { size: "3xl" } : {}) }),
        text("body", body.text, { draft: body.draft, size: layout === "quote" ? "lg" : "md" }),
        image("content", c.images.about, { alt: c.alts.about }),
      ];
    }
    case "features":
      return [
        text("eyebrow", c.features.eyebrow),
        text("title", c.features.title),
        ...c.features.items.slice(0, 6).map((i) => group(text("title", i.title, { size: "lg" }), text("body", i.text))),
      ];
    case "menu": {
      const items: { name: Val; description: Val }[] = c.menu.items.length
        ? c.menu.items.slice(0, 8).map((i) => ({ name: { text: i.name }, description: { text: i.description } }))
        : [1, 2, 3, 4].map((i) => ({ name: { text: `Item ${i}`, draft: true }, description: { text: "Descrição curta do item.", draft: true } }));
      return [
        text("eyebrow", c.menu.eyebrow),
        text("title", c.menu.title),
        ...(c.menu.subtitle ? [text("subtitle", c.menu.subtitle)] : []),
        ...items.map((i) =>
          group(
            text("title", i.name.text, { size: layout === "center" ? "xl" : "lg", draft: i.name.draft }),
            text("body", i.description.text, { draft: i.description.draft }),
            // preço só o dono sabe: sempre exemplo
            text("price", "R$ 0,00", { draft: true }),
          ),
        ),
      ];
    }
    case "gallery":
      return [
        text("eyebrow", c.gallery.eyebrow),
        text("title", c.gallery.title),
        ...(c.gallery.subtitle ? [text("subtitle", c.gallery.subtitle)] : []),
        ...[0, 1, 2].map((i) => image("thumb", c.images.gallery[i] ?? c.images.gallery[0] ?? "", { alt: c.alts.gallery[i] ?? "" })),
      ];
    case "testimonials":
      return [
        text("eyebrow", "Depoimentos"),
        text("title", "O que dizem os clientes"),
        ...[1, 2, 3].map(() =>
          group(
            text("body", "Peça um depoimento real a um cliente e cole aqui.", { size: "lg", color: "text", draft: true }),
            text("caption", "Nome do cliente", { draft: true }),
          ),
        ),
      ];
    case "contact":
      return [text("eyebrow", c.contact.eyebrow), text("title", c.contact.title), text("subtitle", c.contact.text), button(c.contact.button || "Falar pelo WhatsApp")];
    case "cta":
      return [text("title", c.cta.title, { size: "3xl" }), ...(c.cta.text ? [text("subtitle", c.cta.text)] : []), button(c.cta.button || "Falar pelo WhatsApp", { size: "lg" })];
    case "footer":
      return [text("caption", c.footer.tagline || "Todos os direitos reservados.")];
  }
}

const SECTION_BG: Partial<Record<SectionType, Section["bg"]>> = { features: "surface", testimonials: "surface", footer: "surface", cta: "primary" };

export function buildSection(type: SectionType, layout: string, content: SiteContent, name: string): Section {
  const valid = layoutIds(type).includes(layout) ? layout : layoutIds(type)[0];
  const section: Section = {
    id: uid(),
    type,
    variant: valid,
    bg: SECTION_BG[type] ?? "bg",
    padding: type === "footer" ? "sm" : type === "hero" ? "lg" : "md",
    hidden: type === "testimonials", // só aparece com depoimentos reais
    nodes: buildNodes(type, valid, content, name),
  };
  applyLayout(section, valid);
  return section;
}

/** Nova seção para "Adicionar seção" (conteúdo padrão do nicho). */
export function newSection(type: SectionType, layout: string, doc: SiteDoc, niche: string | null): Section {
  const name = doc.business.name || "Seu negócio";
  const section = buildSection(type, layout, defaultContent(name, niche), name);
  section.hidden = false;
  return section;
}

/** Ordem final: abertura primeiro, rodapé por último, contato e depoimentos sempre presentes. */
function normalizeOrder(sections: SitePlan["sections"]): SitePlan["sections"] {
  const seen = new Set<SectionType>();
  const list = sections.filter((s) => SECTION_TYPES.includes(s.type) && !seen.has(s.type) && seen.add(s.type) && s.type !== "hero" && s.type !== "footer");
  const hero = sections.find((s) => s.type === "hero") ?? { type: "hero" as const, layout: "split" };
  const footer = sections.find((s) => s.type === "footer") ?? { type: "footer" as const, layout: "simple" };
  if (!list.some((s) => s.type === "contact")) list.push({ type: "contact", layout: "split" });
  if (!list.some((s) => s.type === "testimonials")) list.splice(Math.max(0, list.findIndex((s) => s.type === "contact")), 0, { type: "testimonials", layout: "cards" });
  return [hero, ...list, footer];
}

const emptyBusiness = (name: string): Business => ({ name, phone: "", whatsapp: "", email: "", address: "", instagram: "", hours: "", confirmed: false });

/** Monta o site inteiro a partir de um plano visual e do conteúdo (da IA ou padrão). */
export function composeSite(input: { name: string; plan: SitePlan; content: SiteContent; business?: Business }): SiteDoc {
  const { name, plan: p, content } = input;
  return {
    v: 1,
    theme: {
      palette: PALETTES[p.palette] ? p.palette : "",
      colors: fixColors(p.colors),
      fontHeading: p.fontHeading,
      fontBody: p.fontBody,
      radius: p.radius,
      buttons: p.buttons,
      motion: p.motion ?? "none",
    },
    business: input.business ?? emptyBusiness(name),
    sections: composeSections(p, content, name),
  };
}

/** Seções na ordem final, com o tom de fundo de cada uma e a direção de arte aplicada. */
function composeSections(p: SitePlan, content: SiteContent, name: string): Section[] {
  const ordered = normalizeOrder(p.sections);
  const tones = resolveTones(ordered);
  const hasCta = ordered.some((s) => s.type === "cta");
  return ordered.map((s, i) => {
    const section = buildSection(s.type, s.layout, content, name);
    // com chamada final no site, o contato não repete o botão: já lista WhatsApp, telefone e endereço
    if (hasCta && section.type === "contact") section.nodes = section.nodes.filter((n) => n.kind !== "button");
    applyTone(section, tones[i]);
    if (p.art) applyArt(section, p.art);
    return section;
  });
}

/**
 * Ao gerar de novo, as fotos que já estavam no site (geradas ou enviadas) vão para
 * as seções novas do mesmo tipo, na mesma ordem: nada se perde e o limite de
 * imagens com IA não é gasto de novo.
 */
export function carryOverImages(from: SiteDoc, to: SiteDoc): void {
  const pool = new Map<SectionType, { src: string; alt: string }[]>();
  for (const s of from.sections) {
    for (const n of s.nodes.flatMap((x) => (x.kind === "group" ? x.children : [x]))) {
      if (n.kind === "image" && n.src) pool.set(s.type, [...(pool.get(s.type) ?? []), { src: n.src, alt: n.alt }]);
    }
  }
  for (const s of to.sections) {
    const list = pool.get(s.type);
    for (const n of s.nodes.flatMap((x) => (x.kind === "group" ? x.children : [x]))) {
      const next = n.kind === "image" && !n.src ? list?.shift() : undefined;
      if (next && n.kind === "image") {
        n.src = next.src;
        n.alt = n.alt || next.alt;
      }
    }
  }
}

/** Site inicial a partir do nome e do nicho (os outros dados vêm da conversa com o dono). */
export function starterDoc(name: string, niche: string | null): SiteDoc {
  return composeSite({ name, plan: defaultPlan(niche), content: defaultContent(name, niche) });
}

// ── validação do que vem da IA ───────────────────────────────────────────

const HEX = /^#[0-9a-f]{6}$/i;
type Raw = Record<string, unknown>;
const o = (v: unknown): Raw => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const t = (v: unknown, max = 200) => cleanText(v, max);
const oneOf = <T extends string>(v: unknown, list: readonly T[], fallback: T): T => (typeof v === "string" && (list as readonly string[]).includes(v) ? (v as T) : fallback);

/** Plano visual da IA validado; o que vier fora do formato cai no padrão do nicho. */
export function parsePlan(raw: unknown, niche: string | null): SitePlan {
  const base = defaultPlan(niche);
  const r = o(raw);
  const palette = oneOf(r.palette, PALETTE_IDS, base.palette);
  const rc = o(r.colors);
  const keys = Object.keys(PALETTES[palette].colors) as (keyof ThemeColors)[];
  const custom = keys.every((k) => typeof rc[k] === "string" && HEX.test(rc[k] as string));
  const sections = arr(r.sections)
    .map((s) => ({ type: o(s).type, layout: o(s).layout, tone: parseTone(o(s).tone) }))
    .filter((s): s is { type: SectionType; layout: string; tone: Tone | undefined } => typeof s.type === "string" && (SECTION_TYPES as readonly string[]).includes(s.type) && typeof s.layout === "string")
    .map((s) => ({ type: s.type, layout: layoutIds(s.type).includes(s.layout) ? s.layout : layoutIds(s.type)[0], ...(s.tone ? { tone: s.tone } : {}) }));
  return {
    palette,
    colors: custom ? (Object.fromEntries(keys.map((k) => [k, (rc[k] as string).toLowerCase()])) as ThemeColors) : PALETTES[palette].colors,
    fontHeading: oneOf(r.fontHeading, FONT_IDS, base.fontHeading),
    fontBody: oneOf(r.fontBody, BODY_FONT_IDS, base.fontBody),
    buttons: buttonStyle(r.buttons, base.buttons),
    radius: oneOf(r.radius, THEME_RADII, base.radius),
    sections: sections.length >= 4 ? sections : base.sections,
    ...(r.art && typeof r.art === "object" ? { art: parseArt(r.art) } : {}),
    ...(r.motion === "soft" || r.motion === "lively" ? { motion: r.motion } : {}),
  };
}

/** Conteúdo da IA validado e cortado nos limites (nunca confiamos no formato). */
export function parseContent(raw: unknown, fallback: SiteContent): SiteContent {
  const r = o(raw);
  const hero = o(r.hero);
  const about = o(r.about);
  const features = o(r.features);
  const menu = o(r.menu);
  const gallery = o(r.gallery);
  const contact = o(r.contact);
  const cta = o(r.cta);
  const images = o(r.images);
  const alts = o(r.alts);
  const or = (v: string, f: string) => v || f;
  const featureItems = arr(features.items).slice(0, 6).map((i) => ({ title: t(o(i).title, 80), text: t(o(i).text, 300) })).filter((i) => i.title);
  return {
    hero: { eyebrow: t(hero.eyebrow, 60), title: or(t(hero.title, 120), fallback.hero.title), subtitle: or(t(hero.subtitle, 300), fallback.hero.subtitle), button: or(t(hero.button, 40), fallback.hero.button) },
    about: { eyebrow: or(t(about.eyebrow, 60), "Sobre nós"), title: t(about.title, 120), text: cleanText(about.text, 900, true) },
    features: { eyebrow: t(features.eyebrow, 60), title: or(t(features.title, 120), fallback.features.title), items: featureItems.length >= 2 ? featureItems : fallback.features.items },
    menu: {
      eyebrow: t(menu.eyebrow, 60),
      title: or(t(menu.title, 80), fallback.menu.title),
      subtitle: t(menu.subtitle, 200),
      items: arr(menu.items).slice(0, 8).map((i) => ({ name: t(o(i).name, 80), description: t(o(i).description, 240) })).filter((i) => i.name),
    },
    gallery: { eyebrow: t(gallery.eyebrow, 60), title: or(t(gallery.title, 80), fallback.gallery.title), subtitle: t(gallery.subtitle, 200) },
    contact: { eyebrow: or(t(contact.eyebrow, 60), "Contato"), title: or(t(contact.title, 120), fallback.contact.title), text: or(t(contact.text, 240), fallback.contact.text), button: or(t(contact.button, 40), fallback.contact.button) },
    cta: { title: or(t(cta.title, 120), fallback.cta.title), text: t(cta.text, 240), button: or(t(cta.button, 40), fallback.cta.button) },
    footer: { tagline: or(t(o(r.footer).tagline, 140), fallback.footer.tagline) },
    images: {
      hero: or(t(images.hero, 400), fallback.images.hero),
      about: or(t(images.about, 400), fallback.images.about),
      gallery: [0, 1, 2].map((i) => or(t(arr(images.gallery)[i], 400), fallback.images.gallery[i])),
    },
    alts: { hero: t(alts.hero, 160), about: t(alts.about, 160), gallery: arr(alts.gallery).slice(0, 3).map((a) => t(a, 160)) },
  };
}
