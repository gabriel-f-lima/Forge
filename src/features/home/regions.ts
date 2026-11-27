import type { Region } from "@/lib/matrix/painter";
import type { GridInfo } from "@/lib/matrix/types";

/** Converte o retângulo de um elemento DOM em coordenadas de célula do canvas. */
export function cellRect(grid: GridInfo, canvas: Element, el: Element) {
  const c = canvas.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const x = (px: number) => Math.floor((px - c.left - grid.offsetX) / grid.pitch);
  const y = (py: number) => Math.floor((py - c.top - grid.offsetY) / grid.pitch);
  return { x0: x(r.left), y0: y(r.top), x1: x(r.right), y1: y(r.bottom) };
}

/** Encaixa uma região na proporção desejada, centralizada. */
export function fitAspect(r: Region, aspect: number, maxW = Infinity): Region {
  let w = r.w;
  let h = r.h;
  if (w / h > aspect) w = Math.round(h * aspect);
  else h = Math.round(w / aspect);
  if (w > maxW) {
    w = maxW;
    h = Math.round(w / aspect);
  }
  return { x: r.x + Math.floor((r.w - w) / 2), y: r.y + Math.floor((r.h - h) / 2), w, h };
}
