import { cn } from "@/lib/utils/cn";

/** "2026-11-28" → "28/11" sem passar por fuso horário. */
const shortDay = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;

/**
 * Cadastros por dia (30 dias). Uma série: sem legenda, o título a nomeia.
 * Colunas com o topo arredondado; dica no hover/foco só com CSS; a tabela é a versão acessível.
 */
export function SignupsChart({ data, className }: { data: { day: string; count: number }[]; className?: string }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  const total = data.reduce((sum, d) => sum + d.count, 0);
  const best = data.reduce<{ day: string; count: number } | null>((b, d) => (d.count > (b?.count ?? 0) ? d : b), null);
  // na tabela, só os dias com cadastro (os zeros já aparecem no gráfico)
  const withSignups = data.filter((d) => d.count > 0);

  return (
    <figure className={cn("card-3d flex min-w-0 flex-col rounded-[24px] p-5 md:p-6", className)}>
      <figcaption className="flex flex-wrap items-start justify-between gap-3">
        <span>
          <span className="block text-[1.125rem] font-semibold tracking-tight text-ink-50">Cadastros por dia</span>
          <span className="mt-0.5 block text-[0.8125rem] text-ink-400">Últimos 30 dias</span>
        </span>
        <span className="text-right">
          <span className="font-headline block text-[2rem] leading-none text-ink-50">{total}</span>
          <span className="mt-1 block text-[0.75rem] text-ink-400">
            no período{best ? ` · melhor dia ${shortDay(best.day)} (${best.count})` : ""}
          </span>
        </span>
      </figcaption>

      <div className="mt-8 flex flex-1 items-stretch gap-3">
        <div className="flex flex-col justify-between pb-px text-right text-[0.6875rem] text-ink-500 tabular-nums">
          <span>{max}</span>
          <span>{Math.round(max / 2)}</span>
          <span>0</span>
        </div>
        <div className="relative flex min-h-44 flex-1 items-end gap-[3px] border-b border-white/10">
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-white/[0.06]" />
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-white/[0.06]" />
          {data.map((d, i) => (
            <div
              key={d.day}
              tabIndex={0}
              aria-label={`${shortDay(d.day)}: ${d.count} cadastros`}
              className="group relative flex h-full flex-1 items-end rounded-t-[4px] outline-none focus-visible:bg-white/[0.04]"
            >
              <div
                className={cn(
                  "w-full transition-colors",
                  d.count ? "rounded-t-[4px] bg-[#1bb862] group-hover:bg-signal group-focus-visible:bg-signal" : "h-[2px] rounded-full bg-white/[0.08]",
                )}
                style={d.count ? { height: `${Math.max(3, (d.count / max) * 100)}%` } : undefined}
              />
              <span
                className={cn(
                  "pointer-events-none absolute bottom-full z-10 mb-2 rounded-lg border border-white/10 bg-[#0d1210] px-2.5 py-1.5 text-[0.75rem] whitespace-nowrap text-ink-100 opacity-0 shadow-[0_12px_28px_-12px_rgb(0_0_0/0.9)] transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100",
                  i < 4 ? "left-0" : i > data.length - 5 ? "right-0" : "left-1/2 -translate-x-1/2",
                )}
              >
                <span className="text-ink-400">{shortDay(d.day)}</span> · <span className="font-medium text-ink-50">{d.count}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
      {data.length > 0 && (
        <div className="mt-2 flex justify-between pl-7 text-[0.6875rem] text-ink-500 tabular-nums">
          <span>{shortDay(data[0].day)}</span>
          <span>{shortDay(data[data.length - 1].day)}</span>
        </div>
      )}

      <details className="group mt-5 text-[0.8125rem] text-ink-300">
        <summary className="inline-flex cursor-pointer list-none items-center gap-2 text-ink-400 hover:text-ink-100">
          <span aria-hidden="true" className="transition-transform group-open:rotate-90">
            ›
          </span>
          Ver dias com cadastro
        </summary>
        {withSignups.length === 0 ? (
          <p className="mt-3 text-ink-400">Nenhum cadastro nos últimos 30 dias.</p>
        ) : (
          <>
            <table className="mt-3 w-full max-w-xs">
              <thead>
                <tr className="text-left text-ink-400">
                  <th className="py-1 font-normal">Dia</th>
                  <th className="py-1 text-right font-normal">Cadastros</th>
                </tr>
              </thead>
              <tbody>
                {withSignups.map((d) => (
                  <tr key={d.day} className="border-t border-white/[0.06]">
                    <td className="py-1.5 tabular-nums">{shortDay(d.day)}</td>
                    <td className="py-1.5 text-right tabular-nums">{d.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {withSignups.length < data.length && <p className="mt-2 text-ink-400">Nos outros {data.length - withSignups.length} dias do período, nenhum cadastro.</p>}
          </>
        )}
      </details>
    </figure>
  );
}
