"use client";

import { useCallback, useEffect, useRef, type CSSProperties } from "react";
import { MatrixField, type MatrixFieldHandle } from "@/components/matrix/MatrixField";
import { Button } from "@/components/ui/Button";
import { RevealWords } from "@/components/ui/Reveal";
import { routes, siteConfig } from "@/config/site";
import { formIntegrations, formProduct, formStack, formWord, type Form } from "@/lib/matrix/forms";
import { MatrixPainter } from "@/lib/matrix/painter";
import type { RevealOrder, ShapeFactory } from "@/lib/matrix/types";
import { pad } from "@/lib/utils/format";
import type { ModuleDefinition } from "@/types/forge";
import { cellRect, fitAspect } from "./regions";

interface HeroProps {
  bootLines: readonly { label: string; result: string }[];
  modules: Pick<ModuleDefinition, "id" | "name">[];
}

/** Ciclo de construções exibidas pela malha no hero. */
const CYCLE: { form: Form; order: RevealOrder }[] = [
  { form: formProduct, order: "sweep-y" },
  { form: formIntegrations, order: "radial" },
  { form: formWord("FORGE", { cursor: true }), order: "sweep-x" },
  { form: formStack, order: "diagonal" },
];

const BOOT_STEP = 0.22; // s entre linhas do log
const BOOT_START = 0.35;

