"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Marca `data-map` para animar a entrada quando o bloco chega na tela (o CSS decide o quê).
 * Se já estiver visível ao abrir, ou com movimento reduzido, nada fica escondido.
 */
export function MapReveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    if (r.height > 0 && r.top < innerHeight && r.bottom > 0) return;
    el.dataset.map = "wait";
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        el.dataset.map = "on";
        io.disconnect();
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
