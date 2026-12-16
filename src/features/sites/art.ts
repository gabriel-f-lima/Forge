import { contrast, ensure, mix } from "./color";
import type { ColorToken, Section, SectionType, TextNode, ThemeColors } from "./doc";

/**
 * Direção de arte que a IA escolhe além do estilo: o tom de fundo de cada seção, a escala
 * dos títulos, o respiro entre seções e o uso dos sobretítulos. Tudo vira campos que o
 * documento já tem (cor de fundo, tamanho dos textos, espaçamento), então o dono continua
 * editando normalmente. Módulo puro (testável sem navegador).
 */

/** Tom de fundo de uma seção: base (fundo), soft (alternativo), inverse (faixa escura), brand (cor de destaque). */
export const TONES = ["base", "soft", "inverse", "brand"] as const;
export type Tone = (typeof TONES)[number];
export const TONE_BG: Record<Tone, ColorToken> = { base: "bg", soft: "surface", inverse: "text", brand: "primary" };

export const TYPE_SCALES = ["editorial", "balanced", "compact"] as const;
export const SPACINGS = ["airy", "regular", "tight"] as const;
export const EYEBROW_USES = ["all", "some", "none"] as const;

export interface ArtDirection {
  typeScale: (typeof TYPE_SCALES)[number];
  spacing: (typeof SPACINGS)[number];
  eyebrows: (typeof EYEBROW_USES)[number];
}
export const DEFAULT_ART: ArtDirection = { typeScale: "balanced", spacing: "regular", eyebrows: "all" };

const pick = <T extends string>(v: unknown, list: readonly T[], fallback: T): T => ((list as readonly unknown[]).includes(v) ? (v as T) : fallback);

/** O que vier da IA, validado; o que faltar fica no padrão (igual ao site sem direção de arte). */
export function parseArt(raw: unknown): ArtDirection {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    typeScale: pick(r.typeScale, TYPE_SCALES, DEFAULT_ART.typeScale),
    spacing: pick(r.spacing, SPACINGS, DEFAULT_ART.spacing),
    eyebrows: pick(r.eyebrows, EYEBROW_USES, DEFAULT_ART.eyebrows),
  };
}

export const parseTone = (v: unknown): Tone | undefined => ((TONES as readonly unknown[]).includes(v) ? (v as Tone) : undefined);

/** Tom de cada seção quando a IA não diz nada (o visual de sempre). */
const DEFAULT_TONE: Partial<Record<SectionType, Tone>> = { features: "soft", testimonials: "soft", footer: "soft", cta: "brand" };
const STRONG = (t: Tone) => t === "inverse" || t === "brand";
const MAX_STRONG = 3;

/**
 * Tons finais, com as regras de um bom ritmo: cada seção só aceita os tons que funcionam no
 * layout dela, faixas fortes não ficam coladas (exceto chamada final + rodapé) e são no máximo 3.
 */
export function resolveTones(sections: { type: SectionType; layout: string; tone?: Tone }[]): Tone[] {
  const out: Tone[] = [];
  let strong = 0;
  sections.forEach((s, i) => {
    let tone: Tone = s.tone ?? DEFAULT_TONE[s.type] ?? "base";
    if (s.type === "hero" && (s.layout === "immersive" || s.layout === "cover")) tone = "base"; // a foto é o fundo
    if (s.type === "cta") tone = s.layout === "band" ? (tone === "inverse" ? "inverse" : "brand") : s.layout === "card" ? "base" : STRONG(tone) ? "soft" : tone;
    if (s.type === "testimonials" && STRONG(tone)) tone = "soft"; // fica oculta até ter depoimentos reais
    const prev = sections[i - 1];
    const prevTone = out[i - 1];
    if (STRONG(tone) && prev && prevTone && STRONG(prevTone) && !(prev.type === "cta" && s.type === "footer")) tone = "soft";
    if (STRONG(tone) && s.type !== "cta") {
      if (strong >= MAX_STRONG) tone = "soft";
      else strong++;
    }
    out.push(tone);
  });
  return out;
}

