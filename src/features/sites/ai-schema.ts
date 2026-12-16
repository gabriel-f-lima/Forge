import {
  BUTTON_STYLES,
  BODY_FONT_IDS,
  FONT_IDS,
  SECTION_TYPES,
  THEME_RADII,
  LAYOUTS,
} from "./doc";
import { EYEBROW_USES, SPACINGS, TONES, TYPE_SCALES } from "./art";
import { SITE_STYLES } from "./styles";
import { PALETTE_IDS } from "./templates";

/** Esquemas da geração (módulo puro, testável sem servidor). */
const str = { type: "string" } as const;
const strings = (fields: string[]) => ({
  type: "object",
  additionalProperties: false,
  required: fields,
  properties: Object.fromEntries(fields.map((f) => [f, str])),
});
const list = (items: object) => ({ type: "array", items });
export const ALL_LAYOUTS = [
  ...new Set(Object.values(LAYOUTS).flatMap((l) => l.map((x) => x.id))),
];

const VISUAL = [
  "palette",
  "colors",
  "fontHeading",
  "fontBody",
  "buttons",
  "radius",
] as const;
const PLAN_PROPS = {
  concept: str,
  audience: str,
  tone: str,
  style: { type: "string", enum: SITE_STYLES.map((x) => x.id) },
  styleReason: str,
  palette: { type: "string", enum: PALETTE_IDS },
  colors: strings([
    "bg",
    "surface",
    "text",
    "muted",
    "primary",
    "accent",
    "onPrimary",
  ]),
  fontHeading: { type: "string", enum: FONT_IDS },
  fontBody: { type: "string", enum: BODY_FONT_IDS },
  buttons: { type: "string", enum: [...BUTTON_STYLES] },
  radius: { type: "string", enum: [...THEME_RADII] },
  sections: list({
    type: "object",
    additionalProperties: false,
    required: ["type", "layout", "tone"],
    properties: {
      type: { type: "string", enum: [...SECTION_TYPES] },
      layout: { type: "string", enum: ALL_LAYOUTS },
      tone: { type: "string", enum: [...TONES] },
    },
  }),
  art: {
    type: "object",
    additionalProperties: false,
    required: ["typeScale", "spacing", "eyebrows"],
    properties: {
      typeScale: { type: "string", enum: [...TYPE_SCALES] },
      spacing: { type: "string", enum: [...SPACINGS] },
      eyebrows: { type: "string", enum: [...EYEBROW_USES] },
    },
  },
  motion: { type: "string", enum: ["soft", "lively"] },
  writerBrief: str,
  images: {
    type: "object",
    additionalProperties: false,
    required: ["hero", "about", "gallery"],
    properties: { hero: str, about: str, gallery: list(str) },
  },
} as const;

/** auto: escolhe o estilo (e diz por quê); estilo fixo: nem estilo nem visual; livre: o visual inteiro. */
export function planSchema(mode: "auto" | "fixed" | "livre") {
  const keys = (Object.keys(PLAN_PROPS) as (keyof typeof PLAN_PROPS)[]).filter(
    (k) =>
      mode === "livre"
        ? k !== "style" && k !== "styleReason"
        : !(VISUAL as readonly string[]).includes(k) &&
          (mode === "auto" || (k !== "style" && k !== "styleReason")),
  );
  return {
    type: "object",
    additionalProperties: false,
    required: keys,
    properties: Object.fromEntries(keys.map((k) => [k, PLAN_PROPS[k]])),
  };
}

export const schemaParts = { str, strings, list };
