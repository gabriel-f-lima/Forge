/**
 * Documento de um site: a estrutura que o editor altera e o renderizador desenha.
 * Tudo que entra (navegador, banco, IA) passa por `parseSiteDoc`, que descarta o
 * que estiver fora do formato. Nada daqui vira HTML cru: textos são texto, cores
 * só hexadecimais, links só http(s) e imagens só caminhos do nosso armazenamento.
 */

export const COLOR_TOKENS = ["bg", "surface", "text", "muted", "primary", "accent", "onPrimary"] as const;
export type ColorToken = (typeof COLOR_TOKENS)[number];
export type ThemeColors = Record<ColorToken, string>;

export const COLOR_LABELS: Record<ColorToken, string> = {
  bg: "Fundo",
  surface: "Fundo alternativo",
  text: "Texto",
  muted: "Texto suave",
  primary: "Destaque",
  accent: "Detalhe",
  onPrimary: "Texto sobre destaque",
};

/** Tamanhos prontos (px no desktop; títulos diminuem no celular). */
export const TEXT_SIZES = { sm: 14, md: 17, lg: 21, xl: 28, "2xl": 40, "3xl": 56, "4xl": 72 } as const;
export const IMAGE_WIDTHS = { sm: 40, md: 60, lg: 80, full: 100 } as const;
export const PADDINGS = { sm: 40, md: 72, lg: 112 } as const;
/** Limites dos controles livres. */
export const FREE = { text: [12, 96], image: [20, 100], padding: [0, 240] } as const;

export type TextSize = keyof typeof TEXT_SIZES | number;
export type ImageWidth = keyof typeof IMAGE_WIDTHS | number;
export type Padding = keyof typeof PADDINGS | number;

export const RATIOS = ["auto", "1:1", "4:3", "3:2", "16:9", "3:4"] as const;
export const RADII = ["none", "sm", "md", "lg", "full"] as const;
export const THEME_RADII = ["none", "sm", "md", "lg"] as const;

const SERIF = 'Georgia, Cambria, "Times New Roman", serif';
const SANS = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
const CONDENSED = 'Impact, "Arial Narrow", ui-sans-serif, sans-serif';
const SCRIPT = '"Brush Script MT", "Segoe Script", cursive';

/**
 * Tipo de fonte: serif e sans servem para títulos e textos; display (títulos de
 * impacto, retrô, monumentais) e script (desenhadas à mão) só para títulos.
 */
export type FontKind = "serif" | "sans" | "display" | "script";
export interface FontDef {
  label: string;
  stack: string;
  /** Peso dos títulos em negrito (400 nas fontes de um peso só: nada de negrito falso). */
  bold: number;
  /** Espaçamento dos títulos grandes (0 nas manuscritas, que têm letras ligadas). */
  tracking: string;
  kind: FontKind;
  /** Títulos em caixa-alta (fontes de letreiro). */
  caps?: boolean;
  /** Altura de linha extra nos títulos (manuscritas têm hastes longas; condensadas, menos). */
  lead?: number;
}

