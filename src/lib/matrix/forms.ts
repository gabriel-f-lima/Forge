import { MatrixPainter, seeded, type Region } from "./painter";
import type { GridInfo, ShapeFactory } from "./types";
import { TONE } from "./types";

/**
 * Biblioteca de formas da FORGE. Cada forma desenha dentro de uma região
 * (em células) e se adapta a resoluções diferentes — do celular ao desktop.
 */
export type Form = (p: MatrixPainter, r: Region) => void;

const N = TONE.neutral;
const S = TONE.signal;
const B = TONE.bright;

// ───────────────────────────────────────────── etapas do pipeline

export const formIdea: Form = (p, r) => {
  const cx = r.x + Math.floor(r.w / 2);
  const cy = r.y + Math.floor(r.h / 2);
  const m = Math.min(r.w, r.h);
  const core = m >= 24 ? 3 : 2;
  p.rect(cx - (core >> 1), cy - (core >> 1), core, core, 1, B, true);

  const R = m * 0.36;
  const steps = Math.round((2 * Math.PI * R) / 2.2);
  for (let k = 0; k < steps; k++) {
    const a = (k / steps) * Math.PI * 2;
    p.set(cx + Math.cos(a) * R, cy + Math.sin(a) * R, 0.32, N);
  }
  const R2 = m * 0.2;
  const steps2 = Math.round((2 * Math.PI * R2) / 3);
  for (let k = 0; k < steps2; k++) {
    const a = (k / steps2) * Math.PI * 2 + 0.3;
    p.set(cx + Math.cos(a) * R2, cy + Math.sin(a) * R2, 0.22, N);
  }
  // raios
  for (let d = core; d < R - 1; d += 2) {
    p.set(cx + d, cy, 0.45, S);
    p.set(cx - d - (core > 2 ? 0 : 1), cy, 0.45, S);
    p.set(cx, cy + d, 0.45, S);
    p.set(cx, cy - d - (core > 2 ? 0 : 1), 0.45, S);
  }
  const rand = seeded(11);
  for (let k = 0; k < 9; k++) {
    const a = rand() * Math.PI * 2;
    const d = R * (0.45 + rand() * 0.45);
    p.set(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 0.6, S, true);
  }
};

export const formPlanning: Form = (p, r) => {
  const cols = r.w >= 34 ? 4 : 3;
  const gap = 2;
  const colW = Math.floor((r.w - gap * (cols - 1)) / cols);
  const cards = [3, 2, 3, 1];
  const cardH = r.h >= 26 ? 4 : 3;
  for (let c = 0; c < cols; c++) {
    const x = r.x + c * (colW + gap);
    p.rect(x, r.y + 1, colW, 1, 0.7, c === 0 ? S : N);
    let y = r.y + 4;
    for (let k = 0; k < cards[c]; k++) {
      if (y + cardH > r.y + r.h - 4) break;
      const done = c === 0 || (c === 1 && k === 0);
      p.rect(x, y, colW, cardH, done ? 0.42 : 0.2, done ? S : N);
      p.hline(x, y, colW, done ? 0.85 : 0.55, done ? S : N);
      p.hline(x + 1, y + 2, Math.max(1, Math.floor(colW * 0.5)), 0.5, done ? S : N);
      y += cardH + 1;
    }
  }
  // linha do tempo
  const ty = r.y + r.h - 2;
  p.hline(r.x, ty, r.w, 0.3, N, 2);
  for (let k = 0; k < cols; k++) {
    const mx = r.x + k * (colW + gap) + Math.floor(colW / 2);
    p.rect(mx, ty - 1, 1, 3, k === 0 ? 1 : 0.55, k === 0 ? B : N, k === 0);
  }
};

