import type { ThemeColors } from "./doc";

/** Contraste (WCAG) e ajustes automáticos de cor, para o texto sempre ficar legível. */

const HEX = /^#[0-9a-f]{6}$/i;
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (c: number[]) => `#${c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;

export function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/** Mistura `hex` com `to` (0 = hex, 1 = to). */
export const mix = (hex: string, to: string, t: number) => {
  const a = rgb(hex);
  const b = rgb(to);
  return toHex(a.map((v, i) => v + (b[i] - v) * t));
};

export const isDark = (hex: string) => luminance(hex) < 0.18;

/** Aproxima `fg` do preto ou do branco (o que contrastar com `bg`) até atingir `min`. */
export function ensure(fg: string, bg: string, min: number): string {
  if (contrast(fg, bg) >= min) return fg;
  const target = isDark(bg) ? "#ffffff" : "#000000";
  for (let t = 0.1; t <= 1.0001; t += 0.1) {
    const c = mix(fg, target, t);
    if (contrast(c, bg) >= min) return c;
  }
  return target;
}

/**
 * Corrige uma paleta para ter leitura boa: texto 7:1 no fundo, texto suave 4,5:1,
 * texto sobre o destaque 4,5:1 e destaque visível (3:1) no fundo.
 */
export function fixColors(input: ThemeColors): ThemeColors {
  const c = { ...input };
  for (const k of Object.keys(c) as (keyof ThemeColors)[]) if (!HEX.test(c[k])) c[k] = isDark(c.bg ?? "#ffffff") ? "#ffffff" : "#111111";
  c.text = ensure(c.text, c.bg, 7);
  c.text = ensure(c.text, c.surface, 4.5);
  c.muted = ensure(c.muted, c.bg, 4.5);
  c.muted = ensure(c.muted, c.surface, 4.5);
  c.primary = ensure(c.primary, c.bg, 3);
  const light = contrast("#ffffff", c.primary);
  const dark = contrast("#111111", c.primary);
  c.onPrimary = contrast(c.onPrimary, c.primary) >= 4.5 ? c.onPrimary : light >= dark ? "#ffffff" : "#111111";
  if (contrast(c.onPrimary, c.primary) < 4.5) c.primary = ensure(c.primary, c.onPrimary, 4.5);
  return c;
}
