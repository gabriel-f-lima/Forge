"use client";

import { useState } from "react";
import { RichText } from "@/components/content/RichText";
import { cn } from "@/lib/utils/cn";
import { pad } from "@/lib/utils/format";
import type { Rich } from "@/types/library";

interface FlowDiagramProps {
  nodes: { id: string; label: string; sublabel?: string; detail: Rich; why?: Rich }[];
  caption?: Rich;
}

function Detail({ n }: { n: { detail: Rich; why?: Rich } }) {
  return (
    <div className="grid gap-4 text-sm leading-relaxed sm:grid-cols-2 sm:gap-6">
      <div>
        <p className="mb-1.5 text-[0.75rem] text-ink-400 font-medium">O que acontece</p>
        <p className="text-ink-200">
          <RichText text={n.detail} />
        </p>
      </div>
      {n.why && (
        <div>
          <p className="mb-1.5 text-[0.75rem] text-signal font-medium">Por quê</p>
          <p className="text-ink-200">
            <RichText text={n.why} />
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * Diagrama de fluxo interativo: etapas ligadas por barramentos de quadrados.
 * Cada etapa explica o que acontece e por que existe.
 * Desktop: linha horizontal + painel abaixo. Mobile: lista vertical com detalhe embutido.
 */
export function FlowDiagram({ nodes, caption }: FlowDiagramProps) {
  const [active, setActive] = useState(0);
  const node = nodes[active];

  return (
    <figure className="my-8">
      <div className="doc-box p-3 md:p-4">
        <ol className="flex flex-col md:flex-row md:items-stretch" aria-label="Etapas do fluxo">
          {nodes.map((n, i) => {
            const on = i === active;
            const passed = i < active;
            return (
              <li key={n.id} className="flex flex-col md:min-w-0 md:flex-1 md:flex-row md:items-stretch">
                <div className="flex flex-col md:min-w-0 md:flex-1">
                  <button
                    type="button"
                    onClick={() => setActive(i)}
                    aria-expanded={on}
                    className={cn(
                      "group relative flex w-full items-center gap-3 border px-3 py-3 text-left transition-colors duration-300 md:h-full md:flex-col md:items-start md:gap-2",
                      on ? "border-signal/70 bg-signal/[0.08] shadow-[0_0_18px_-6px_rgb(45_255_133/0.6)]" : "border-white/10 hover:border-white/25",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-5 shrink-0 items-center justify-center font-mono text-[0.625rem] transition-colors",
                        on ? "bg-signal text-void" : passed ? "bg-signal-deep text-signal" : "bg-ink-800 text-ink-400",
                      )}
                    >
                      {pad(i + 1)}
                    </span>
                    <span className="min-w-0">
                      <span className={cn("block font-headline text-[0.95rem] leading-tight", on ? "text-ink-50" : "text-ink-200")}>{n.label}</span>
                      {n.sublabel && <span className="mt-0.5 block font-mono text-[0.625rem] text-ink-400">{n.sublabel}</span>}
                    </span>
                  </button>
                  {/* detalhe embutido no mobile */}
                  {on && (
                    <div className="rounded-b-2xl border border-t-0 border-signal/40 bg-ink-900/60 p-4 md:hidden">
                      <Detail n={n} />
                    </div>
                  )}
                </div>
                {i < nodes.length - 1 && (
                  <span aria-hidden="true" className="relative mx-auto block h-5 w-px overflow-hidden bg-ink-600 md:mx-0 md:h-px md:w-5 md:shrink-0 md:self-center">
                    <i
                      className={cn(
                        "absolute top-0 left-0 block size-[3px] bg-signal",
                        "animate-[flow-y_1.6s_linear_infinite] md:animate-[flow-x_1.6s_linear_infinite]",
                      )}
                      style={{ animationDelay: `${i * 0.22}s` }}
                    />
                  </span>
                )}
              </li>
            );
          })}
        </ol>

        <div className="mt-3 hidden doc-box p-5 md:block" aria-live="polite">
          <p className="mb-4 flex items-baseline gap-3">
            <span className="font-mono text-[0.6875rem] text-signal">{pad(active + 1)}</span>
            <span className="font-headline text-[1.25rem] text-ink-50">{node.label}</span>
          </p>
          <Detail n={node} />
        </div>
      </div>
      {caption && (
        <figcaption className="mt-3 text-[0.8125rem] text-ink-400">
          <RichText text={caption} />
        </figcaption>
      )}
    </figure>
  );
}
