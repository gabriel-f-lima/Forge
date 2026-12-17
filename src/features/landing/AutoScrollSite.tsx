"use client";

import { type CSSProperties, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils/cn";
import { NearContext } from "./LoadNear";

const WIDTH = 1280;

/**
 * Site inteiro com 1280px, encolhido para a largura da moldura. Com `auto`, rola sozinho
 * do topo ao fim e volta (mais devagar com movimento reduzido). Só decorativo: sem foco nem clique.
 * O site só é montado quando a moldura chega perto da tela (ou o LoadNear em volta avisa): a
 * página abre leve, sem as fotos e as fontes de todos os exemplos.
 */
export function AutoScrollSite({
  children,
  auto = false,
  time = 22,
  fill = false,
  className,
}: {
  children: React.ReactNode;
  auto?: boolean;
  time?: number;
  /** Ocupa a caixa inteira do pai (posição absoluta). */
  fill?: boolean;
  className?: string;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const scaler = useRef<HTMLDivElement>(null);
  const [m, setM] = useState({ scale: 0.5, height: 0, view: 0 });
  const groupNear = useContext(NearContext);
  const [selfNear, setSelfNear] = useState(false);
  const show = groupNear ?? selfNear;

  useEffect(() => {
    const v = viewport.current;
    if (groupNear !== null || !v) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        setSelfNear(true);
        io.disconnect();
      },
      { rootMargin: "700px 0px" },
    );
    io.observe(v);
    return () => io.disconnect();
  }, [groupNear]);

  useLayoutEffect(() => {
    const v = viewport.current;
    const s = scaler.current;
    if (!v || !s) return;
    const measure = () => setM({ scale: v.clientWidth / WIDTH, height: s.scrollHeight, view: v.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(v);
    ro.observe(s);
    return () => ro.disconnect();
  }, []);

  const travel = Math.max(0, m.height * m.scale - m.view);
  return (
    // content-visibility: fora da tela, o navegador nem monta o site (nem baixa as fontes dele)
    <div ref={viewport} className={cn("overflow-hidden [content-visibility:auto]", fill ? "absolute inset-0" : "relative", className)} aria-hidden="true" inert>
      <div
        className={cn("absolute top-0 left-0 w-full", auto && travel > 0 && "site-scroll")}
        style={{ height: m.height * m.scale, "--scroll-to": `-${travel}px`, "--scroll-time": `${time}s` } as CSSProperties}
      >
        <div
          ref={scaler}
          className="pointer-events-none origin-top-left select-none"
          style={{ width: WIDTH, transform: `scale(${m.scale})`, ["--hero-h" as string]: "760px" }}
        >
          {show && children}
        </div>
      </div>
    </div>
  );
}
