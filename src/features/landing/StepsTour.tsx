"use client";

import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/hooks/useMediaQuery";
import { cn } from "@/lib/utils/cn";

export interface TourStep {
  id: string;
  n: string;
  tag: string;
  title: string;
  text: string;
  /** onde fica na plataforma (aparece na barra da janela) */
  where: string;
  node: ReactNode;
}

/**
 * Como funciona em passos: a lista à esquerda (no celular, em cima) e a tela do passo num palco grande.
 * As 4 telas vêm prontas do servidor e ficam empilhadas; trocar de passo só cruza a opacidade.
 * Sozinho, avança a cada ~7 s enquanto a seção está na tela; para com o mouse ou o foco em cima,
 * de vez quando a pessoa escolhe um passo, e não anda com movimento reduzido.
 */
export function StepsTour({ steps }: { steps: TourStep[] }) {
  const [active, setActive] = useState(0);
  const [chosen, setChosen] = useState(false);
  const [hold, setHold] = useState(false);
  const [seen, setSeen] = useState(false);
  const reduced = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const auto = !chosen && !reduced;
  const running = auto && seen && !hold;
  const current = steps[active];

  const pick = (i: number, focus = false) => {
    setChosen(true);
    setActive(i);
    if (focus) tabs.current[i]?.focus();
  };
  const onKey = (e: KeyboardEvent) => {
    const last = steps.length - 1;
    const to: Record<string, number> = {
      ArrowDown: active === last ? 0 : active + 1,
      ArrowRight: active === last ? 0 : active + 1,
      ArrowUp: active === 0 ? last : active - 1,
      ArrowLeft: active === 0 ? last : active - 1,
      Home: 0,
      End: last,
    };
    if (!(e.key in to)) return;
    e.preventDefault();
    pick(to[e.key], true);
  };

  return (
    <div
      ref={root}
      className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-center lg:gap-10"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHold(true)}
      onPointerLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHold(false)}
    >
      <div className="grid min-w-0 gap-5">
        <div role="tablist" aria-label="Os 4 passos" aria-orientation="vertical" onKeyDown={onKey} className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-1 lg:gap-2.5">
          {steps.map((s, i) => {
            const on = i === active;
            return (
              <button
                key={s.id}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`passo-${s.id}`}
                aria-selected={on}
                aria-controls={`tela-passo-${s.id}`}
                aria-label={`${s.n}. ${s.tag}: ${s.title}`}
                tabIndex={on ? 0 : -1}
                data-on={on || undefined}
                onClick={() => pick(i)}
                className="tour-tab group relative grid min-w-0 gap-3 overflow-hidden rounded-2xl p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-signal/70 lg:p-5"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span aria-hidden="true" className={cn("grid size-9 shrink-0 place-items-center text-[0.8125rem] font-semibold [--cut:6px] lg:size-10", on ? "btn-forge" : "btn-line text-ink-300")}>
                    {s.n}
                  </span>
                  <span className="min-w-0">
                    <span className={cn("block truncate text-[0.875rem] font-semibold transition-colors lg:eyebrow", on ? "text-signal" : "text-ink-300 group-hover:text-ink-100 lg:text-ink-400")}>{s.tag}</span>
                    <span className={cn("mt-0.5 hidden truncate text-[1.0625rem] font-semibold tracking-tight transition-colors lg:block", on ? "text-ink-50" : "text-ink-300 group-hover:text-ink-100")}>{s.title}</span>
                  </span>
                </span>
                <span aria-hidden="true" className="tour-more hidden lg:grid">
                  <span className="min-h-0 overflow-hidden">
                    <span className="block pl-[3.25rem] text-[0.9375rem] leading-relaxed text-ink-300">{s.text}</span>
                  </span>
                </span>
                <span aria-hidden="true" className="bar-3d block h-[3px] overflow-hidden rounded-full">
                  <span
                    key={on ? `on-${active}` : "off"}
                    className="tour-fill block h-full rounded-full"
                    data-run={(on && auto) || undefined}
                    style={{ animationPlayState: running ? "running" : "paused" }}
                    onAnimationEnd={(e) => e.animationName === "tour-fill" && setActive((a) => (a + 1) % steps.length)}
                  />
                </span>
              </button>
            );
          })}
        </div>
        {/* no celular e no tablet o texto do passo fica aqui (no computador, dentro do passo) */}
        <div aria-hidden="true" className="min-h-[7.5rem] lg:hidden">
          <p key={current.id} className="name-in">
            <span className="font-headline block text-[1.625rem] leading-tight text-ink-50">{current.title}</span>
            <span className="mt-2 block text-[0.9375rem] leading-relaxed text-ink-300">{current.text}</span>
          </p>
        </div>
      </div>

      <div className="relative min-w-0">
        <div aria-hidden="true" className="glow absolute inset-x-[10%] -top-8 -z-10 h-3/4 [--glow:rgb(45_255_133/0.16)]" />
        <div className="card-glass overflow-hidden rounded-[24px] lg:rounded-[28px]">
          <div aria-hidden="true" className="flex min-w-0 items-center gap-3 border-b border-white/[0.06] px-4 py-2.5">
            <span className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <span key={i} className="size-2 rounded-full bg-white/12" />
              ))}
            </span>
            <span key={current.id} className="name-in min-w-0 truncate font-mono text-[0.6875rem] text-ink-300">
              forge <span className="text-ink-500">/</span> <span className="text-ink-50">{current.where}</span>
            </span>
            <span className="ml-auto shrink-0 font-mono text-[0.625rem] text-ink-300">
              {current.n} <span className="text-ink-500">/ 0{steps.length}</span>
            </span>
          </div>
          <div className="grid h-[23rem] sm:h-[25rem] lg:h-[31rem]">
            {steps.map((s, i) => (
              <div
                key={s.id}
                role="tabpanel"
                id={`tela-passo-${s.id}`}
                aria-labelledby={`passo-${s.id}`}
                inert={i !== active}
                data-on={i === active || undefined}
                className="tour-panel min-h-0 min-w-0 [grid-area:1/1]"
              >
                <p className="sr-only">{s.text}</p>
                {s.node}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
