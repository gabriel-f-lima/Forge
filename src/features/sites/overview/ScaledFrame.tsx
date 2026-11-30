"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils/cn";

const WIDTH = 1280;

/** Mostra o conteúdo com 1280px de largura, encolhido para caber na caixa (miniatura fiel). */
export function ScaledFrame({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.28);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / WIDTH));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    // a camada interna fica fora do fluxo: a largura de 1280px não alarga a página no celular
    <div ref={ref} className={cn("relative", className)} aria-hidden="true" inert>
      <div className="pointer-events-none absolute top-0 left-0 origin-top-left select-none" style={{ width: WIDTH, transform: `scale(${scale})` }}>
        {children}
      </div>
    </div>
  );
}