/** Fontes dos sites (arquivos em assets/fonts/sites, carregados por fonts.ts). */
const FONT_DEFS = {
  fraunces: { label: "Acolhedora", stack: `var(--sf-fraunces), ${SERIF}`, bold: 600, tracking: "-0.02em", kind: "serif" },
  playfair: { label: "Elegante", stack: `var(--sf-playfair), ${SERIF}`, bold: 600, tracking: "-0.01em", kind: "serif" },
  cormorant: { label: "Sofisticada", stack: `var(--sf-cormorant), ${SERIF}`, bold: 600, tracking: "-0.01em", kind: "serif" },
  dmserif: { label: "Clássica", stack: `var(--sf-dmserif), ${SERIF}`, bold: 400, tracking: "-0.01em", kind: "serif" },
  lora: { label: "Literária", stack: `var(--sf-lora), ${SERIF}`, bold: 600, tracking: "-0.01em", kind: "serif" },
  bricolage: { label: "Criativa", stack: `var(--sf-bricolage), ${SANS}`, bold: 700, tracking: "-0.03em", kind: "sans" },
  spacegrotesk: { label: "Tecnológica", stack: `var(--sf-spacegrotesk), ${SANS}`, bold: 600, tracking: "-0.03em", kind: "sans" },
  outfit: { label: "Geométrica", stack: `var(--sf-outfit), ${SANS}`, bold: 600, tracking: "-0.02em", kind: "sans" },
  archivo: { label: "Marcante", stack: `var(--font-archivo), ${SANS}`, bold: 800, tracking: "-0.02em", kind: "sans" },
  inter: { label: "Neutra", stack: `var(--sf-inter), ${SANS}`, bold: 700, tracking: "-0.025em", kind: "sans" },
  dmsans: { label: "Moderna", stack: `var(--sf-dmsans), ${SANS}`, bold: 700, tracking: "-0.02em", kind: "sans" },
  manrope: { label: "Limpa", stack: `var(--sf-manrope), ${SANS}`, bold: 700, tracking: "-0.02em", kind: "sans" },
  nunito: { label: "Amigável", stack: `var(--sf-nunito), ${SANS}`, bold: 800, tracking: "-0.01em", kind: "sans" },
  // títulos de impacto
  anton: { label: "Impacto", stack: `var(--sf-anton), ${CONDENSED}`, bold: 400, tracking: "0.01em", kind: "display", caps: true, lead: -0.04 },
  bebas: { label: "Letreiro", stack: `var(--sf-bebas), ${CONDENSED}`, bold: 400, tracking: "0.03em", kind: "display", caps: true, lead: -0.06 },
  oswald: { label: "Condensada", stack: `var(--sf-oswald), ${CONDENSED}`, bold: 600, tracking: "-0.005em", kind: "display" },
  alfaslab: { label: "Encorpada", stack: `var(--sf-alfaslab), ${SERIF}`, bold: 400, tracking: "-0.01em", kind: "display", lead: 0.02 },
  abril: { label: "Revista", stack: `var(--sf-abril), ${SERIF}`, bold: 400, tracking: "-0.01em", kind: "display" },
  righteous: { label: "Retrô", stack: `var(--sf-righteous), ${SANS}`, bold: 400, tracking: "0em", kind: "display", lead: 0.02 },
  bungee: { label: "Placa", stack: `var(--sf-bungee), ${SANS}`, bold: 400, tracking: "0.02em", kind: "display", caps: true },
  cinzel: { label: "Monumental", stack: `var(--sf-cinzel), ${SERIF}`, bold: 600, tracking: "0.06em", kind: "display", caps: true, lead: 0.04 },
  italiana: { label: "Delicada", stack: `var(--sf-italiana), ${SERIF}`, bold: 400, tracking: "0.02em", kind: "display", lead: 0.04 },
  syne: { label: "Ousada", stack: `var(--sf-syne), ${SANS}`, bold: 700, tracking: "-0.02em", kind: "display" },
  unbounded: { label: "Larga", stack: `var(--sf-unbounded), ${SANS}`, bold: 700, tracking: "-0.03em", kind: "display", lead: 0.06 },
  fredoka: { label: "Divertida", stack: `var(--sf-fredoka), ${SANS}`, bold: 600, tracking: "-0.01em", kind: "display", lead: 0.02 },
  // desenhadas à mão
  pacifico: { label: "Praiana", stack: `var(--sf-pacifico), ${SCRIPT}`, bold: 400, tracking: "0em", kind: "script", lead: 0.28 },
  lobster: { label: "Vintage", stack: `var(--sf-lobster), ${SCRIPT}`, bold: 400, tracking: "0em", kind: "script", lead: 0.12 },
  yellowtail: { label: "Pincelada", stack: `var(--sf-yellowtail), ${SCRIPT}`, bold: 400, tracking: "0em", kind: "script", lead: 0.14 },
  caveat: { label: "Manuscrita", stack: `var(--sf-caveat), ${SCRIPT}`, bold: 700, tracking: "0em", kind: "script" },
  dancing: { label: "Caligrafia", stack: `var(--sf-dancing), ${SCRIPT}`, bold: 700, tracking: "0em", kind: "script", lead: 0.12 },
  marker: { label: "Marcador", stack: `var(--sf-marker), ${SCRIPT}`, bold: 400, tracking: "0em", kind: "script", lead: 0.1 },
} satisfies Record<string, FontDef>;
export type FontId = keyof typeof FONT_DEFS;
export const FONTS: Record<FontId, FontDef> = FONT_DEFS;
export const FONT_IDS = Object.keys(FONTS) as FontId[];
/** Fontes boas para texto corrido (as de título e as desenhadas ficam só nos títulos). */
export const BODY_FONT_IDS = FONT_IDS.filter((id) => FONTS[id].kind === "serif" || FONTS[id].kind === "sans");
export const FONT_KIND_LABELS: Record<FontKind, string> = { serif: "Com serifa", sans: "Sem serifa", display: "De impacto", script: "Desenhadas à mão" };
/** Nomes das versões anteriores do editor. */
const LEGACY_FONTS: Record<string, FontId> = { sans: "inter", geist: "dmsans", serif: "fraunces", elegant: "playfair", rounded: "nunito" };