export function Hero({ bootLines, modules }: HeroProps) {
  const matrix = useRef<MatrixFieldHandle>(null);
  const canvasWrap = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HTMLSpanElement>(null);

  const done = BOOT_START + bootLines.length * BOOT_STEP + 0.6;

  /**
   * Região livre para a construção: à direita do texto e acima do log (desktop)
   * ou abaixo do texto (mobile). Medida no DOM a cada recálculo.
   */
  const regionFor = useCallback<(form: Form) => ShapeFactory>(
    (form) => (g) => {
      const canvas = canvasWrap.current;
      const content = contentRef.current;
      const rail = bottomRef.current;
      const log = logRef.current;
      if (!canvas || !content || !rail) return null;
      const c = cellRect(g, canvas, content);
      const b = cellRect(g, canvas, rail);
      const logVisible = !!log && log.offsetWidth > 0;
      const l = logVisible ? cellRect(g, canvas, log) : null;

      let region = null;
      const rx = c.x1 + 4;
      const top = Math.max(c.y0 - 5, 6);
      const rightLimit = (l ? l.y0 : b.y0) - 3;
      if (g.cols - 3 - rx >= 24 && rightLimit - top >= 14) {
        region = fitAspect({ x: rx, y: top, w: g.cols - 3 - rx, h: rightLimit - top }, 1.3, 64);
      } else if (b.y0 - 3 - (c.y1 + 3) >= 9) {
        region = fitAspect({ x: 2, y: c.y1 + 3, w: g.cols - 4, h: b.y0 - 3 - (c.y1 + 3) }, 1.45);
      }
      if (!region || region.w < 14) return null;
      const p = new MatrixPainter(g.cols, g.rows);
      form(p, region);
      return p.toMask();
    },
    [],
  );

  // ciclo de construções
  useEffect(() => {
    let step = 0;
    let timer: ReturnType<typeof setTimeout>;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const run = () => {
      const { form, order } = CYCLE[step % CYCLE.length];
      matrix.current?.setShape(regionFor(form), { duration: 1500, order, dissolve: "random" });
      step++;
      if (!reduced) timer = setTimeout(run, 6800);
    };
    timer = setTimeout(run, reduced ? 0 : 1500);

    // o layout do texto muda quando as fontes carregam ou a tela muda de tamanho
    const refresh = () => matrix.current?.refreshShape();
    document.fonts?.ready.then(refresh);
    const ro = new ResizeObserver(refresh);
    if (contentRef.current) ro.observe(contentRef.current);
    return () => {
      clearTimeout(timer);
      ro.disconnect();
    };
  }, [regionFor]);

  // leitura de coordenadas do ponteiro (HUD), sem re-render
  useEffect(() => {
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const g = matrix.current?.getGrid();
        const el = canvasWrap.current;
        if (!g || !el || !hudRef.current) return;
        const r = el.getBoundingClientRect();
        const x = Math.floor((e.clientX - r.left - g.offsetX) / g.pitch);
        const y = Math.floor((e.clientY - r.top - g.offsetY) / g.pitch);
        if (x < 0 || y < 0 || x >= g.cols || y >= g.rows) return;
        hudRef.current.textContent = `X ${pad(x, 3)} · Y ${pad(y, 3)}`;
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden">
      {/* malha */}
      <div ref={canvasWrap} className="absolute inset-0 -z-10">
        <MatrixField ref={matrix} preset="hero" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_0%_45%,rgb(3_4_3/0.78)_0%,rgb(3_4_3/0.35)_45%,transparent_70%)]"
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-void" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-void to-transparent" />
      </div>

      <div className="container-forge flex min-h-svh flex-col pt-[calc(var(--header-h)+1.75rem)] pb-5 md:pb-8">
        {/* barra de sistema */}
        <div className="label-sys flex items-center gap-3 text-ink-400">
          <span className="flex items-center gap-[3px]" aria-hidden="true">
            {Array.from({ length: 8 }, (_, i) => (
              <i
                key={i}
                className="boot-cell block size-[5px]"
                style={{ "--delay": `${BOOT_START + i * ((done - BOOT_START) / 8)}s` } as CSSProperties}
              />
            ))}
          </span>
          <span className="text-ink-200">
            FORGE/OS<span className="hidden sm:inline"> {siteConfig.version}</span>
          </span>
          <span aria-hidden="true" className="hidden text-ink-600 sm:inline">
            —
          </span>
          <span className="relative">
            <span className="boot-pending" style={{ "--done": `${done}s` } as CSSProperties}>
              inicializando<span className="animate-blink">_</span>
            </span>
            <span className="boot-ready absolute top-0 left-0 whitespace-nowrap text-signal" style={{ "--done": `${done}s` } as CSSProperties}>
              pronto para construir
            </span>
          </span>
        </div>

        {/* conteúdo + log */}
        <div className="mt-10 sm:mt-14 lg:mt-[6vh] lg:flex lg:items-end lg:justify-between lg:gap-10">
        <div ref={contentRef} className="lg:w-fit">
          <RevealWords
            as="h1"
            id="hero-title"
            immediate
            delay={250}
            lines={["Pare de apenas usar IA.", "Comece a", "construir", "com ela."]}
            accent={["construir"]}
            lineClassNames={[
              "mb-3 text-[clamp(1.35rem,2.6vw,2.4rem)] leading-[1.05] tracking-[-0.02em] text-ink-300 md:mb-5",
            ]}
            className="font-display text-[clamp(3.4rem,7.8vw,8rem)] leading-[0.86] text-ink-50"
          />
          <p
            className="step-in mt-8 max-w-[34rem] text-[1.0625rem] leading-relaxed text-pretty text-ink-300 md:mt-10 md:text-lg"
            style={{ "--delay": "0.9s" } as CSSProperties}
          >
            A FORGE reúne conhecimento, ferramentas, agentes e recursos práticos para transformar ideias em{" "}
            <span className="text-ink-100">produtos e projetos reais</span>.
          </p>
          <div
            className="step-in mt-8 flex flex-col gap-3 sm:flex-row sm:items-center md:mt-10"
            style={{ "--delay": "1.05s" } as CSSProperties}
          >
            <Button href={routes.getStarted} size="lg" arrow>
              Começar a construir
            </Button>
            <Button href={routes.explore} size="lg" variant="secondary">
              Explorar a FORGE
            </Button>
          </div>
        </div>
          <div
            ref={logRef}
            aria-hidden="true"
            className="hidden w-[21rem] shrink-0 border border-ink-700 bg-ink-950/70 p-4 font-mono text-[0.6875rem] leading-[1.35rem] backdrop-blur-md lg:block"
          >
            <div className="mb-2 flex items-center justify-between text-ink-500">
              <span>forge://boot</span>
              <span>{bootLines.length}/{bootLines.length}</span>
            </div>
            {bootLines.map((line, i) => {
              const delay = `${BOOT_START + i * BOOT_STEP}s`;
              return (
                <div key={line.label} className="boot-line flex gap-2 text-ink-300" style={{ "--delay": delay } as CSSProperties}>
                  <span className="text-ink-600">›</span>
                  <span className="whitespace-nowrap">{line.label}</span>
                  <span className="boot-dots min-w-0 flex-1 overflow-hidden whitespace-nowrap text-ink-700" style={{ "--delay": delay } as CSSProperties}>
                    {".".repeat(60)}
                  </span>
                  <span className="boot-result text-signal" style={{ "--delay": delay } as CSSProperties}>
                    {line.result}
                  </span>
                </div>
              );
            })}
            <div className="boot-line mt-1 text-ink-50" style={{ "--delay": `${done}s` } as CSSProperties}>
              <span className="text-signal">›</span> sistema pronto<span className="animate-blink">_</span>
            </div>
          </div>

        </div>

        {/* base: módulos + log de inicialização */}
        <div ref={bottomRef} className="mt-auto flex items-end justify-between gap-8 pt-10">
          <div className="min-w-0">
            <p className="label-sys mb-3 hidden items-center gap-3 text-ink-500 md:flex">
              <span>Módulos</span>
              <span ref={hudRef} className="text-ink-600 tabular-nums">
                X 000 · Y 000
              </span>
            </p>
            <p className="label-sys flex items-center gap-2 text-ink-300 md:hidden">
              <i aria-hidden="true" className="boot-cell block size-[5px]" style={{ "--delay": `${done}s` } as CSSProperties} />
              {modules.length} módulos online
            </p>
            <ul className="label-sys hidden flex-wrap gap-x-5 gap-y-2 text-ink-300 md:flex" aria-label="Módulos do sistema">
              {modules.map((m, i) => (
                <li key={m.id} className="flex items-center gap-2">
                  <i
                    aria-hidden="true"
                    className="boot-cell block size-[5px]"
                    style={{ "--delay": `${BOOT_START + 0.4 + i * 0.16}s` } as CSSProperties}
                  />
                  {m.name}
                </li>
              ))}
            </ul>
          </div>

          <a href="#construir" className="label-sys flex shrink-0 items-center gap-3 self-end text-ink-400 transition-colors hover:text-ink-50 lg:hidden">
            Rolar
            <span aria-hidden="true" className="relative block h-6 w-[5px] overflow-hidden bg-ink-800">
              <i className="absolute inset-x-0 top-0 block h-[5px] animate-[bus_1.8s_linear_infinite] bg-signal [--bus-distance:500%]" />
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
