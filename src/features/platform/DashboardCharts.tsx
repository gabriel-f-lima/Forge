"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { Delta } from "@/components/ui/Tone";
import { brl, brlShort, delta, niceTop } from "@/features/payments/format";
import { cn } from "@/lib/utils/cn";

/**
 * Gráficos do Painel (uma série cada, sem legenda: o título diz o que é).
 * Cor da marca validada no fundo escuro (#1bb862, contraste 7:1), com um brilho leve no topo das colunas.
 * Colunas (e não linha) porque pagamento chega em dias soltos: linha viraria serra.
 * Faixa que acompanha o dedo/mouse, dica com o valor, setas do teclado e tabela com os números.
 */
const LINE = "#1bb862";
const H = 210;
const PAD = { l: 52, r: 14, t: 14, b: 28 };

export interface TrendPoint {
  /** Rótulo curto do eixo ("3/12", "dez"). */
  label: string;
  /** Rótulo da dica e da tabela ("quinta, 3/12", "dezembro de 2026"). */
  full: string;
  value: number;
}

export interface TrendSeries {
  id: string;
  /** Nome do botão de período ("30 dias"). */
  label: string;
  points: TrendPoint[];
  /** Total do período anterior de mesmo tamanho (null: sem dado para comparar). */
  previous: number | null;
  /** "vs. 30 dias antes". */
  previousLabel: string;
}

/** Tamanho da área do gráfico: a largura do cartão e a altura que sobrar nele (mínimo de H). */
function useSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 640, h: H });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setSize({ w: Math.max(260, el.clientWidth), h: Math.max(H, Math.min(360, el.clientHeight)) });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

