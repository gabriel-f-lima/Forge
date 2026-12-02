"use client";

import { useState } from "react";
import { cn } from "@/lib/utils/cn";
import { brl, brlShort, delta, monthLabel, niceTop } from "./format";
import type { PayMonth } from "./types";
import { Delta } from "@/components/ui/Tone";

/**
 * Vendas por mês: barras empilhadas (recebido embaixo, a receber, vencido em cima), 6 ou 12 meses.
 * Cores validadas no fundo escuro (vizinhas separáveis com daltonismo) e o vencido ainda tem listras.
 * Legenda liga/desliga cada série; linha tracejada da média recebida; dica no hover e no foco do
 * teclado; tabela com os mesmos números.
 */
const SERIES = [
  { key: "received", label: "Recebido", swatch: "bg-[#1bb862]", fill: "bg-[linear-gradient(180deg,#2ad277,#17a457)]" },
  { key: "pending", label: "A receber", swatch: "bg-[#5b8def]", fill: "bg-[linear-gradient(180deg,#77a1f3,#4d7fe0)]" },
  {
    key: "overdue",
    label: "Vencido",
    swatch: "bg-[repeating-linear-gradient(135deg,#ff5c5c_0_2px,#b84040_2px_4px)]",
    fill: "bg-[repeating-linear-gradient(135deg,#ff5c5c_0_3px,#c84a4a_3px_6px)]",
  },
] as const;
type Key = (typeof SERIES)[number]["key"];