export const formStack: Form = (p, r) => {
  const layers = 4;
  const gap = r.h >= 24 ? 2 : 1;
  const lh = Math.max(2, Math.floor((r.h - gap * (layers - 1) - 2) / layers));
  const total = layers * lh + gap * (layers - 1);
  let y = r.y + Math.floor((r.h - total) / 2);
  const widths = [0.58, 0.72, 0.86, 1];
  const levels = [0.9, 0.62, 0.5, 0.4];
  const maxW = Math.floor(r.w * 0.92);
  for (let k = 0; k < layers; k++) {
    const w = Math.floor(maxW * widths[k]);
    const x = r.x + Math.floor((r.w - w) / 2);
    const tone = k === 0 ? S : N;
    p.rect(x, y, w, lh, levels[k] * 0.45, tone);
    p.frame(x, y, w, lh, levels[k], tone);
    p.rect(x + 1, y + Math.floor(lh / 2), 2, 1, 1, k === 0 ? B : S, k === 0);
    for (let d = x + w - 3; d > x + w - 3 - Math.min(10, w / 3); d -= 2) p.set(d, y + Math.floor(lh / 2), levels[k], tone);
    y += lh + gap;
  }
};

export const formDevelopment: Form = (p, r) => {
  const { x, y, w, h } = r;
  p.frame(x, y, w, h, 0.42, N);
  [2, 4, 6].forEach((dx, i) => p.set(x + dx, y + 2, 0.75, i === 0 ? S : N));
  p.hline(x + 1, y + 4, w - 2, 0.22, N);
  const rand = seeded(23);
  const indents = [0, 2, 4, 4, 6, 4, 2, 4, 4, 2, 0, 2];
  let row = 0;
  for (let ry = y + 6; ry < y + h - 2; ry += 2) {
    p.set(x + 2, ry, 0.2, N);
    let cx = x + 5 + indents[row % indents.length];
    const segs = 1 + Math.floor(rand() * 3);
    for (let s = 0; s < segs; s++) {
      const len = 2 + Math.floor(rand() * 6);
      if (cx + len > x + w - 3) break;
      const keyword = s === 0 && rand() < 0.45;
      p.hline(cx, ry, len, keyword ? 0.85 : 0.5, keyword ? S : N);
      cx += len + 1;
    }
    if (row === 4) p.rect(Math.min(cx, x + w - 3), ry, 1, 1, 1, B, true);
    row++;
  }
};

export const formIntegrations: Form = (p, r) => {
  const cx = r.x + Math.floor(r.w / 2);
  const cy = r.y + Math.floor(r.h / 2);
  const hub = Math.min(r.w, r.h) >= 26 ? 4 : 3;
  const nodes: [number, number, boolean][] = [
    [0.08, 0.14, false],
    [0.9, 0.12, true],
    [0.06, 0.84, false],
    [0.92, 0.86, false],
    [0.5, 0.04, false],
    [0.48, 0.96, true],
  ];
  nodes.forEach(([fx, fy, live]) => {
    const nx = r.x + Math.round(fx * (r.w - 2));
    const ny = r.y + Math.round(fy * (r.h - 2));
    p.elbow(nx + 1, ny + 1, cx, cy, live ? 0.6 : 0.3, live ? S : N, live ? 1 : 2);
  });
  nodes.forEach(([fx, fy, live]) => {
    const nx = r.x + Math.round(fx * (r.w - 2));
    const ny = r.y + Math.round(fy * (r.h - 2));
    p.rect(nx, ny, 2, 2, live ? 1 : 0.75, live ? S : N, live);
  });
  p.rect(cx - (hub >> 1), cy - (hub >> 1), hub, hub, 1, S, true);
  p.frame(cx - (hub >> 1) - 1, cy - (hub >> 1) - 1, hub + 2, hub + 2, 0.4, N);
};

