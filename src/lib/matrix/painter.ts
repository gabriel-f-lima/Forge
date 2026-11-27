import { getGlyph, GLYPH_HEIGHT, measureBitmapText } from "./bitmap-font";
import type { ShapeMask, Tone } from "./types";
import { TONE } from "./types";

export interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * MatrixPainter — API de desenho em células para compor formas.
 * Tudo é desenhado em coordenadas de célula (inteiros) e convertido em ShapeMask.
 */
export class MatrixPainter {
  readonly levels: Float32Array;
  readonly tones: Uint8Array;
  readonly pulses: Uint8Array;
  private anyPulse = false;

  constructor(
    readonly cols: number,
    readonly rows: number,
  ) {
    this.levels = new Float32Array(cols * rows);
    this.tones = new Uint8Array(cols * rows);
    this.pulses = new Uint8Array(cols * rows);
  }

  get bounds(): Region {
    return { x: 0, y: 0, w: this.cols, h: this.rows };
  }

  set(x: number, y: number, level = 1, tone: Tone = TONE.signal, pulse = false) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return;
    const i = y * this.cols + x;
    if (level >= this.levels[i]) {
      this.levels[i] = level;
      this.tones[i] = tone;
    }
    if (pulse) {
      this.pulses[i] = 1;
      this.anyPulse = true;
    }
  }

  clear(x: number, y: number) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return;
    const i = y * this.cols + x;
    this.levels[i] = 0;
    this.tones[i] = 0;
    this.pulses[i] = 0;
  }

  rect(x: number, y: number, w: number, h: number, level = 1, tone: Tone = TONE.signal, pulse = false) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, level, tone, pulse);
  }

  frame(x: number, y: number, w: number, h: number, level = 1, tone: Tone = TONE.neutral) {
    this.hline(x, y, w, level, tone);
    this.hline(x, y + h - 1, w, level, tone);
    this.vline(x, y, h, level, tone);
    this.vline(x + w - 1, y, h, level, tone);
  }

  hline(x: number, y: number, len: number, level = 1, tone: Tone = TONE.neutral, every = 1) {
    for (let i = 0; i < len; i += every) this.set(x + i, y, level, tone);
  }

  vline(x: number, y: number, len: number, level = 1, tone: Tone = TONE.neutral, every = 1) {
    for (let i = 0; i < len; i += every) this.set(x, y + i, level, tone);
  }

  /** Linha de Bresenham; `every` > 1 cria linhas pontilhadas. */
  line(x0: number, y0: number, x1: number, y1: number, level = 1, tone: Tone = TONE.neutral, every = 1) {
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let k = 0;
    for (;;) {
      if (k % every === 0) this.set(x0, y0, level, tone);
      k++;
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
  }

  /** Linha em "L" (horizontal e depois vertical), estilo trilha de circuito. */
  elbow(x0: number, y0: number, x1: number, y1: number, level = 1, tone: Tone = TONE.neutral, every = 1) {
    const mx = Math.round(x1);
    this.line(x0, y0, mx, y0, level, tone, every);
    this.line(mx, y0, x1, y1, level, tone, every);
  }

  /** Texto em fonte bitmap 5x7. */
  text(text: string, x: number, y: number, scale = 1, level = 1, tone: Tone = TONE.signal, spacing = 1) {
    let cx = Math.round(x);
    for (const ch of text) {
      const g = getGlyph(ch);
      for (let gy = 0; gy < g.length; gy++) {
        for (let gx = 0; gx < g[gy].length; gx++) {
          if (g[gy][gx]) this.rect(cx + gx * scale, y + gy * scale, scale, scale, level, tone);
        }
      }
      cx += (g[0].length + spacing) * scale;
    }
  }

  measureText(text: string, scale = 1, spacing = 1) {
    return { w: measureBitmapText(text, spacing) * scale, h: GLYPH_HEIGHT * scale };
  }

  /** Desenha uma matriz de caracteres ("#" = neutro, "+" = sinal, "*" = brilho). */
  pattern(rows: readonly string[], x: number, y: number, scale = 1, level = 1) {
    rows.forEach((row, gy) => {
      [...row].forEach((c, gx) => {
        if (c === ".") return;
        const tone = c === "+" ? TONE.signal : c === "*" ? TONE.bright : TONE.neutral;
        const lv = c === "#" ? level * 0.8 : level;
        this.rect(x + gx * scale, y + gy * scale, scale, scale, lv, tone);
      });
    });
  }

  toMask(): ShapeMask {
    return {
      levels: this.levels,
      tones: this.tones,
      pulse: this.anyPulse ? this.pulses : undefined,
    };
  }
}

/** Gerador pseudoaleatório determinístico (mulberry32) — formas estáveis entre renders. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function inset(r: Region, pad: number): Region {
  return { x: r.x + pad, y: r.y + pad, w: Math.max(0, r.w - pad * 2), h: Math.max(0, r.h - pad * 2) };
}