/**
 * Formas dos botões, cada uma com cara própria (nada de pílula genérica com sombra suave):
 * "block" = retângulo com a seta num quadrado à parte, "offset" = borda e sombra dura deslocada
 * que afunda no hover, "line" = link grande sublinhado que se preenche no hover.
 */
export const BUTTON_STYLES = ["block", "offset", "line"] as const;
export type ButtonStyle = (typeof BUTTON_STYLES)[number];
/** Sites salvos com as formas antigas: pílula vira sombra marcada; arredondado e reto viram bloco. */
const LEGACY_BUTTONS: Record<string, ButtonStyle> = { pill: "offset", rounded: "block", square: "block" };
export function buttonStyle(v: unknown, fallback: ButtonStyle = "block"): ButtonStyle {
  if (typeof v !== "string") return fallback;
  if ((BUTTON_STYLES as readonly string[]).includes(v)) return v as ButtonStyle;
  return Object.hasOwn(LEGACY_BUTTONS, v) ? LEGACY_BUTTONS[v] : fallback;
}

/**
 * Animações do site (só CSS, sem custo por visita): "soft" faz o conteúdo aparecer ao rolar;
 * "lively" soma zoom nas fotos, profundidade na abertura e detalhes que se movem.
 * Liberadas nos planos Builder e Forge (o editor e a geração conferem o plano do dono).
 */
export const MOTIONS = ["none", "soft", "lively"] as const;
export type Motion = (typeof MOTIONS)[number];
export const MOTION_LABELS: Record<Motion, string> = { none: "Sem animação", soft: "Suaves", lively: "Marcantes" };
/** Planos (do dono do site) que têm animações. */
export const MOTION_PLANS: readonly string[] = ["builder", "forge"];
/** Planos (do dono do site) com vídeo na abertura (a IA anima a foto). Os mesmos das animações. */
export const VIDEO_PLANS = MOTION_PLANS;
/** Aberturas com foto de fundo, as únicas que mostram o vídeo. */
export const VIDEO_LAYOUTS: readonly string[] = ["immersive", "cover"];

export const SECTION_TYPES = ["hero", "about", "features", "gallery", "menu", "testimonials", "contact", "cta", "footer"] as const;
export type SectionType = (typeof SECTION_TYPES)[number];
export const SECTION_LABELS: Record<SectionType, string> = {
  hero: "Abertura",
  about: "Sobre",
  features: "Destaques",
  gallery: "Galeria",
  menu: "Cardápio / serviços",
  testimonials: "Depoimentos",
  contact: "Contato",
  cta: "Chamada final",
  footer: "Rodapé",
};

