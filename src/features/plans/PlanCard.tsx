import { Corners } from "@/components/matrix/Corners";
import { Button } from "@/components/ui/Button";
import { routes } from "@/config/site";
import { scarcity } from "@/data/plans";
import { formatPlanFirst, formatPlanPrice, formatPlanWas } from "@/domain/plans";
import { cn } from "@/lib/utils/cn";
import { ForgePlanField } from "./ForgePlanField";
import type { PlanDefinition } from "@/types/forge";

/**
 * Cartão de plano. O plano em destaque ganha uma faixa de blocos sempre
 * animada, borda e brilho de sinal, selo cheio e o botão principal.
 */
export function PlanCard({ plan }: { plan: PlanDefinition }) {
  const top = !!plan.highlight;
  const was = formatPlanWas(plan);
  const first = formatPlanFirst(plan);

  return (
    <article
      aria-labelledby={`plan-${plan.id}`}
      className={cn(
        "relative flex h-full flex-col overflow-hidden border bg-ink-950",
        top
          ? "border-signal/70 shadow-[0_0_0_1px_rgb(45_255_133/0.25),0_40px_140px_-40px_rgb(45_255_133/0.55)]"
          : "border-ink-700",
      )}
    >
      <Corners size={top ? 8 : 6} active={top} />

      <div className={cn("relative flex items-center justify-between border-b px-5 py-3", top ? "border-signal/30" : "border-ink-700")}>
        <span className="label-sys flex items-center gap-3 text-[0.625rem] text-ink-400">
          {top ? "Plano completo" : "Plano essencial"}
          {top && scarcity.enabled && (
            <span className="flex items-center gap-1.5 text-warn">
              <i aria-hidden="true" className="block size-1.5 animate-pulse bg-warn" />
              {scarcity.badge}
            </span>
          )}
        </span>
        {top && <span className="label-sys bg-signal px-2.5 py-1 text-[0.625rem] font-semibold text-void">O mais completo</span>}
      </div>

      {top && (
        <div aria-hidden="true" className="relative h-48 border-b border-signal/30 bg-void md:h-56">
          <ForgePlanField />
        </div>
      )}

      <div className={cn("relative flex flex-1 flex-col p-5", top ? "md:p-9" : "md:p-7")}>
        <h2 id={`plan-${plan.id}`} className={cn("font-display-wide leading-none", top ? "text-[3.25rem] text-signal md:text-[4rem]" : "text-[2.5rem] text-ink-50")}>
          {plan.name}
        </h2>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-300 md:text-[0.9375rem]">{plan.tagline}</p>

        <div className={cn("mt-7 border p-4", top ? "border-signal/40 bg-signal-ghost/60" : "border-ink-700 bg-ink-900")}>
          <p className="label-sys text-[0.5625rem] text-ink-400">IA da FORGE</p>
          <p className={cn("font-display mt-2 text-2xl", top ? "text-signal" : "text-ink-50")}>{plan.ai}</p>
        </div>

        <p className="label-sys mt-8 mb-3 text-[0.5625rem] text-ink-500">Ferramentas incluídas</p>
        <ul className="border-t border-ink-700">
          {plan.tools.map((t) => (
            <li key={t.name} className="flex items-baseline justify-between gap-4 border-b border-ink-700 py-3">
              <span className="text-[0.9375rem] text-ink-100">{t.name}</span>
              <span className={cn("text-right font-mono text-[0.75rem]", top ? "text-signal" : "text-ink-300")}>{t.detail}</span>
            </li>
          ))}
        </ul>

        <ul className="mt-6 flex-1 space-y-3">
          {plan.features.map((f) => (
            <li key={f} className="flex items-start gap-3 text-sm text-ink-200">
              <i aria-hidden="true" className={cn("mt-[0.45rem] block size-1.5 shrink-0", top ? "bg-signal" : "bg-ink-400")} />
              {f}
            </li>
          ))}
        </ul>

        <div className="mt-10 grid gap-4">
          <div>
            <p className="label-sys text-[0.5625rem] text-ink-500">Investimento</p>
            {first ? (
              <>
                <p className={cn("font-display mt-1 text-ink-50", top ? "text-4xl" : "text-3xl")}>{first}</p>
                <p className="mt-1 text-[0.875rem] text-ink-400">no 1º pagamento</p>
                <p className="mt-2 text-[0.9375rem] text-ink-100">
                  A partir do 2º mês: <strong className="font-semibold">{formatPlanPrice(plan)}/mês</strong>
                </p>
              </>
            ) : (
              <>
                {was && (
                  <p className="mt-2 text-[0.875rem] text-ink-500">
                    de <s>{was}</s> por
                  </p>
                )}
                <p className={cn("font-display mt-1 text-ink-50", top ? "text-4xl" : "text-3xl")}>
                  {formatPlanPrice(plan)}
                  {plan.price && <span className="text-base text-ink-400">/mês</span>}
                </p>
              </>
            )}
            {plan.price?.note && <p className="mt-2 text-[0.8125rem] leading-relaxed text-warn">{plan.price.note}</p>}
          </div>
          <Button href={routes.getStarted} variant={top ? "primary" : "secondary"} size={top ? "lg" : "md"} arrow className="w-full">
            {top ? `Quero o ${plan.name}` : `Começar com o ${plan.name}`}
          </Button>
        </div>
      </div>
    </article>
  );
}
