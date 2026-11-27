import type { CSSProperties } from "react";
import { Corners } from "@/components/matrix/Corners";
import { Button } from "@/components/ui/Button";
import { Tag } from "@/components/ui/Tag";
import { routes } from "@/config/site";
import { formatPlanPrice, type PlanModuleCell } from "@/domain/plans";
import { cn } from "@/lib/utils/cn";
import { pad } from "@/lib/utils/format";
import type { PlanDefinition } from "@/types/forge";

interface PlanCardProps {
  plan: PlanDefinition;
  matrix: PlanModuleCell[];
  index: number;
}

/** Plano como capacidade do sistema: a matriz mostra quais módulos ficam acesos. */
export function PlanCard({ plan, matrix, index }: PlanCardProps) {
  const lit = matrix.filter((m) => m.included).length;

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col border bg-ink-950 transition-colors duration-500",
        plan.highlight ? "border-ink-500" : "border-ink-700 hover:border-ink-600",
      )}
      aria-labelledby={`plan-${plan.id}`}
    >
      <Corners size={6} active={plan.highlight} hover="expand" />
      {plan.highlight && <span aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-signal" />}

      <div className="flex items-center justify-between border-b border-ink-700 px-5 py-3">
        <span className="font-mono text-[0.6875rem] text-ink-500">P.{pad(index)}</span>
        {plan.highlight ? <Tag tone="signal">Recomendado</Tag> : <span className="label-sys text-[0.625rem] text-ink-500">{lit}/7 módulos</span>}
      </div>

      <div className="flex flex-1 flex-col p-5 md:p-7">
        <h2 id={`plan-${plan.id}`} className="font-display-wide text-[2.5rem] leading-none text-ink-50">
          {plan.name}
        </h2>
        <p className="mt-3 min-h-[2.75rem] text-sm leading-relaxed text-ink-400">{plan.tagline}</p>

        {/* matriz de módulos */}
        <div className="mt-8">
          <p className="label-sys mb-3 text-[0.5625rem] text-ink-500">Matriz de acesso</p>
          <ul className="grid grid-cols-7 gap-1.5">
            {matrix.map((m, i) => (
              <li key={m.id} className="flex flex-col items-center gap-2">
                <span
                  aria-hidden="true"
                  className={cn(
                    "block aspect-square w-full transition-[background-color,box-shadow] duration-500",
                    m.included ? "bg-signal shadow-[0_0_10px_rgb(45_255_133/0.35)]" : "border border-dashed border-ink-600",
                  )}
                  style={{ transitionDelay: `${i * 60}ms` } as CSSProperties}
                />
                <span className={cn("font-mono text-[0.5rem] tracking-wider", m.included ? "text-ink-200" : "text-ink-600")}>
                  {m.name.slice(0, 4)}
                </span>
                <span className="sr-only">
                  {m.name}: {m.included ? "incluído" : "não incluído"}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <ul className="mt-8 flex-1 space-y-3 border-t border-ink-700 pt-6">
          {plan.features.map((f) => (
            <li key={f} className="flex items-start gap-3 text-sm text-ink-200">
              <i aria-hidden="true" className="mt-[0.45rem] block size-1.5 shrink-0 bg-signal" />
              {f}
            </li>
          ))}
        </ul>

        <div className="mt-10 flex items-end justify-between gap-4">
          <div>
            <p className="label-sys text-[0.5625rem] text-ink-500">Investimento</p>
            <p className="font-display mt-1 text-2xl text-ink-50">{formatPlanPrice(plan)}</p>
          </div>
          <Button href={routes.start} variant={plan.highlight ? "primary" : "secondary"} size="sm" arrow>
            Acesso antecipado
          </Button>
        </div>
      </div>
    </article>
  );
}