/** Layouts de cada tipo de seção (o primeiro é o padrão). */
export const LAYOUTS = {
  hero: [
    { id: "split", label: "Texto e foto" },
    { id: "split-left", label: "Foto e texto" },
    { id: "cover", label: "Foto de fundo" },
    { id: "center", label: "Centralizada" },
    { id: "immersive", label: "Imersiva" },
  ],
  about: [
    { id: "split", label: "Foto à esquerda" },
    { id: "split-right", label: "Foto à direita" },
    { id: "overlap", label: "Foto com moldura" },
    { id: "quote", label: "Frase em destaque" },
  ],
  features: [
    { id: "cards", label: "Cartões" },
    { id: "lines", label: "Colunas" },
    { id: "split", label: "Título ao lado" },
  ],
  menu: [
    { id: "list", label: "Lista com preços" },
    { id: "cards", label: "Cartões" },
    { id: "center", label: "Coluna central" },
  ],
  gallery: [
    { id: "grid", label: "Grade" },
    { id: "mosaic", label: "Mosaico" },
    { id: "strip", label: "Faixa" },
  ],
  testimonials: [
    { id: "cards", label: "Cartões" },
    { id: "quote", label: "Citação" },
  ],
  contact: [
    { id: "split", label: "Texto e dados" },
    { id: "card", label: "Cartão" },
    { id: "center", label: "Centralizado" },
  ],
  cta: [
    { id: "band", label: "Faixa colorida" },
    { id: "card", label: "Cartão" },
    { id: "split", label: "Lado a lado" },
  ],
  footer: [
    { id: "simple", label: "Simples" },
    { id: "columns", label: "Colunas" },
  ],
} as const satisfies Record<SectionType, readonly { id: string; label: string }[]>;
export type LayoutId<T extends SectionType = SectionType> = (typeof LAYOUTS)[T][number]["id"];
const LEGACY_LAYOUTS: Partial<Record<SectionType, Record<string, string>>> = {
  hero: { a: "split", b: "split-left" },
  about: { a: "split-right", b: "split" },
};
export const layoutIds = (type: SectionType): readonly string[] => LAYOUTS[type].map((l) => l.id);

export const TEXT_ROLES = ["eyebrow", "title", "subtitle", "body", "caption", "price"] as const;
export const IMAGE_ROLES = ["hero", "content", "thumb"] as const;
export const BUTTON_ACTIONS = ["whatsapp", "phone", "email", "link", "section"] as const;

export interface TextNode {
  id: string;
  kind: "text";
  role: (typeof TEXT_ROLES)[number];
  text: string;
  size: TextSize;
  color: ColorToken;
  weight: "normal" | "medium" | "bold";
  align: "start" | "center" | "end";
  font: "heading" | "body";
  /** Texto de exemplo: aparece só no editor até ser editado. */
  draft?: boolean;
}

export interface ImageNode {
  id: string;
  kind: "image";
  role: (typeof IMAGE_ROLES)[number];
  /** Caminho no armazenamento (`<dono>/<id>.<ext>`) ou null (vazio). */
  src: string | null;
  alt: string;
  width: ImageWidth;
  ratio: (typeof RATIOS)[number];
  radius: (typeof RADII)[number];
  fit: "cover" | "contain";
  /** Descrição usada para gerar a imagem com IA. */
  prompt: string;
  /** Vídeo da abertura (Builder e Forge): anda com a rolagem nas aberturas com foto de fundo. */
  video?: HeroVideo;
}

/**
 * Vídeo da abertura feito a partir da foto. `poster` é o 1º quadro (16:9): é a foto mostrada antes
 * do vídeo carregar e para quem pede menos movimento. Caminhos do nosso armazenamento.
 */
export interface HeroVideo {
  poster: string;
  /** H.264: toca em qualquer navegador. */
  mp4: string;
  /** VP9 em resolução maior, para telas largas (opcional; o celular usa o mp4). */
  webm?: string;
}

export interface ButtonNode {
  id: string;
  kind: "button";
  label: string;
  action: (typeof BUTTON_ACTIONS)[number];
  /** URL (ação "link") ou id de seção (ação "section"). */
  target: string;
  variant: "solid" | "outline";
  color: ColorToken;
  size: "sm" | "md" | "lg";
}