/** Só um mês com movimento: os números desse mês e quando o gráfico aparece. */
function FirstMonth({ month }: { month: PayMonth }) {
  const cells = [
    { label: "Recebido", value: month.received, tone: "text-signal" },
    { label: "A receber", value: month.pending, tone: "text-[#9db8f7]" },
    { label: "Vencido", value: month.overdue, tone: month.overdue > 0 ? "text-[#ff8f8f]" : "text-ink-200" },
  ];
  return (
    <div className="grid gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
      <p className="text-[0.9375rem] leading-relaxed text-ink-200">
        Primeiro mês com vendas: <strong className="font-semibold text-ink-50 capitalize">{monthLabel(month.month, true)}</strong>. O gráfico com a evolução aparece
        quando houver pelo menos dois meses com movimento.
      </p>
      <dl className="grid grid-cols-3 gap-3">
        {cells.map((c) => (
          <div key={c.label} className="min-w-0 rounded-xl bg-white/[0.03] px-3 py-2.5">
            <dt className="text-[0.75rem] text-ink-300">{c.label}</dt>
            <dd data-money className={cn("mt-1 truncate text-[1rem] font-semibold tabular-nums", c.tone)}>
              {brl(c.value)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function SalesChart({ months }: { months: PayMonth[] }) {
  const [range, setRange] = useState<6 | 12>(6);
  const [off, setOff] = useState<Key[]>([]);
  const data = months.slice(-range);
  const visible = SERIES.filter((s) => !off.includes(s.key));
  const totals = data.map((m) => visible.reduce((sum, s) => sum + m[s.key], 0));
  const empty = data.every((m) => m.received + m.pending + m.overdue === 0);
  const top = niceTop(Math.max(...totals, 0));
  const received = data.reduce((s, m) => s + m.received, 0);
  const net = data.reduce((s, m) => s + m.received_net, 0);
  const sales = data.reduce((s, m) => s + m.count, 0);
  const avg = Math.round(received / data.length);
  const best = data.reduce((b, m) => (m.received > b.received ? m : b), data[0]);
  const showAvg = !off.includes("received") && avg > 0;
  // um mês só com movimento: barra única e "linha que pula" não dizem nada; vira frase
  const active = months.filter((m) => m.received + m.pending + m.overdue > 0);
  const sparse = active.length === 1;
  const toggle = (k: Key) => setOff((o) => (o.includes(k) ? o.filter((x) => x !== k) : o.length < SERIES.length - 1 ? [...o, k] : o));

  return (
    <figure className="card-glass grid min-w-0 gap-5 overflow-x-clip rounded-[24px] p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <figcaption className="grid gap-1">
          <span className="text-[1rem] font-semibold text-ink-50">Vendas por mês</span>
          <span className="text-[0.8125rem] text-ink-400">
            {empty ? (
              "Nenhuma venda neste período ainda."
            ) : (
              <>
                <strong data-money className="font-semibold text-ink-100">{brl(received)}</strong> recebidos em {range} meses
                {sales > 0 && ` · ${sales} ${sales === 1 ? "venda" : "vendas"}`}
                {received > 0 && (
                  <>
                    {" · "}
                    <span data-money>{brl(net)}</span> líquido
                  </>
                )}
              </>
            )}
          </span>
        </figcaption>
        {!sparse && (
          <div role="group" aria-label="Período do gráfico" className="flex rounded-full border border-white/10 bg-white/[0.03] p-1">
            {([6, 12] as const).map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={range === r}
                onClick={() => setRange(r)}
                className={cn("rounded-full px-3 py-1 text-[0.75rem] transition-colors", range === r ? "bg-ink-50 font-semibold text-void" : "text-ink-300 hover:text-ink-50")}
              >
                {r} meses
              </button>
            ))}
          </div>
        )}
      </div>

      {sparse ? (
        <FirstMonth month={active[0]} />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <ul aria-label="Legenda (toque para mostrar ou esconder)" className="flex flex-wrap gap-2">
              {SERIES.map((s) => {
                const on = !off.includes(s.key);
                return (
                  <li key={s.key}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(s.key)}
                      className={cn(
                        "flex items-center gap-2 rounded-full border px-3 py-1 text-[0.8125rem] transition-colors",
                        on ? "border-white/12 text-ink-100" : "border-white/[0.06] text-ink-400 line-through decoration-ink-600",
                      )}
                    >
                      <span aria-hidden="true" className={cn("size-2.5 rounded-[3px] transition-opacity", s.swatch, !on && "opacity-30")} />
                      {s.label}
                    </button>
                  </li>
                );
              })}
            </ul>
            {!empty && best.received > 0 && (
              <p className="text-[0.75rem] text-ink-400">
                Média <span data-money>{brl(avg)}</span>/mês · melhor mês <span className="text-ink-300 capitalize">{monthLabel(best.month, true)}</span>
              </p>
            )}
          </div>

          <div className="relative">
            <div className="flex items-stretch gap-3">
              {/* eixo: 4 degraus redondos */}
              <div aria-hidden="true" className="relative h-52 w-[3.75rem] shrink-0 text-right text-[0.6875rem] whitespace-nowrap text-ink-400 md:h-60">
                {[1, 0.75, 0.5, 0.25, 0].map((f) => (
                  <span key={f} data-money={f === 0 ? undefined : ""} className="absolute right-0 -translate-y-1/2" style={{ top: `${(1 - f) * 100}%` }}>
                    {f === 0 ? "R$ 0" : empty ? "" : brlShort(top * f)}
                  </span>
                ))}
              </div>
              <div className="relative min-w-0 flex-1">
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-52 md:h-60">
                  {[0, 0.25, 0.5, 0.75].map((f) => (
                    <span key={f} className="absolute inset-x-0 border-t border-white/[0.05]" style={{ top: `${f * 100}%` }} />
                  ))}
                </div>
                {showAvg && (
                  <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-52 md:h-60">
                    <span className="absolute inset-x-0 border-t border-dashed border-[#9dffc6]/45" style={{ bottom: `${(avg / top) * 100}%` }}>
                      <span className="absolute -top-2.5 right-0 rounded-full bg-ink-900/90 px-2 py-0.5 text-[0.625rem] text-[#9dffc6] ring-1 ring-[#9dffc6]/25">média</span>
                    </span>
                  </div>
                )}
                <div key={`${range}-${off.join()}`} className={cn("flex h-52 items-end border-b border-white/15 md:h-60", range === 12 ? "gap-1.5 md:gap-2.5" : "gap-2.5 md:gap-5")}>
                  {data.map((m, i) => {
                    const total = totals[i];
                    const parts = visible.map((s) => ({ ...s, value: m[s.key] })).filter((p) => p.value > 0);
                    const prev = i > 0 ? data[i - 1].received : months[months.length - range - 1]?.received ?? 0;
                    const change = delta(m.received, prev);
                    const current = i === data.length - 1;
                    return (
                      <div
                        key={m.month}
                        tabIndex={0}
                        aria-label={`${monthLabel(m.month, true)}: recebido ${brl(m.received)}, a receber ${brl(m.pending)}, vencido ${brl(m.overdue)}`}
                        className="group relative flex h-full flex-1 justify-center outline-none"
                      >
                        <span aria-hidden="true" className="absolute inset-x-[-4px] inset-y-0 rounded-xl transition-colors group-hover:bg-white/[0.035] group-focus-visible:bg-white/[0.06] group-focus-visible:ring-1 group-focus-visible:ring-signal/50" />
                        {current && total > 0 && (
                          <span
                            aria-hidden="true"
                            data-money
                            className="absolute z-[2] -translate-y-full pb-1.5 text-[0.6875rem] font-semibold whitespace-nowrap text-ink-100 tabular-nums"
                            style={{ bottom: `${(total / top) * 100}%` }}
                          >
                            {brlShort(total)}
                          </span>
                        )}
                        <div className="bar-rise relative flex h-full w-full max-w-11 flex-col-reverse gap-[2px]" style={{ "--bar-delay": `${i * 45}ms` } as React.CSSProperties}>
                          {parts.map((p, j) => (
                            <div
                              key={p.key}
                              className={cn("w-full shrink-0 transition-[filter] group-hover:brightness-110", p.fill, j === parts.length - 1 && "rounded-t-[5px]", current && j === 0 && "shadow-[0_0_24px_-4px_rgb(45_255_133/0.5)]")}
                              style={{ height: `calc(${Math.max(1.2, (p.value / top) * 100)}% - 2px)` }}
                            />
                          ))}
                        </div>
                        <div
                          role="presentation"
                          className={cn(
                            "pointer-events-none absolute bottom-[calc(100%+8px)] z-10 grid min-w-52 gap-1 sm:min-w-60 rounded-2xl border border-white/12 bg-ink-900/95 px-3.5 py-3 text-[0.75rem] text-ink-200 opacity-0 shadow-2xl backdrop-blur transition-[opacity,transform] duration-200 group-hover:opacity-100 group-focus-visible:opacity-100",
                            i < 2 ? "left-0" : i > data.length - 3 ? "right-0" : "left-1/2 -translate-x-1/2",
                          )}
                        >
                          <span className="flex items-baseline justify-between gap-3">
                            <span className="font-semibold text-ink-50 capitalize">{monthLabel(m.month, true)}</span>
                            {change !== null && (
                              <Delta value={change} label="no recebido" className="text-[0.6875rem]" />
                            )}
                          </span>
                          {SERIES.map((s) => (
                            <span key={s.key} className={cn("flex items-center justify-between gap-4", off.includes(s.key) && "opacity-40")}>
                              <span className="flex items-center gap-1.5">
                                <span aria-hidden="true" className={cn("size-2 rounded-[2px]", s.swatch)} />
                                {s.label}
                              </span>
                              <span data-money className="text-ink-50 tabular-nums">{brl(m[s.key])}</span>
                            </span>
                          ))}
                          <span className="mt-0.5 flex justify-between gap-4 border-t border-white/10 pt-1.5 text-ink-400">
                            <span className="whitespace-nowrap">{m.count > 0 ? `${m.count} ${m.count === 1 ? "venda" : "vendas"} · líquido` : "Líquido recebido"}</span>
                            <span data-money className="whitespace-nowrap tabular-nums">{brl(m.received_net)}</span>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div aria-hidden="true" className={cn("mt-2 flex text-center text-[0.75rem] text-ink-400", range === 12 ? "gap-1.5 md:gap-2.5" : "gap-2.5 md:gap-5")}>
                  {data.map((m, i) => (
                    <span key={m.month} className={cn("flex-1 capitalize", i === data.length - 1 && "font-semibold text-ink-100", range === 12 && i % 2 === 1 && "max-sm:invisible")}>
                      {monthLabel(m.month)}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            {empty && (
              <p className="pointer-events-none absolute inset-x-0 top-[36%] px-6 text-center text-[0.875rem] text-ink-400">
                As vendas aparecem aqui assim que você criar a primeira cobrança.
              </p>
            )}
          </div>

          <details className="text-[0.8125rem] text-ink-300">
            <summary className="cursor-pointer text-ink-400 hover:text-ink-100">Ver em tabela</summary>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[480px]">
                <thead>
                  <tr className="text-left text-ink-400">
                    <th className="py-1.5 font-normal">Mês</th>
                    {SERIES.map((s) => (
                      <th key={s.key} className="py-1.5 text-right font-normal">
                        {s.label}
                      </th>
                    ))}
                    <th className="py-1.5 text-right font-normal">Líquido</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((m) => (
                    <tr key={m.month} className="border-t border-white/[0.06]">
                      <td className="py-1.5 capitalize">{monthLabel(m.month, true)}</td>
                      {SERIES.map((s) => (
                        <td key={s.key} className="py-1.5 text-right tabular-nums">
                          <span data-money>{brl(m[s.key])}</span>
                        </td>
                      ))}
                      <td className="py-1.5 text-right tabular-nums">
                        <span data-money>{brl(m.received_net)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </figure>
  );
}