const HERO_TITLE: Record<ArtDirection["typeScale"], Record<string, number | "4xl">> = {
  editorial: { immersive: 96, big: 96, other: 84 },
  balanced: { immersive: 96, big: "4xl", other: 64 },
  compact: { immersive: 72, big: 56, other: 52 },
};
const SECTION_TITLE: Record<ArtDirection["typeScale"], { normal: TextNode["size"]; large: TextNode["size"] }> = {
  editorial: { normal: "3xl", large: 64 },
  balanced: { normal: "2xl", large: "3xl" },
  compact: { normal: 32, large: "2xl" },
};
const PADDING: Record<ArtDirection["spacing"], Section["padding"]> = { airy: "lg", regular: "md", tight: 56 };
/** Com sobretítulos em "some", só ficam onde orientam a leitura. */
const KEEP_EYEBROW = new Set<SectionType>(["hero", "menu", "contact"]);

/** Aplica escala dos títulos, respiro e sobretítulos numa seção recém-montada. */
export function applyArt(section: Section, art: ArtDirection): void {
  if (section.type !== "hero" && section.type !== "footer") section.padding = PADDING[art.spacing];
  for (const n of section.nodes) {
    if (n.kind !== "text" || n.role !== "title") continue;
    if (section.type === "hero") {
      const key = section.variant === "immersive" ? "immersive" : section.variant === "cover" || section.variant === "center" ? "big" : "other";
      n.size = HERO_TITLE[art.typeScale][key];
    } else {
      const large = n.size === "3xl"; // citação do Sobre e chamada final
      n.size = SECTION_TITLE[art.typeScale][large ? "large" : "normal"];
    }
  }
  if (art.eyebrows === "none" || (art.eyebrows === "some" && !KEEP_EYEBROW.has(section.type))) {
    section.nodes = section.nodes.filter((n) => !(n.kind === "text" && n.role === "eyebrow"));
  }
}

/** Põe o tom na seção. A chamada final em faixa escura troca as cores "sobre destaque" pelas da faixa. */
export function applyTone(section: Section, tone: Tone): void {
  section.bg = TONE_BG[tone];
  if (section.type !== "cta" || section.variant !== "band") return;
  for (const n of section.nodes) {
    if (n.kind === "text") n.color = tone === "inverse" ? (n.role === "title" ? "text" : "muted") : "onPrimary";
    if (n.kind === "button") n.color = tone === "inverse" ? "primary" : "onPrimary";
  }
}

// ── faixas fortes: contraste garantido no renderizador ───────────────────

const best = (options: string[], bg: string, min: number) => options.find((c) => contrast(c, bg) >= min) ?? [...options].sort((a, b) => contrast(b, bg) - contrast(a, bg))[0];

/**
 * Quando o fundo da seção é forte (destaque, ou uma cor em que o texto normal não se lê),
 * as cores de dentro da seção são trocadas por variáveis locais: texto, texto suave,
 * superfície dos cartões e destaque passam a contrastar com a faixa. `--s-on-*` é a cor do
 * texto dos botões cheios e `--s-edge` a borda/sombra dura dos botões na faixa de destaque.
 * Fundo claro (bg/surface) não muda nada.
 */
export function bandVars(token: ColorToken, c: ThemeColors): Record<string, string> | null {
  if (token === "bg" || token === "surface") return null;
  const band = c[token];
  if (token === "primary") {
    const ink = c.onPrimary;
    return {
      "--s-text": ink,
      "--s-muted": ensure(mix(ink, band, 0.2), band, 4.5),
      "--s-surface": mix(band, ink, 0.1),
      "--s-accent": mix(band, ink, 0.35),
      "--s-primary": ink,
      "--s-on-primary": band,
      "--s-on-onPrimary": band,
      "--s-on-text": band,
      // borda e sombra dura dos botões: contrasta com o botão (cor do texto da faixa)
      "--s-edge": best([c.text, "#111111", c.bg, "#ffffff"], ink, 3),
    };
  }
  if (contrast(c.text, band) >= 4.5) return null; // faixa clara: o texto normal já se lê
  const ink = best([c.bg, c.onPrimary, "#ffffff", "#111111"], band, 4.5);
  const primary = best([c.primary, c.accent, ink], band, 3);
  return {
    "--s-text": ink,
    "--s-muted": ensure(mix(ink, band, 0.26), band, 4.5),
    "--s-surface": mix(band, ink, 0.09),
    "--s-accent": mix(band, c.accent, 0.45),
    "--s-primary": primary,
    "--s-on-primary": best([c.onPrimary, band, ink, "#ffffff", "#111111"], primary, 4.5),
    "--s-on-text": band,
  };
}