/** Recebido no período: uma coluna por dia ou mês, eixo em R$ e períodos (7/30 dias, 6/12 meses). */
export function SalesTrend({ series, initial }: { series: TrendSeries[]; initial: string }) {
  const [id, setId] = useState(initial);
  const [active, setActive] = useState<number | null>(null);
  const [ref, { w, h: chartH }] = useSize();
  const gradient = useId().replace(/:/g, "");
  const s = series.find((x) => x.id === id) ?? series[0];
  const pts = s.points;
  const total = pts.reduce((sum, p) => sum + p.value, 0);
  const change = s.previous === null ? null : delta(total, s.previous);
  const top = niceTop(Math.max(...pts.map((p) => p.value), 0));
  const innerW = w - PAD.l - PAD.r;
  const innerH = chartH - PAD.t - PAD.b;
  // colunas: uma por dia ou mês, vão de 2px entre elas quando são muitas, largura máxima de 44px
  const band = innerW / pts.length;
  const barW = Math.min(44, Math.max(2, pts.length > 20 ? band - 2 : band * 0.62));
  const cx = (i: number) => PAD.l + band * i + band / 2;
  const y = (v: number) => PAD.t + (1 - v / top) * innerH;
  const ticks = [0, top / 2, top];
  // no máximo ~7 rótulos no eixo de baixo, sempre com o último (hoje / este mês)
  const every = Math.max(1, Math.ceil(pts.length / (w < 480 ? 4 : 7)));
  const showLabel = (i: number) => i === pts.length - 1 || ((pts.length - 1 - i) % every === 0 && pts.length - 1 - i >= every * 0.6);
  const empty = total === 0;
  const a = active === null ? null : pts[Math.min(active, pts.length - 1)];
  const best = pts.reduce((b, p) => (p.value > b.value ? p : b), pts[0]);
  const daily = s.id.endsWith("d");

  function pick(clientX: number, rect: DOMRect) {
    const px = ((clientX - rect.left) / rect.width) * w;
    setActive(Math.max(0, Math.min(pts.length - 1, Math.floor((px - PAD.l) / band))));
  }

  /** Coluna com o topo arredondado (4px) e a base reta no eixo. */
  function column(i: number, v: number) {
    const h = Math.max(0, y(0) - y(v));
    const r = Math.min(4, barW / 2, h);
    const l = cx(i) - barW / 2;
    const t = y(0) - h;
    return `M${l} ${y(0)} V${t + r} Q${l} ${t} ${l + r} ${t} H${l + barW - r} Q${l + barW} ${t} ${l + barW} ${t + r} V${y(0)} Z`;
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <p className="text-[0.8125rem] text-ink-300">Recebido em {s.label}</p>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span data-money className="font-headline text-[2rem] leading-none text-ink-50">
              {brl(total)}
            </span>
            {change !== null && <Delta value={change} label={s.previousLabel} className="text-[0.8125rem] text-ink-400" />}
          </p>
          {!empty && (
            <p className="mt-2 text-[0.75rem] text-ink-400">
              {daily ? "Melhor dia" : "Melhor mês"}: <span data-money className="text-ink-200">{brl(best.value)}</span> · {best.full}
            </p>
          )}
        </div>
        <div role="group" aria-label="Período do gráfico" className="flex rounded-full border border-white/10 bg-black/40 p-1 shadow-[inset_0_1px_3px_rgb(0_0_0/0.6)]">
          {series.map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={o.id === s.id}
              onClick={() => {
                setId(o.id);
                setActive(null);
              }}
              className={cn(
                "rounded-full px-3 py-1.5 text-[0.75rem] whitespace-nowrap transition-colors sm:text-[0.8125rem]",
                o.id === s.id ? "bg-[linear-gradient(180deg,#1f2a24,#141a17)] text-ink-50 shadow-[inset_0_1px_0_rgb(255_255_255/0.12),0_2px_0_rgb(0_0_0/0.6)]" : "text-ink-400 hover:text-ink-100",
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      <div ref={ref} className="relative mt-5 min-h-[210px] flex-1">
        <svg
          width={w}
          height={chartH}
          role="img"
          aria-label={`Recebido por ${daily ? "dia" : "mês"} em ${s.label}: total ${brl(total)}`}
          tabIndex={0}
          className="absolute inset-x-0 top-0 block touch-pan-y outline-none focus-visible:rounded-xl focus-visible:ring-2 focus-visible:ring-signal/60"
          onPointerMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
          onPointerDown={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
          onPointerLeave={() => setActive(null)}
          onFocus={() => setActive(pts.length - 1)}
          onBlur={() => setActive(null)}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") setActive((i) => Math.max(0, (i ?? pts.length) - 1));
            else if (e.key === "ArrowRight") setActive((i) => Math.min(pts.length - 1, (i ?? -1) + 1));
            else return;
            e.preventDefault();
          }}
        >
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2bd27a" />
              <stop offset="1" stopColor={LINE} />
            </linearGradient>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.l} x2={w - PAD.r} y1={y(t)} y2={y(t)} stroke="rgb(255 255 255 / 0.07)" strokeWidth="1" />
              <text x={PAD.l - 8} y={y(t) + 4} textAnchor="end" className="fill-ink-400 text-[11px] tabular-nums">
                {brlShort(t)}
              </text>
            </g>
          ))}
          {pts.map((p, i) =>
            showLabel(i) ? (
              <text key={i} x={cx(i)} y={chartH - 8} textAnchor={i === pts.length - 1 && band < 30 ? "end" : "middle"} className="fill-ink-400 text-[11px]">
                {p.label}
              </text>
            ) : null,
          )}
          {/* faixa do item em foco (a área inteira da coluna) */}
          {a && active !== null && <rect x={cx(active) - band / 2} y={PAD.t} width={band} height={innerH} rx="6" fill="rgb(255 255 255 / 0.05)" pointerEvents="none" />}
          {pts.map((p, i) =>
            p.value > 0 ? (
              <path
                key={i}
                d={column(i, p.value)}
                fill={`url(#${gradient})`}
                opacity={active === null || active === i ? 1 : 0.45}
                className="transition-opacity duration-150"
              />
            ) : (
              // dia (ou mês) sem nada: um traço baixo, para o ritmo do período continuar visível
              <rect key={i} x={cx(i) - barW / 2} y={y(0) - 2} width={barW} height="2" rx="1" fill="rgb(255 255 255 / 0.12)" />
            ),
          )}
        </svg>
        {empty && (
          <p className="pointer-events-none absolute inset-x-0 top-[38%] text-center text-[0.875rem] text-ink-300">Nada recebido neste período ainda.</p>
        )}
        {a && active !== null && (
          <div
            role="status"
            className="pointer-events-none absolute top-1 z-10 min-w-[8.5rem] rounded-xl border border-white/10 bg-[linear-gradient(180deg,#1a211d,#0d110f)] px-3 py-2 shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_12px_30px_-10px_rgb(0_0_0/0.9)]"
            style={{ left: Math.min(Math.max(cx(active) - 68, 0), w - 140) }}
          >
            <p data-money className="text-[0.9375rem] font-semibold text-ink-50 tabular-nums">
              {brl(a.value)}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-[0.75rem] text-ink-300">
              <span aria-hidden="true" className="h-0.5 w-3 rounded-full" style={{ background: LINE }} />
              {a.full}
            </p>
          </div>
        )}
      </div>

      <details className="group mt-3 text-[0.8125rem]">
        <summary className="cursor-pointer list-none text-ink-400 transition-colors hover:text-ink-100 [&::-webkit-details-marker]:hidden">
          <span className="group-open:hidden">Ver em tabela</span>
          <span className="hidden group-open:inline">Esconder tabela</span>
        </summary>
        <div className="mt-2 max-h-56 overflow-y-auto rounded-xl border border-white/[0.07]">
          <table className="w-full text-left">
            <thead className="sticky top-0 bg-ink-900 text-ink-400">
              <tr>
                <th scope="col" className="px-3 py-2 font-normal">
                  {daily ? "Dia" : "Mês"}
                </th>
                <th scope="col" className="px-3 py-2 text-right font-normal">
                  Recebido
                </th>
              </tr>
            </thead>
            <tbody>
              {[...pts].reverse().map((p) => (
                <tr key={p.full} className="border-t border-white/[0.05]">
                  <td className="px-3 py-1.5 text-ink-200 capitalize">{p.full}</td>
                  <td data-money className="px-3 py-1.5 text-right text-ink-50 tabular-nums">
                    {brl(p.value)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

export interface StageBar {
  label: string;
  count: number;
  cents: number;
  won?: boolean;
}

/** Clientes por etapa do funil: barras deitadas na ordem das etapas, uma cor, número na ponta. */
export function FunnelBars({ stages }: { stages: StageBar[] }) {
  const max = Math.max(...stages.map((s) => s.count), 1);
  const [hover, setHover] = useState<number | null>(null);
  return (
    <ul className="grid gap-3.5">
      {stages.map((s, i) => (
        <li
          key={s.label}
          tabIndex={0}
          onPointerEnter={() => setHover(i)}
          onPointerLeave={() => setHover(null)}
          onFocus={() => setHover(i)}
          onBlur={() => setHover(null)}
          aria-label={`${s.label}: ${s.count} ${s.count === 1 ? "cliente" : "clientes"}${s.cents ? `, ${brl(s.cents)}` : ""}`}
          className="relative rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-signal/60"
        >
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[0.8125rem]">
            <span className="truncate text-ink-200">{s.label}</span>
            {s.cents > 0 && (
              <span data-money className="shrink-0 text-ink-400 tabular-nums">
                {brl(s.cents)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <span className="bar-3d block h-3 flex-1 overflow-hidden rounded-full">
              {s.count > 0 && (
                <span
                  className={cn("block h-full rounded-full transition-[filter]", hover === i && "brightness-125")}
                  style={{ width: `${Math.max(4, (s.count / max) * 100)}%` }}
                />
              )}
            </span>
            <span className="w-7 shrink-0 text-right text-[0.9375rem] font-semibold text-ink-50 tabular-nums">{s.count}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
