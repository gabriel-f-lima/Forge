"use client";

import { createContext, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils/cn";

/** `true` quando o bloco já chegou perto da tela; `null` fora de um LoadNear. */
export const NearContext = createContext<boolean | null>(null);

/**
 * Carrega de uma vez as imagens "lazy" de dentro quando o bloco chega perto da tela, e avisa as
 * miniaturas de site (AutoScrollSite) para se montarem. Serve para faixas que deslizam de lado:
 * cada cartão só entraria quando já estivesse na tela, e apareceria atrasado.
 */
export function LoadNear({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        setNear(true);
        el.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((img) => (img.loading = "eager"));
        io.disconnect();
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={cn(className)}>
      <NearContext value={near}>{children}</NearContext>
    </div>
  );
}
