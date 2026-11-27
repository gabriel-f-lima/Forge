"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { MatrixGlyph } from "@/components/matrix/MatrixGlyph";
import { PixelArrow } from "@/components/ui/PixelArrow";
import { Reveal, RevealWords } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { getArea } from "@/config/areas";
import { track } from "@/integrations/analytics";
import { cn } from "@/lib/utils/cn";
import type { ModuleDefinition, ModuleId } from "@/types/forge";

/**
 * Os módulos como um barramento: cada linha é um processo do sistema.
 * Focar um módulo acende suas conexões com os demais.
 */
export function Ecosystem({ modules }: { modules: ModuleDefinition[] }) {
  const [active, setActive] = useState<ModuleId>(modules[0].id);
  const current = modules.find((m) => m.id === active) ?? modules[0];
  const linked = new Set(current.connects);

  const focus = (id: ModuleId) => {
    if (id === active) return;
    setActive(id);
    track({ name: "module_focused", props: { module: id } });
  };

  return (
    <section aria-labelledby="eco-title" className="relative py-24 md:py-32 lg:py-40">
      <div className="container-forge">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <Reveal>
              <SectionLabel index="04">Ecossistema</SectionLabel>
            </Reveal>
            <RevealWords
              id="eco-title"
              lines={["Sete módulos.", "Um único sistema."]}
              lineClassNames={["", "text-ink-400"]}
              className="font-display mt-6 text-display-lg text-ink-50"
            />
          </div>
          <Reveal className="lg:col-span-4" delay={150}>
            <p className="max-w-md text-base leading-relaxed text-pretty text-ink-300 md:text-lg">
              Cada parte da FORGE conversa com as outras. O que você aprende vira stack, a stack vira projeto, o projeto
              ganha um agente — e chega a clientes reais.
            </p>
          </Reveal>
        </div>

        <Reveal className="relative mt-14 md:mt-20" delay={100}>
          {/* barramento */}
          <div aria-hidden="true" className="absolute top-0 bottom-0 left-[0.3rem] w-px overflow-hidden bg-ink-700 md:left-[0.55rem]">
            {[0, 1.1, 2.3].map((d) => (
              <i
                key={d}
                className="absolute inset-x-0 top-0 block h-[6%] animate-bus bg-gradient-to-b from-transparent to-signal [--bus-distance:1700%]"
                style={{ animationDelay: `${d}s` }}
              />
            ))}
          </div>

          <ol className="border-t border-ink-700">
            {modules.map((m) => {
              const isActive = m.id === active;
              const isLinked = !isActive && linked.has(m.id);
              return (
                <li
                  key={m.id}
                  className="relative border-b border-ink-700"
                  onMouseEnter={() => focus(m.id)}
                >
                  {/* nó no barramento */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute top-[1.85rem] left-0 z-10 block size-[0.65rem] transition-all duration-500 md:top-1/2 md:left-[0.25rem] md:-translate-y-1/2",
                      isActive && "bg-signal shadow-[0_0_14px_rgb(45_255_133/0.9)]",
                      isLinked && "bg-signal-deep ring-1 ring-signal/60",
                      !isActive && !isLinked && "bg-ink-700",
                    )}
                  />
                  <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 pl-7 md:grid-cols-12 md:gap-x-6 md:pl-10">
                    <button
                      type="button"
                      onClick={() => focus(m.id)}
                      onFocus={() => focus(m.id)}
                      aria-expanded={isActive}
                      aria-controls={`mod-${m.id}`}
                      className="group col-span-1 flex min-w-0 items-baseline gap-4 py-5 text-left md:col-span-7 md:py-7"
                    >
                      <span className={cn("w-9 shrink-0 font-mono text-[0.6875rem] transition-colors", isActive || isLinked ? "text-signal" : "text-ink-500")}>
                        {m.code}
                      </span>
                      <span
                        className={cn(
                          "font-display-wide truncate text-[clamp(2rem,6.4vw,6rem)] leading-[0.9] transition-colors duration-500",
                          isActive ? "text-ink-50" : isLinked ? "text-ink-400" : "text-ink-700 group-hover:text-ink-500",
                        )}
                      >
                        {m.name}
                      </span>
                      {isActive && (
                        <span aria-hidden="true" className="hidden size-[0.5em] animate-blink self-center bg-signal text-[clamp(2rem,6.4vw,6rem)] md:block" />
                      )}
                    </button>

                    <span className="md:hidden" aria-hidden="true">
                      <MatrixGlyph glyph={m.glyph} cell={3} gap={1} active={isActive} />
                    </span>

                    <div
                      id={`mod-${m.id}`}
                      className={cn(
                        "col-span-2 grid grid-cols-1 transition-[grid-template-rows,opacity] duration-500 ease-(--ease-forge) md:col-span-5 md:grid-rows-[1fr]",
                        isActive ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-100 md:opacity-40",
                      )}
                    >
                      <div className="min-h-0 overflow-hidden">
                        <div className="flex gap-6 pb-6 md:items-center md:py-6">
                          <div className="min-w-0 flex-1">
                            <p className={cn("text-[0.9375rem] font-medium transition-colors", isActive ? "text-ink-50" : "text-ink-400")}>
                              {m.label}
                            </p>
                            <p
                              className={cn(
                                "mt-2 text-sm leading-relaxed text-pretty text-ink-300 transition-opacity duration-500",
                                isActive ? "opacity-100" : "md:opacity-0",
                              )}
                            >
                              {m.description}
                            </p>
                            <div className={cn("mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 transition-opacity duration-500", isActive ? "opacity-100" : "md:pointer-events-none md:opacity-0")}>
                              {m.areas.map((a) => {
                                const area = getArea(a);
                                return (
                                  <Link
                                    key={a}
                                    href={area.href}
                                    tabIndex={isActive ? 0 : -1}
                                    className="group/link label-sys flex items-center gap-2 text-[0.625rem] text-ink-200 transition-colors hover:text-signal"
                                  >
                                    {area.title}
                                    <PixelArrow className="size-2 transition-transform group-hover/link:translate-x-0.5" />
                                  </Link>
                                );
                              })}
                              <span className="label-sys text-[0.5625rem] text-ink-500">
                                ↔ {m.connects.length} conexões
                              </span>
                            </div>
                          </div>
                          <span className="hidden md:block" aria-hidden="true">
                            <MatrixGlyph glyph={m.glyph} cell={6} gap={2} active={isActive} />
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>

          <p className="label-sys mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 pl-7 text-[0.625rem] text-ink-500 md:pl-10" style={{} as CSSProperties}>
            <span className="flex items-center gap-2">
              <i aria-hidden="true" className="block size-1.5 bg-signal" /> módulo em foco
            </span>
            <span className="flex items-center gap-2">
              <i aria-hidden="true" className="block size-1.5 bg-signal-deep ring-1 ring-signal/60" /> conectado
            </span>
            <span className="text-ink-400">
              {current.name} → {current.connects.map((c) => modules.find((x) => x.id === c)?.name).join(" · ")}
            </span>
          </p>
        </Reveal>
      </div>
    </section>
  );
}
