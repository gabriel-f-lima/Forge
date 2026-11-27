"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { MatrixField, type MatrixFieldHandle } from "@/components/matrix/MatrixField";
import { Corners } from "@/components/matrix/Corners";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Tag } from "@/components/ui/Tag";
import { track } from "@/integrations/analytics";
import { pipelineForms, shapeFrom } from "@/lib/matrix/forms";
import { useInView } from "@/lib/hooks/useInView";
import { useScrollProgress } from "@/lib/hooks/useScrollProgress";
import type { RevealOrder, ShapeFactory } from "@/lib/matrix/types";
import { cn } from "@/lib/utils/cn";
import { pad } from "@/lib/utils/format";
import type { ModuleDefinition, PipelineStage, PipelineStageId } from "@/types/forge";

interface IdeaToProductProps {
  stages: PipelineStage[];
  modules: Pick<ModuleDefinition, "id" | "name" | "code">[];
}

const ORDERS: RevealOrder[] = ["radial", "sweep-y", "sweep-y", "sweep-x", "radial", "diagonal", "sweep-y", "sweep-x"];

/**
 * Seção sticky guiada pelo scroll: cada etapa reconstrói a malha.
 * As etapas também são botões — clicar leva o scroll até a etapa.
 */
export function IdeaToProduct({ stages, modules }: IdeaToProductProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const matrix = useRef<MatrixFieldHandle>(null);
  const localBar = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const inView = useInView(stickyRef, { rootMargin: "0px" });
  const n = stages.length;

  const shapes = useMemo(() => {
    const out = {} as Record<PipelineStageId, ShapeFactory>;
    for (const s of stages) out[s.id] = shapeFrom(pipelineForms[s.id], (g) => ({ x: 2, y: 2, w: g.cols - 4, h: g.rows - 4 }));
    return out;
  }, [stages]);

  useScrollProgress(sectionRef, (p) => {
    const raw = p * n;
    const idx = Math.min(n - 1, Math.floor(raw));
    if (localBar.current) localBar.current.style.transform = `scaleX(${Math.min(1, raw - idx)})`;
    if (idx !== activeRef.current) {
      activeRef.current = idx;
      setActive(idx);
    }
  });

  // monta a forma da etapa ativa
  useEffect(() => {
    if (!inView) return;
    const stage = stages[active];
    matrix.current?.setShape(shapes[stage.id], { duration: 1000, order: ORDERS[active % ORDERS.length], dissolve: "random" });
    track({ name: "pipeline_stage_viewed", props: { stage: stage.id } });
  }, [active, inView, shapes, stages]);

  const goTo = (i: number) => {
    const el = sectionRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = el.offsetHeight - window.innerHeight;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: top + ((i + 0.35) / n) * span, behavior: reduced ? "auto" : "smooth" });
  };

  const stage = stages[active];
  const mod = modules.find((m) => m.id === stage.module);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="pipeline-title"
      className="relative h-[calc(var(--n)*48svh+100svh)] lg:h-[calc(var(--n)*62svh+100svh)]"
      style={{ "--n": n } as CSSProperties}
    >
      <div ref={stickyRef} className="sticky top-0 flex h-svh flex-col pt-[calc(var(--header-h)+1rem)] pb-4 lg:pt-[calc(var(--header-h)+2.5rem)] lg:pb-10">
        <div className="container-forge grid grid-cols-1 min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)_auto] gap-4 lg:grid-cols-12 lg:grid-rows-1 lg:gap-10">
          {/* coluna: título + etapas */}
          <div className="flex min-h-0 flex-col lg:col-span-5">
            <SectionLabel index="03">Do conceito ao deploy</SectionLabel>
            <h2 id="pipeline-title" className="font-display mt-3 text-[clamp(1.9rem,4.4vw,4.75rem)] leading-[0.95] text-ink-50 lg:mt-6">
              De uma ideia
              <br />
              <span className="text-ink-400">a um produto.</span>
            </h2>

            <ol className="mt-8 hidden flex-1 flex-col justify-end lg:flex" aria-label="Etapas">
              {stages.map((s, i) => {
                const state = i < active ? "done" : i === active ? "active" : "next";
                return (
                  <li key={s.id} className="relative">
                    <button
                      type="button"
                      onClick={() => goTo(i)}
                      aria-current={state === "active" ? "step" : undefined}
                      className="group flex w-full items-center gap-4 py-[0.55rem] text-left"
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "block size-2 shrink-0 transition-all duration-500",
                          state === "active" && "bg-signal shadow-[0_0_10px_rgb(45_255_133/0.9)]",
                          state === "done" && "bg-signal-dim",
                          state === "next" && "bg-ink-600 group-hover:bg-ink-400",
                        )}
                      />
                      <span className="w-6 font-mono text-[0.6875rem] text-ink-500">{pad(i + 1)}</span>
                      <span
                        className={cn(
                          "font-display text-[1.35rem] leading-none transition-colors duration-500 xl:text-[1.6rem]",
                          state === "active" ? "text-ink-50" : state === "done" ? "text-ink-400" : "text-ink-600 group-hover:text-ink-300",
                        )}
                      >
                        {s.name}
                      </span>
                      {state === "active" && (
                        <span className="relative ml-auto hidden h-px w-24 bg-ink-700 xl:block" aria-hidden="true">
                          <span ref={localBar} className="absolute inset-0 origin-left bg-signal" />
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* viewport da etapa */}
          <div className="relative flex min-h-0 flex-col border border-ink-700 bg-ink-950 lg:col-span-7">
            <Corners size={6} active />
            <div className="flex items-center justify-between gap-4 border-b border-ink-700 px-4 py-2.5 md:px-5 md:py-3">
              <p className="label-sys text-[0.625rem] text-ink-400">
                Etapa <span className="text-ink-50">{pad(active + 1)}</span>
                <span className="text-ink-600">/{pad(n)}</span>
              </p>
              <p className="label-sys flex items-center gap-2 text-[0.625rem] text-ink-500">
                {mod && (
                  <>
                    <span>{mod.code}</span>
                    <Tag tone="signal">{mod.name}</Tag>
                  </>
                )}
              </p>
            </div>
            <div className="relative min-h-0 flex-1">
              <MatrixField ref={matrix} preset="stage" className="absolute inset-0" />
            </div>
            <div className="border-t border-ink-700 px-4 py-4 md:px-5 md:py-5">
              <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-8">
                <div key={stage.id} className="step-in min-w-0" style={{ "--delay": "0.05s" } as CSSProperties}>
                  <p className="font-display text-[1.75rem] leading-none text-ink-50 md:text-[2.25rem]">{stage.name}</p>
                  <p className="mt-2 max-w-lg text-sm leading-relaxed text-pretty text-ink-300 md:text-[0.9375rem]">{stage.description}</p>
                </div>
                <ul className="flex shrink-0 flex-wrap gap-1.5 md:max-w-[15rem] md:justify-end">
                  {stage.resources.map((r) => (
                    <li key={r}>
                      <Tag tone="outline">{r}</Tag>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* stepper mobile */}
          <ol className="grid grid-cols-8 gap-1 lg:hidden" aria-label="Etapas">
            {stages.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Etapa ${i + 1}: ${s.name}`}
                  aria-current={i === active ? "step" : undefined}
                  className="flex w-full flex-col items-center gap-1.5 py-1"
                >
                  <span
                    className={cn(
                      "block h-1.5 w-full transition-colors duration-500",
                      i < active ? "bg-signal-dim" : i === active ? "bg-signal shadow-[0_0_8px_rgb(45_255_133/0.7)]" : "bg-ink-700",
                    )}
                  />
                  <span className={cn("font-mono text-[0.5625rem]", i === active ? "text-ink-50" : "text-ink-500")}>{pad(i + 1)}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
