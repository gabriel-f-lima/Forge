import { cn } from "@/lib/utils/cn";
import { brl, brlShort, monthLabel } from "./format";
import type { PayMonth } from "./types";

/**
 * Vendas dos últimos 6 meses: barras empilhadas por mês (recebido embaixo, a receber, vencido em
 * cima). Cores validadas no fundo escuro (pares vizinhos separáveis com daltonismo); o vencido
 * ainda leva textura listrada. Legenda sempre visível, dica no hover/foco e tabela acessível.
 */
const SERIES = [
  { key: "received", label: "Recebido", swatch: "bg-[#1bb862]", fill: "bg-[#1bb862]" },
  { key: "pending", label: "A receber", swatch: "bg-[#5b8def]", fill: "bg-[#5b8def]" },
  {
    key: "overdue",
    label: "Vencido",
    swatch: "bg-[repeating-linear-gradient(135deg,#ff5c5c_0_2px,#b84040_2px_4px)]",
    fill: "bg-[repeating-linear-gradient(135deg,#ff5c5c_0_3px,#c84a4a_3px_6px)]",
  },
] as const;

export function SalesChart({ months }: { months: PayMonth[] }) {
  const totals = months.map((m) => m.received + m.pending + m.overdue);
  const max = Math.max(1, ...totals);
  const empty = totals.every((t) => t === 0);
  const received = months.reduce((s, m) => s + m.received, 0);

  return (
    <figure className="card-glass grid min-w-0 gap-5 rounded-[24px] p-5 md:p-6">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span className="text-[1rem] font-semibold text-ink-50">Vendas por mês</span>
        <span className="text-[0.8125rem] text-ink-400">
          {brl(received)} recebidos em 6 meses
        </span>
      </figcaption>

      <ul aria-label="Legenda" className="flex flex-wrap gap-x-5 gap-y-2 text-[0.8125rem] text-ink-200">
        {SERIES.map((s) => (
          <li key={s.key} className="flex items-center gap-2">
            <span aria-hidden="true" className={cn("size-2.5 rounded-[3px]", s.swatch)} />
            {s.label}
          </li>
        ))}
      </ul>

      <div className="relative">
        <div className="flex items-stretch gap-3">
          <div aria-hidden="true" className="flex h-44 w-[3.75rem] shrink-0 flex-col justify-between text-right text-[0.6875rem] whitespace-nowrap text-ink-500 md:h-52">
            <span>{empty ? "" : brlShort(max)}</span>
            <span>{empty ? "" : brlShort(Math.round(max / 2))}</span>
            <span>R$ 0</span>
          </div>
          <div className="relative min-w-0 flex-1">
            {/* grade discreta: meio e base */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-white/[0.06]" />
            <div className="flex h-44 items-end gap-2 border-b border-white/15 md:h-52 md:gap-4">
              {months.map((m, i) => {
                const total = totals[i];
                const parts = SERIES.map((s) => ({ ...s, value: m[s.key] })).filter((p) => p.value > 0);
                return (
                  <div
                    key={m.month}
                    tabIndex={0}
                    aria-label={`${monthLabel(m.month, true)}: recebido ${brl(m.received)}, a receber ${brl(m.pending)}, vencido ${brl(m.overdue)}`}
                    className="group relative flex h-full flex-1 justify-center outline-none"
                  >
                    {/* alvo maior que a barra: a coluna inteira responde ao hover */}
                    <span aria-hidden="true" className="absolute inset-0 rounded-lg transition-colors group-hover:bg-white/[0.03] group-focus-visible:bg-white/[0.05]" />
                    <div className="relative flex h-full w-full max-w-12 flex-col-reverse gap-[2px]">
                      {parts.map((p, j) => (
                        <div
                          key={p.key}
                          className={cn("w-full shrink-0", p.fill, j === parts.length - 1 && "rounded-t-[4px]")}
                          style={{ height: `calc(${Math.max(1.5, (p.value / max) * 100)}% - 2px)` }}
                        />
                      ))}
                    </div>
                    <div
                      role="presentation"
                      className={cn(
                        "pointer-events-none absolute bottom-[calc(100%+6px)] z-10 grid min-w-44 gap-1 rounded-xl border border-white/12 bg-ink-900/95 px-3 py-2.5 text-[0.75rem] text-ink-200 opacity-0 shadow-xl backdrop-blur transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100",
                        i < 2 ? "left-0" : i > months.length - 3 ? "right-0" : "left-1/2 -translate-x-1/2",
                      )}
                    >
                      <span className="font-semibold text-ink-50 capitalize">{monthLabel(m.month, true)}</span>
                      {SERIES.map((s) => (
                        <span key={s.key} className="flex items-center justify-between gap-4">
                          <span className="flex items-center gap-1.5">
                            <span aria-hidden="true" className={cn("size-2 rounded-[2px]", s.swatch)} />
                            {s.label}
                          </span>
                          <span className="tabular-nums text-ink-50">{brl(m[s.key])}</span>
                        </span>
                      ))}
                      <span className="mt-0.5 flex justify-between gap-4 border-t border-white/10 pt-1 text-ink-400">
                        Total <span className="tabular-nums">{brl(total)}</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div aria-hidden="true" className="mt-2 flex gap-2 text-center text-[0.75rem] text-ink-400 md:gap-4">
              {months.map((m) => (
                <span key={m.month} className="flex-1 capitalize">
                  {monthLabel(m.month)}
                </span>
              ))}
            </div>
          </div>
        </div>
        {empty && (
          <p className="pointer-events-none absolute inset-x-0 top-[38%] px-6 text-center text-[0.875rem] text-ink-400">
            As vendas aparecem aqui assim que você criar a primeira cobrança.
          </p>
        )}
      </div>

      <details className="text-[0.8125rem] text-ink-300">
        <summary className="cursor-pointer text-ink-400 hover:text-ink-100">Ver em tabela</summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[420px]">
            <thead>
              <tr className="text-left text-ink-500">
                <th className="py-1.5 font-normal">Mês</th>
                {SERIES.map((s) => (
                  <th key={s.key} className="py-1.5 text-right font-normal">
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {months.map((m) => (
                <tr key={m.month} className="border-t border-white/[0.06]">
                  <td className="py-1.5 capitalize">{monthLabel(m.month, true)}</td>
                  {SERIES.map((s) => (
                    <td key={s.key} className="py-1.5 text-right tabular-nums">
                      {brl(m[s.key])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
