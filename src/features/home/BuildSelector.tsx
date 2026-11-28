"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { Corners } from "@/components/matrix/Corners";
import { MatrixGlyph } from "@/components/matrix/MatrixGlyph";
import { MatrixMeter } from "@/components/matrix/MatrixMeter";
import { PixelArrow } from "@/components/ui/PixelArrow";
import { Reveal, RevealWords } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Tag } from "@/components/ui/Tag";
import { getArea } from "@/config/areas";
import type { ComposedBuildPath } from "@/domain/build-path";
import { track } from "@/integrations/analytics";
import { cn } from "@/lib/utils/cn";
import { pad } from "@/lib/utils/format";

const COMPILE_MS = 520;

export function BuildSelector({ paths }: { paths: ComposedBuildPath[] }) {
  const [selected, setSelected] = useState(paths[0].id);
  const [run, setRun] = useState(0);
  const [compiling, setCompiling] = useState(false);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const path = paths.find((p) => p.id === selected) ?? paths[0];

  useEffect(() => {
    if (!run) return;
    const t = setTimeout(() => setCompiling(false), COMPILE_MS);
    return () => clearTimeout(t);
  }, [run]);

  const select = (id: ComposedBuildPath["id"]) => {
    if (id === selected) return;
    setSelected(id);
    setCompiling(true);
    setRun((r) => r + 1);
    track({ name: "build_type_selected", props: { type: id } });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"];
    if (!keys.includes(e.key)) return;
    e.preventDefault();
    const idx = paths.findIndex((p) => p.id === selected);
    const last = paths.length - 1;
    const next =
      e.key === "Home" ? 0 : e.key === "End" ? last : e.key === "ArrowRight" || e.key === "ArrowDown" ? (idx === last ? 0 : idx + 1) : idx === 0 ? last : idx - 1;
    select(paths[next].id);
    optionRefs.current[next]?.focus();
  };

  return (
    <section id="construir" aria-labelledby="construir-title" className="relative py-24 md:py-32 lg:py-40">
      <div className="container-forge">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <Reveal>
              <SectionLabel index="02">Ponto de partida</SectionLabel>
            </Reveal>
            <RevealWords
              id="construir-title"
              lines={["O que você quer", "construir?"]}
              accent={["construir"]}
              className="font-display mt-6 text-display-lg text-ink-50"
            />
          </div>
          <Reveal className="lg:col-span-4 lg:col-start-9" delay={150}>
            <p className="max-w-md text-base leading-relaxed text-pretty text-ink-300 md:text-lg">
              Escolha um tipo de projeto. A FORGE monta o caminho — quais etapas, em que ordem, com quais módulos e
              ferramentas.
            </p>
          </Reveal>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:mt-16 lg:grid-cols-12 lg:gap-8">
          {/* opções */}
          <Reveal className="lg:col-span-5" delay={100}>
            <div
              role="radiogroup"
              aria-label="Tipo de projeto"
              onKeyDown={onKeyDown}
              className="no-scrollbar -mx-(--gutter) flex snap-x snap-mandatory scroll-px-(--gutter) gap-2 overflow-x-auto px-(--gutter) pb-1 lg:mx-0 lg:grid lg:grid-cols-2 lg:gap-px lg:overflow-visible lg:border lg:border-ink-700 lg:bg-ink-700 lg:px-0 lg:pb-0"
            >
              {paths.map((p, i) => {
                const active = p.id === selected;
                return (
                  <button
                    key={p.id}
                    ref={(el) => {
                      optionRefs.current[i] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    tabIndex={active ? 0 : -1}
                    onClick={() => select(p.id)}
                    className={cn(
                      "group relative flex shrink-0 snap-start items-center gap-3 border px-4 py-3 text-left transition-colors duration-300",
                      "lg:h-36 lg:flex-col lg:items-stretch lg:justify-between lg:border-0 lg:p-5",
                      active
                        ? "border-ink-500 bg-ink-850 lg:bg-ink-900"
                        : "border-ink-700 bg-ink-950 hover:bg-ink-900/70 lg:bg-void",
                    )}
                  >
                    <Corners size={5} active={active} className="hidden lg:block" />
                    {active && <span aria-hidden="true" className="absolute inset-x-0 top-0 hidden h-px bg-signal lg:block" />}
                    <span className="flex items-center justify-between lg:w-full">
                      <MatrixGlyph glyph={p.glyph} cell={4} gap={2} active={active} hover className="lg:order-2" />
                      <span className={cn("hidden font-mono text-[0.625rem] lg:order-1 lg:block", active ? "text-signal" : "text-ink-500")}>
                        {pad(i + 1)}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "font-display text-[1.05rem] leading-none whitespace-nowrap transition-colors lg:text-[1.65rem]",
                        active ? "text-ink-50" : "text-ink-300 group-hover:text-ink-100",
                      )}
                    >
                      {p.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </Reveal>

          {/* compositor do caminho */}
          <Reveal className="lg:col-span-7" delay={200}>
            <div className="relative border border-ink-700 bg-ink-950" aria-live="polite">
              <Corners size={6} />
              <div className="flex items-center justify-between gap-4 border-b border-ink-700 px-4 py-3 md:px-6">
                <p className="min-w-0 truncate font-mono text-[0.75rem] text-ink-300">
                  <span className="text-ink-500">caminho://</span>
                  {path.slug}
                  <span className="animate-blink text-signal">▌</span>
                </p>
                <p className="label-sys flex shrink-0 items-center gap-2 text-[0.625rem]">
                  <span className={cn("block size-1.5", compiling ? "animate-pulse bg-warn" : "bg-signal")} aria-hidden="true" />
                  <span className={compiling ? "text-warn" : "text-ink-300"}>{compiling ? "compilando" : "caminho pronto"}</span>
                </p>
              </div>

              {/* barra de compilação */}
              <div className="h-px bg-ink-800" aria-hidden="true">
                <div
                  key={`bar-${run}`}
                  className="h-px origin-left bg-signal"
                  style={{ animation: run ? `bar-fill ${COMPILE_MS}ms steps(16, end) forwards` : undefined }}
                />
              </div>

              <div className="px-4 pt-6 pb-2 md:px-6 md:pt-8">
                <p key={`h-${run}`} className="step-in max-w-xl text-lg leading-snug text-ink-100 md:text-xl" style={{ "--delay": "0.1s" } as CSSProperties}>
                  {path.headline}
                </p>
              </div>

              <ol className="relative px-4 pt-4 pb-6 md:px-6">
                <span aria-hidden="true" className="absolute top-6 bottom-10 left-[1.4rem] w-px bg-ink-700 md:left-[1.9rem]" />
                {path.steps.map((s, i) => (
                  <li
                    key={`${run}-${s.index}`}
                    className="step-in relative grid grid-cols-[1.25rem_1fr] gap-x-4 py-3 md:grid-cols-[1.25rem_3.25rem_1fr_auto] md:items-baseline md:gap-x-5"
                    style={{ "--delay": `${(run ? COMPILE_MS / 1000 : 0) + i * 0.09}s` } as CSSProperties}
                  >
                    <span aria-hidden="true" className="relative z-10 mt-1.5 flex size-[0.6rem] items-center justify-center self-start bg-ink-950 md:mt-1">
                      <i
                        className={cn("block size-[0.45rem]", i === 0 ? "bg-signal shadow-[0_0_8px_rgb(45_255_133/0.8)]" : "bg-ink-500")}
                      />
                    </span>
                    <span className="hidden font-mono text-[0.6875rem] text-ink-500 md:block">{pad(s.index)}</span>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="text-[0.9375rem] font-medium text-ink-50 md:text-base">{s.title}</span>
                        <Tag tone={i === 0 ? "signal" : "neutral"} className="md:hidden">
                          {s.module.name}
                        </Tag>
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-ink-400">{s.detail}</p>
                    </div>
                    <span className="hidden md:block">
                      <Tag tone={i === 0 ? "signal" : "neutral"}>{s.module.name}</Tag>
                    </span>
                  </li>
                ))}
              </ol>

              <div className="grid grid-cols-1 gap-6 border-t border-ink-700 px-4 py-5 md:grid-cols-[1fr_auto] md:items-end md:px-6">
                <div>
                  <p className="label-sys mb-3 text-[0.625rem] text-ink-500">Stack sugerida</p>
                  <ul className="flex flex-wrap gap-1.5">
                    {path.stack.map((t) => (
                      <li key={t}>
                        <Tag tone="outline">{t}</Tag>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex items-end justify-between gap-8 md:justify-end">
                  <div>
                    <p className="label-sys mb-3 text-[0.625rem] text-ink-500">Complexidade</p>
                    <MatrixMeter total={5} value={path.complexity} label={`Complexidade ${path.complexity} de 5`} />
                  </div>
                  <div className="flex flex-col items-end gap-2.5">
                    <Link
                      href={path.id === "other" ? getArea("biblioteca").href : `${getArea("biblioteca").href}?objetivo=${path.id}`}
                      className="group label-sys flex items-center gap-2 text-[0.625rem] text-ink-200 transition-colors hover:text-signal"
                    >
                      Guias para este caminho
                      <PixelArrow className="size-2.5 transition-transform group-hover:translate-x-1" />
                    </Link>
                    <Link
                      href={getArea("stack-builder").href}
                      className="group label-sys flex items-center gap-2 text-[0.625rem] text-ink-200 transition-colors hover:text-signal"
                    >
                      Abrir no Stack Builder
                      <PixelArrow className="size-2.5 transition-transform group-hover:translate-x-1" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
