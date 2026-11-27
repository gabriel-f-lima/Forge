"use client";

import { useEffect, useRef, type RefObject } from "react";

/**
 * Chama `onProgress(p)` (0..1) conforme o elemento atravessa a viewport,
 * sem re-renderizar o componente a cada frame.
 *
 * mode "through": 0 quando o topo do elemento toca o topo da viewport,
 *                 1 quando a base do elemento toca a base (seções sticky).
 * mode "enter":   0 quando o topo entra pela base da viewport,
 *                 1 quando a base do elemento chega à base da viewport.
 */
export function useScrollProgress<T extends HTMLElement>(
  ref: RefObject<T | null>,
  onProgress: (p: number) => void,
  mode: "through" | "enter" = "through",
) {
  const cb = useRef(onProgress);
  useEffect(() => {
    cb.current = onProgress;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    let last = -1;

    const measure = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      let p: number;
      if (mode === "through") {
        const span = rect.height - vh;
        p = span <= 0 ? (rect.top <= 0 ? 1 : 0) : -rect.top / span;
      } else {
        const span = rect.height;
        p = span <= 0 ? 1 : (vh - rect.top) / span;
      }
      p = Math.min(1, Math.max(0, p));
      if (Math.abs(p - last) > 0.0005) {
        last = p;
        cb.current(p);
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [ref, mode]);
}
