"use client";

import { useLayoutEffect, useRef, useState } from "react";

type Box = { x: number; y: number; w: number; h: number };

const pad = (b: Box) => Math.max(2, Math.min(6, b.h * 0.05));

/**
 * Contorno de "selecionado" em cima do título de verdade da prévia (como no editor).
 * Mede o título depois que a prévia encolhe e de novo quando muda de tamanho ou a fonte carrega.
 */
export function SelectedTitle({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Box | null>(null);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const title = () => root.querySelector<HTMLElement>(".site-view section h1, .site-view section h2");
    const measure = () => {
      const t = title();
      if (!t) return setBox(null);
      const r = root.getBoundingClientRect();
      const b = t.getBoundingClientRect();
      setBox({ x: b.left - r.left, y: b.top - r.top, w: b.width, h: b.height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    // a prévia muda a escala por dentro (sem mudar o tamanho de fora): observa as camadas e o título
    root.querySelectorAll<HTMLElement>(":scope > div, :scope > div > div").forEach((el) => ro.observe(el));
    const t = title();
    if (t) ro.observe(t);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={ref} className="relative h-full">
      {children}
      {box && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute rounded-[5px] outline-2 outline-signal"
          // folga proporcional ao tamanho da prévia: não encosta no rótulo de cima nem no texto de baixo
          style={{ left: box.x - pad(box), top: box.y - 1, width: box.w + pad(box) * 2, height: box.h + 2 }}
        />
      )}
    </div>
  );
}
