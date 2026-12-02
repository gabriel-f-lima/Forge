import { cn } from "@/lib/utils/cn";

/** "2026-11-28" → "28/11" sem passar por fuso horário. */
const shortDay = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;

/**
 * Cadastros por dia (30 dias). Uma série: sem legenda, o título a nomeia.
 * Dica no hover/foco só com CSS; a tabela abaixo é a versão acessível.
 */
export function SignupsChart({ data }: { data: { day: string; count: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  const total = data.reduce((sum, d) => sum + d.count, 0);
  // na tabela, só os dias com cadastro (os zeros já aparecem no gráfico)
  const withSignups = data.filter((d) => d.count > 0);

  return (
    <figure className="border border-ink-700 bg-ink-950 p-5 md:p-6">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="label-sys text-ink-400">Cadastros por dia · 30 dias</span>
        <span className="font-mono text-sm text-ink-100">{total} no período</span>
      </figcaption>

      <div className="mt-10 flex items-start gap-3">
        <span className="font-mono text-[0.625rem] text-ink-400">{max}</span>
        <div className="flex h-40 flex-1 items-end gap-[2px] border-b border-ink-600">
          {data.map((d, i) => (
            <div
              key={d.day}
              tabIndex={0}
              aria-label={`${shortDay(d.day)}: ${d.count} cadastros`}
              className="group relative flex h-full flex-1 items-end outline-none"
            >
              <div
                className={cn(
                  "w-full transition-colors",
                  d.count ? "bg-signal-dim group-hover:bg-signal group-focus-visible:bg-signal" : "h-[2px] bg-ink-700",
                )}
                style={d.count ? { height: `${Math.max(2, (d.count / max) * 100)}%` } : undefined}
              />
              <span
                className={cn(
                  "pointer-events-none absolute bottom-full z-10 mb-2 whitespace-nowrap border border-ink-600 bg-ink-900 px-2 py-1 font-mono text-[0.6875rem] text-ink-100 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100",
                  i < 4 ? "left-0" : i > data.length - 5 ? "right-0" : "left-1/2 -translate-x-1/2",
                )}
              >
                {shortDay(d.day)} · {d.count}
              </span>
            </div>
          ))}
        </div>
      </div>
      {data.length > 0 && (
        <div className="mt-2 flex justify-between pl-6 font-mono text-[0.625rem] text-ink-400">
          <span>{shortDay(data[0].day)}</span>
          <span>{shortDay(data[data.length - 1].day)}</span>
        </div>
      )}

      <details className="mt-5 text-[0.8125rem] text-ink-300">
        <summary className="cursor-pointer text-ink-400 hover:text-ink-100">Ver dias com cadastro</summary>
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
                  <tr key={d.day} className="border-t border-ink-800">
                    <td className="py-1 font-mono">{shortDay(d.day)}</td>
                    <td className="py-1 text-right font-mono">{d.count}</td>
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