export type LeafNode = TextNode | ImageNode | ButtonNode;

export interface GroupNode {
  id: string;
  kind: "group";
  children: LeafNode[];
}

export type SiteNode = LeafNode | GroupNode;

export interface Section {
  id: string;
  type: SectionType;
  /** Layout da seção (ver LAYOUTS). */
  variant: string;
  bg: ColorToken;
  padding: Padding;
  hidden: boolean;
  nodes: SiteNode[];
}

export interface Business {
  name: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  instagram: string;
  hours: string;
  /** O usuário confirmou os dados com o responsável pelo estabelecimento. */
  confirmed: boolean;
}

export interface SiteTheme {
  palette: string;
  colors: ThemeColors;
  fontHeading: FontId;
  fontBody: FontId;
  radius: (typeof THEME_RADII)[number];
  buttons: ButtonStyle;
  motion: Motion;
}

export interface SiteDoc {
  v: 1;
  theme: SiteTheme;
  business: Business;
  sections: Section[];
}

export const MAX = { sections: 30, nodes: 40, children: 8, groups: 12, text: 1200, short: 200, label: 60, alt: 160, prompt: 400 };

// ── validação ────────────────────────────────────────────────────────────

const ID = /^[a-z0-9]{4,24}$/;
const HEX = /^#[0-9a-f]{6}$/i;
export const IMAGE_PATH = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(webp|png|jpg)$/;
export const VIDEO_PATH = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(mp4|webm)$/;
const SINGLE_LINE: ReadonlySet<string> = new Set(["eyebrow", "title", "caption", "price"]);

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : null);
const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
  typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
const bool = (v: unknown) => v === true;