export const formAI: Form = (p, r) => {
  const layers = [3, 5, 5, 2];
  const fx = [0.06, 0.36, 0.64, 0.92];
  const rand = seeded(5);
  const pos: [number, number][][] = layers.map((count, li) => {
    const x = r.x + Math.round(fx[li] * (r.w - 2));
    return Array.from({ length: count }, (_, k) => {
      const y = r.y + Math.round(((k + 0.5) / count) * (r.h - 2));
      return [x, y] as [number, number];
    });
  });
  for (let li = 0; li < pos.length - 1; li++) {
    for (const [ax, ay] of pos[li]) {
      for (const [bx, by] of pos[li + 1]) p.line(ax + 1, ay, bx, by, 0.16, N, 3);
    }
  }
  pos.forEach((layer, li) =>
    layer.forEach(([x, y]) => {
      const live = li === pos.length - 1 || rand() < 0.35;
      p.rect(x, y - 1, 2, 2, live ? 1 : 0.7, live ? S : N, live);
    }),
  );
};

export const formDeploy: Form = (p, r) => {
  const cx = r.x + Math.floor(r.w / 2);
  const base = r.y + r.h - 2;
  const top = r.y + 1;
  const head = Math.max(4, Math.floor(r.h * 0.32));
  const shaft = r.w >= 30 ? 3 : 2;
  const sx = cx - Math.floor(shaft / 2);
  // ponta e haste com a mesma paridade de largura: o eixo fica no centro exato
  const tip = shaft % 2 === 1 ? 1 : 2;
  for (let k = 0; k < head; k++) {
    const w = tip + k * 2;
    p.hline(sx + (shaft - w) / 2, top + k, w, 0.95, S);
  }
  p.rect(sx, top + head, shaft, base - 3 - (top + head), 0.85, S);
  p.hline(r.x + 2, base, r.w - 4, 0.6, N);
  p.hline(r.x + 4, base + 1, r.w - 8, 0.25, N, 2);
  // servidores
  [0.16, 0.8].forEach((f) => {
    const bx = r.x + Math.round(f * r.w) - 2;
    for (let k = 0; k < 3; k++) {
      p.hline(bx, base - 2 - k * 2, 5, 0.45, N);
      p.set(bx + 4, base - 2 - k * 2, 0.9, k === 0 ? S : N);
    }
  });
  const rand = seeded(31);
  for (let k = 0; k < 10; k++) {
    const px = r.x + 2 + Math.floor(rand() * (r.w - 4));
    const py = r.y + Math.floor(rand() * (r.h * 0.7));
    if (Math.abs(px - cx) < head + 1 && py < top + head + 2) continue;
    p.set(px, py, 0.35, S, true);
  }
};

export const formProduct: Form = (p, r) => {
  const { x, y, w, h } = r;
  const rand = seeded(47);
  p.frame(x, y, w, h, 0.55, N);
  const headerH = Math.max(3, Math.round(h * 0.14));
  // cabeçalho
  p.rect(x + 2, y + 1, 2, Math.max(1, headerH - 2), 1, S);
  const navY = y + Math.floor(headerH / 2);
  for (let k = 0; k < 3; k++) p.hline(x + 6 + k * 5, navY, 3, 0.45, N);
  if (w > 30) p.rect(x + w - 8, y + 1, 6, Math.max(1, headerH - 2), 0.95, S);
  p.hline(x + 1, y + headerH, w - 2, 0.25, N);

  // barra lateral
  const sw = Math.max(5, Math.round(w * 0.2));
  const ct = y + headerH + 2;
  for (let ry = ct, k = 0; ry < y + h - 2; ry += 2, k++) {
    p.hline(x + 2, ry, sw - 3 - (k % 3), k === 1 ? 0.95 : 0.4, k === 1 ? S : N);
  }
  p.vline(x + sw, y + headerH + 1, h - headerH - 2, 0.2, N);

  // conteúdo
  const cx0 = x + sw + 2;
  const cw = w - sw - 4;
  const titleH = h >= 30 ? 2 : 1;
  p.rect(cx0, ct, Math.round(cw * 0.42), titleH, 0.8, N);
  p.hline(cx0, ct + titleH + 1, Math.round(cw * 0.28), 0.35, N);

  const cardsTop = ct + titleH + 3;
  const cardH = Math.max(3, Math.round(h * 0.2));
  const count = cw >= 24 ? 3 : 2;
  const cardW = Math.floor((cw - (count - 1) * 2) / count);
  for (let k = 0; k < count; k++) {
    const kx = cx0 + k * (cardW + 2);
    const live = k === 0;
    p.frame(kx, cardsTop, cardW, cardH, live ? 0.85 : 0.4, live ? S : N);
    p.hline(kx + 1, cardsTop + cardH - 2, Math.max(1, Math.round((cardW - 2) * (0.4 + k * 0.2))), live ? 0.9 : 0.5, live ? S : N);
    p.set(kx + 1, cardsTop + 1, 0.6, live ? B : N);
  }

  const chartTop = cardsTop + cardH + 2;
  const chartBottom = y + h - 2;
  const chartH = chartBottom - chartTop;
  if (chartH >= 3) {
    const barW = cw >= 30 ? 2 : 1;
    const bars = Math.floor((cw + 1) / (barW + 1));
    for (let k = 0; k < bars; k++) {
      const trend = 0.25 + (k / bars) * 0.6;
      const bh = Math.max(1, Math.round(chartH * Math.min(1, trend + rand() * 0.25)));
      const live = k >= bars - 3;
      p.rect(cx0 + k * (barW + 1), chartBottom - bh, barW, bh, live ? 0.9 : 0.4, live ? S : N, k === bars - 1);
    }
  }
};

