"use client";

import { type CSSProperties, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils/cn";
import { NearContext } from "./LoadNear";

const WIDTH = 1280;

/**
 * Fila de montagem: cada miniatura é um site inteiro (dezenas de milissegundos para montar e
 * calcular). Quando várias chegam perto juntas (a faixa da galeria), montar todas de uma vez
 * travava a rolagem; aqui entra uma por vez, nos intervalos livres do navegador.
 */
const queue: (() => void)[] = [];
let pumping = false;
const later = (fn: () => void) =>
  typeof requestIdleCallback === "function" ? requestIdleCallback(fn, { timeout: 250 }) : window.setTimeout(fn, 40);
function pump() {
  const next = queue.shift();
  if (!next) {
    pumping = false;
    return;
  }
  next();
  later(pump);
}
function enqueueMount(fn: () => void) {
  queue.push(fn);
  if (!pumping) {
    pumping = true;
    later(pump);
  }
  return () => {
    const i = queue.indexOf(fn);
    if (i >= 0) queue.splice(i, 1);
  };
}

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
  const near = groupNear ?? selfNear;
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (near && !show) return enqueueMount(() => setShow(true));
  }, [near, show]);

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
    // contain: strict isola a miniatura (tamanho vem da moldura): montar o site ou a fonte dele chegar
    // recalcula só o que está aqui dentro, não a página. Sem content-visibility: ele refazia o site
    // inteiro toda vez que a moldura voltava para a tela, bem no meio da rolagem (e a cada cartão da
    // faixa que desliza). Quem segura o peso de abrir a página é a montagem só quando chega perto.
    <div ref={viewport} className={cn("overflow-hidden [contain:strict]", fill ? "absolute inset-0" : "relative", className)} aria-hidden="true" inert>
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