/** Texto limpo: sem caracteres de controle, tamanho limitado. */
export function cleanText(v: unknown, max: number, multiline = false): string {
  if (typeof v !== "string") return "";
  const noControl = v.replace(multiline ? /[\u0000-\u0009\u000B-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g, multiline ? "" : " ");
  const text = multiline ? noControl.replace(/\n{3,}/g, "\n\n") : noControl.replace(/\s+/g, " ");
  return text.trim().slice(0, max);
}

const sizeOr = <K extends string>(v: unknown, presets: Record<K, number>, [min, max]: readonly [number, number], fallback: K): K | number => {
  if (typeof v === "string" && v in presets) return v as K;
  if (typeof v === "number" && Number.isFinite(v)) return Math.round(Math.min(max, Math.max(min, v)));
  return fallback;
};

/** Link externo seguro (http/https) ou null. */
export function safeUrl(v: unknown): string | null {
  if (typeof v !== "string" || v.length > 300) return null;
  const raw = v.trim();
  const scheme = /^[a-z][a-z0-9+.-]*:/i.test(raw);
  // qualquer outro protocolo (javascript:, data:, ftp:…) é recusado
  if (scheme && !/^https?:\/\//i.test(raw)) return null;
  try {
    const url = new URL(scheme ? raw : `https://${raw}`);
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".") ? url.href : null;
  } catch {
    return null;
  }
}

/** Vídeo da abertura válido (só caminhos do nosso armazenamento) ou nada. */
function heroVideo(raw: unknown): { video?: HeroVideo } {
  const v = obj(raw);
  if (!v || typeof v.poster !== "string" || !IMAGE_PATH.test(v.poster) || typeof v.mp4 !== "string" || !VIDEO_PATH.test(v.mp4) || !v.mp4.endsWith(".mp4")) return {};
  const webm = (x: unknown) => (typeof x === "string" && VIDEO_PATH.test(x) && x.endsWith(".webm") ? x : undefined);
  const video: HeroVideo = { poster: v.poster, mp4: v.mp4 };
  if (webm(v.webm)) video.webm = webm(v.webm);
  return { video };
}

/** Tira os vídeos da abertura (plano do dono sem vídeo). Altera o documento recebido. */
export function stripVideos(doc: SiteDoc): SiteDoc {
  for (const s of doc.sections) for (const n of s.nodes.flatMap((x) => (x.kind === "group" ? x.children : [x]))) if (n.kind === "image") delete n.video;
  return doc;
}

function parseLeaf(raw: unknown, ids: Set<string>): LeafNode | null {
  const n = obj(raw);
  if (!n || typeof n.id !== "string" || !ID.test(n.id) || ids.has(n.id)) return null;
  ids.add(n.id);
  if (n.kind === "text") {
    const role = pick(n.role, TEXT_ROLES, "body");
    return {
      id: n.id,
      kind: "text",
      role,
      text: cleanText(n.text, SINGLE_LINE.has(role) ? MAX.short : MAX.text, !SINGLE_LINE.has(role)),
      size: sizeOr(n.size, TEXT_SIZES, FREE.text, "md"),
      color: pick(n.color, COLOR_TOKENS, "text"),
      weight: pick(n.weight, ["normal", "medium", "bold"] as const, "normal"),
      align: pick(n.align, ["start", "center", "end"] as const, "start"),
      font: pick(n.font, ["heading", "body"] as const, "body"),
      ...(bool(n.draft) ? { draft: true } : {}),
    };
  }
  if (n.kind === "image") {
    return {
      id: n.id,
      kind: "image",
      role: pick(n.role, IMAGE_ROLES, "content"),
      src: typeof n.src === "string" && IMAGE_PATH.test(n.src) ? n.src : null,
      alt: cleanText(n.alt, MAX.alt),
      width: sizeOr(n.width, IMAGE_WIDTHS, FREE.image, "full"),
      ratio: pick(n.ratio, RATIOS, "4:3"),
      radius: pick(n.radius, RADII, "md"),
      fit: pick(n.fit, ["cover", "contain"] as const, "cover"),
      prompt: cleanText(n.prompt, MAX.prompt),
      ...heroVideo(n.video),
    };
  }
  if (n.kind === "button") {
    const action = pick(n.action, BUTTON_ACTIONS, "whatsapp");
    const target =
      action === "link" ? (safeUrl(n.target) ?? "") : action === "section" && typeof n.target === "string" && ID.test(n.target) ? n.target : "";
    return {
      id: n.id,
      kind: "button",
      label: cleanText(n.label, MAX.label) || "Saiba mais",
      action,
      target,
      variant: pick(n.variant, ["solid", "outline"] as const, "solid"),
      color: pick(n.color, COLOR_TOKENS, "primary"),
      size: pick(n.size, ["sm", "md", "lg"] as const, "md"),
    };
  }
  return null;
}

function parseNode(raw: unknown, ids: Set<string>): SiteNode | null {
  const n = obj(raw);
  if (n?.kind !== "group") return parseLeaf(raw, ids);
  if (typeof n.id !== "string" || !ID.test(n.id) || ids.has(n.id)) return null;
  ids.add(n.id);
  const children = (Array.isArray(n.children) ? n.children : [])
    .slice(0, MAX.children)
    .map((c) => parseLeaf(c, ids))
    .filter((c): c is LeafNode => !!c);
  return { id: n.id, kind: "group", children };
}

export function parseSection(raw: unknown, ids: Set<string>): Section | null {
  const s = obj(raw);
  if (!s || typeof s.id !== "string" || !ID.test(s.id) || ids.has(s.id)) return null;
  if (!(SECTION_TYPES as readonly unknown[]).includes(s.type)) return null;
  ids.add(s.id);
  const type = s.type as SectionType;
  const layouts = layoutIds(type);
  const legacy = typeof s.variant === "string" ? LEGACY_LAYOUTS[type]?.[s.variant] : undefined;
  const nodes = (Array.isArray(s.nodes) ? s.nodes : [])
    .slice(0, MAX.nodes)
    .map((n) => parseNode(n, ids))
    .filter((n): n is SiteNode => !!n);
  return {
    id: s.id,
    type,
    variant: legacy ?? pick(s.variant, layouts, layouts[0]),
    bg: pick(s.bg, COLOR_TOKENS, "bg"),
    padding: sizeOr(s.padding, PADDINGS, FREE.padding, "md"),
    hidden: bool(s.hidden),
    nodes,
  };
}

const DEFAULT_COLORS: ThemeColors = {
  bg: "#faf6f0",
  surface: "#efe4d6",
  text: "#3b2a1f",
  muted: "#7a6656",
  primary: "#b5653a",
  accent: "#e0b48a",
  onPrimary: "#ffffff",
};

const phone = (v: unknown) => cleanText(v, 30).replace(/[^\d+()\s-]/g, "");

/** Documento válido e normalizado, ou null se não for um documento. */
export function parseSiteDoc(input: unknown): SiteDoc | null {
  const d = obj(input);
  if (!d || d.v !== 1) return null;
  const t = obj(d.theme) ?? {};
  const rawColors = obj(t.colors) ?? {};
  const colors = Object.fromEntries(
    COLOR_TOKENS.map((k) => [k, typeof rawColors[k] === "string" && HEX.test(rawColors[k] as string) ? (rawColors[k] as string).toLowerCase() : DEFAULT_COLORS[k]]),
  ) as ThemeColors;
  const font = (v: unknown, fallback: FontId): FontId => (typeof v === "string" && LEGACY_FONTS[v]) || pick(v, FONT_IDS, fallback);
  // fonte de título no texto corrido fica ilegível: volta para a neutra
  const bodyFont = (v: unknown): FontId => {
    const id = font(v, "inter");
    return BODY_FONT_IDS.includes(id) ? id : "inter";
  };
  const b = obj(d.business) ?? {};
  const email = cleanText(b.email, 254);
  const ids = new Set<string>();
  return {
    v: 1,
    theme: {
      palette: cleanText(t.palette, 24),
      colors,
      fontHeading: font(t.fontHeading, "fraunces"),
      fontBody: bodyFont(t.fontBody),
      radius: pick(t.radius, THEME_RADII, "md"),
      buttons: buttonStyle(t.buttons),
      motion: pick(t.motion, MOTIONS, "none"),
    },
    business: {
      name: cleanText(b.name, 120),
      phone: phone(b.phone),
      whatsapp: phone(b.whatsapp),
      email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? email : "",
      address: cleanText(b.address, 200),
      instagram: cleanText(b.instagram, 31).replace(/^@/, "").replace(/[^A-Za-z0-9._]/g, ""),
      hours: cleanText(b.hours, 200, true),
      confirmed: bool(b.confirmed),
    },
    sections: (Array.isArray(d.sections) ? d.sections : [])
      .slice(0, MAX.sections)
      .map((s) => parseSection(s, ids))
      .filter((s): s is Section => !!s),
  };
}

// ── utilidades compartilhadas ─────────────────────────────────────────────

const ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";
/** Id curto e aleatório (navegador, Worker e Node). */
export function uid(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

export const digits = (v: string) => v.replace(/\D/g, "");

/** Número brasileiro com DDI (55), para links de WhatsApp e telefone. */
export function brPhone(v: string): string | null {
  const d = digits(v);
  if (d.length === 10 || d.length === 11) return `55${d}`;
  if ((d.length === 12 || d.length === 13) && d.startsWith("55")) return d;
  return null;
}

/** Todos os nós de uma seção, incluindo os de dentro de grupos. */
export function* walk(section: Section): Generator<SiteNode> {
  for (const n of section.nodes) {
    yield n;
    if (n.kind === "group") yield* n.children;
  }
}

export function findNode(doc: SiteDoc, id: string): { section: Section; node: SiteNode; group: GroupNode | null } | null {
  for (const section of doc.sections) {
    for (const n of section.nodes) {
      if (n.id === id) return { section, node: n, group: null };
      if (n.kind === "group") {
        const child = n.children.find((c) => c.id === id);
        if (child) return { section, node: child, group: n };
      }
    }
  }
  return null;
}