/** Palavra em fonte bitmap, centralizada e na maior escala inteira que couber. */
export function formWord(text: string, opts: { cursor?: boolean; tone?: typeof S | typeof N | typeof B } = {}): Form {
  return (p, r) => {
    const unit = p.measureText(text, 1);
    const extra = opts.cursor ? 2 : 0;
    const scale = Math.max(1, Math.floor(Math.min(r.w / (unit.w + extra), r.h / unit.h)));
    const m = p.measureText(text, scale);
    const tx = r.x + Math.floor((r.w - m.w - extra * scale) / 2);
    const ty = r.y + Math.floor((r.h - m.h) / 2);
    p.text(text, tx, ty, scale, 0.95, opts.tone ?? S);
    if (opts.cursor) p.rect(tx + m.w + scale, ty + m.h - scale, scale, scale, 1, B, true);
  };
}

/** Ícone 7x7 (ou outra matriz) ampliado para a região. */
export function formGlyph(rows: readonly string[]): Form {
  return (p, r) => {
    const gh = rows.length;
    const gw = rows[0]?.length ?? 0;
    const scale = Math.max(1, Math.floor(Math.min(r.w / gw, r.h / gh)));
    const ox = r.x + Math.floor((r.w - gw * scale) / 2);
    const oy = r.y + Math.floor((r.h - gh * scale) / 2);
    p.pattern(rows, ox, oy, scale, 0.95);
  };
}

// ───────────────────────────────────────────── utilitários

/**
 * Cria uma ShapeFactory que desenha uma forma em uma região calculada
 * a partir do grid (ex.: lado direito no desktop, base no mobile).
 */
export function shapeFrom(form: Form, region?: (g: GridInfo) => Region | null): ShapeFactory {
  return (g) => {
    const p = new MatrixPainter(g.cols, g.rows);
    const r = region ? region(g) : { x: 1, y: 1, w: g.cols - 2, h: g.rows - 2 };
    if (!r || r.w < 6 || r.h < 5) return null;
    form(p, r);
    return p.toMask();
  };
}

export const pipelineForms = {
  ideia: formIdea,
  planejamento: formPlanning,
  stack: formStack,
  desenvolvimento: formDevelopment,
  integracoes: formIntegrations,
  ia: formAI,
  deploy: formDeploy,
  produto: formProduct,
} satisfies Record<string, Form>;

export type PipelineFormId = keyof typeof pipelineForms;
