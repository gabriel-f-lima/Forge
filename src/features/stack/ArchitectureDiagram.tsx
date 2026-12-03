"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { DiagramEdge, DiagramNode } from "./engine";

interface Line {
  key: string;
  n: number;
  d: string;
  x: number;
  y: number;
  both: boolean;
}

/** Junta ida e volta entre o mesmo par (ex.: cria a cobrança / avisa o pagamento) numa linha só. */
function merge(edges: DiagramEdge[]) {
  const map = new Map<string, { from: string; to: string; labels: string[]; both: boolean }>();
  for (const e of edges) {
    const key = [e.from, e.to].sort().join("|");
    const cur = map.get(key);
    if (!cur) map.set(key, { from: e.from, to: e.to, labels: [e.label], both: false });
    else {
      cur.labels.push(e.label);
      if (cur.from !== e.from) cur.both = true;
    }
  }
  return [...map.entries()].map(([key, v]) => ({ key, ...v }));
}

const COLUMNS = ["Quem usa", "Seu produto", "Serviços"];

/** Diagrama da arquitetura: três colunas e setas desenhadas entre as caixas (lista no celular). */
export function ArchitectureDiagram({ nodes, edges }: { nodes: DiagramNode[]; edges: DiagramEdge[] }) {
  const wrap = useRef<HTMLDivElement>(null);
  const refs = useRef(new Map<string, HTMLDivElement>());
  const [lines, setLines] = useState<Line[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const merged = merge(edges);
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const signature = nodes.map((n) => n.id).join() + merged.map((m) => m.key + m.labels.join()).join();

  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const draw = () => {
      const base = el.getBoundingClientRect();
      setSize({ w: base.width, h: base.height });
      // no celular as colunas empilham: a lista de ligações substitui as setas
      if (base.width < 640) return setLines([]);
      const next: Line[] = [];
      for (const [i, m] of merged.entries()) {
        const a = refs.current.get(m.from)?.getBoundingClientRect();
        const b = refs.current.get(m.to)?.getBoundingClientRect();
        const na = byId.get(m.from);
        const nb = byId.get(m.to);
        if (!a || !b || !na || !nb) continue;
        let x1: number, y1: number, x2: number, y2: number;
        if (na.column === nb.column) {
          [x1, y1, x2, y2] = [a.left + a.width / 2, a.bottom, b.left + b.width / 2, b.top];
        } else if (na.column < nb.column) {
          [x1, y1, x2, y2] = [a.right, a.top + a.height / 2, b.left, b.top + b.height / 2];
        } else {
          [x1, y1, x2, y2] = [a.left, a.top + a.height / 2, b.right, b.top + b.height / 2];
        }
        x1 -= base.left;
        x2 -= base.left;
        y1 -= base.top;
        y2 -= base.top;
        const vertical = na.column === nb.column;
        const c = vertical ? Math.abs(y2 - y1) / 2 : Math.abs(x2 - x1) / 2;
        const d = vertical
          ? `M${x1},${y1} C${x1},${y1 + c} ${x2},${y2 - c} ${x2},${y2}`
          : `M${x1},${y1} C${x1 + (x2 > x1 ? c : -c)},${y1} ${x2 - (x2 > x1 ? c : -c)},${y2} ${x2},${y2}`;
        next.push({ key: m.key, n: i + 1, d, x: (x1 + x2) / 2, y: (y1 + y2) / 2, both: m.both });
      }
      setLines(next);
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- redesenha quando muda o que aparece
  }, [signature]);

  return (
    <figure className="grid gap-4">
      <div ref={wrap} className="relative">
        <div className="grid gap-6 sm:grid-cols-3 sm:gap-16">
          {COLUMNS.map((title, col) => (
            <div key={title} className="grid content-center gap-4">
              <p className="text-[0.75rem] font-medium text-ink-400">{title}</p>
              {nodes
                .filter((n) => n.column === col)
                .map((n) => (
                  <div
                    key={n.id}
                    ref={(el) => {
                      if (el) refs.current.set(n.id, el);
                      else refs.current.delete(n.id);
                    }}
                    className={col === 1 ? "relative z-10 rounded-xl border border-signal/50 bg-[linear-gradient(180deg,rgb(45_255_133/0.16),#0c100e)] px-3 py-2.5 shadow-[inset_0_1px_0_rgb(255_255_255/0.1),0_10px_24px_-14px_rgb(45_255_133/0.6)]" : "row-3d relative z-10 rounded-xl px-3 py-2.5"}
                  >
                    <p className="text-[0.875rem] font-semibold text-ink-50">{n.label}</p>
                    <p className="text-[0.6875rem] text-ink-400">{n.sub}</p>
                  </div>
                ))}
            </div>
          ))}
        </div>
        {lines.length > 0 && (
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 text-ink-400" width={size.w} height={size.h}>
            <defs>
              <marker id="seta" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L8,4 L0,8 z" fill="currentColor" />
              </marker>
            </defs>
            {lines.map((l) => (
              <path key={l.key} d={l.d} fill="none" stroke="currentColor" strokeWidth="1.25" markerEnd="url(#seta)" markerStart={l.both ? "url(#seta)" : undefined} />
            ))}
          </svg>
        )}
        {/* número no meio de cada seta; o que ela significa está na legenda abaixo */}
        {lines.map((l) => (
          <span
            key={l.key}
            aria-hidden="true"
            className="pointer-events-none absolute z-20 grid size-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-signal/40 bg-void text-[0.625rem] font-semibold text-signal shadow-[0_0_10px_-2px_rgb(45_255_133/0.6)]"
            style={{ left: l.x, top: l.y }}
          >
            {l.n}
          </span>
        ))}
      </div>
      <figcaption>
        <ol className="grid gap-1.5 border-t border-white/[0.06] pt-4 text-[0.8125rem] text-ink-300 sm:grid-cols-2">
          {merged.map((m, i) => (
            <li key={m.key} className="flex gap-2.5">
              <span className="step-3d size-5 rounded-full text-[0.625rem]">{i + 1}</span>
              <span className="min-w-0">
                <strong className="font-medium text-ink-100">{byId.get(m.from)?.label}</strong> {m.both ? "↔" : "→"}{" "}
                <strong className="font-medium text-ink-100">{byId.get(m.to)?.label}</strong>
                <span className="text-ink-400">: {m.labels.join(" · ")}</span>
              </span>
            </li>
          ))}
        </ol>
      </figcaption>
    </figure>
  );
}
