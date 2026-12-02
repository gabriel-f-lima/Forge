import { cn } from "@/lib/utils/cn";
import { brl, delta } from "./format";
import type { PayMonth, PayTotals } from "./types";
import { Delta } from "@/components/ui/Tone";

/** Linha fina do recebido nos 12 meses (uma série: o título do cartão a nomeia). */
function Sparkline({ values, className }: { values: number[]; className?: string }) {
  const w = 120;
  const h = 36;
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => [(i / Math.max(values.length - 1, 1)) * w, h - 3 - (v / max) * (h - 6)] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const [lx, ly] = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true" className={cn("h-9 w-full overflow-visible", className)}>
      <defs>
        <linearGradient id="spark-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#2dff85" stopOpacity="0.28" />
          <stop offset="1" stopColor="#2dff85" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${w} ${h} L0 ${h} Z`} fill="url(#spark-fill)" />
      <path d={line} fill="none" stroke="#2dff85" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={lx} cy={ly} r="3" fill="#2dff85" stroke="#0a0d0b" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Card({ label, value, children, tone, className }: { label: string; value: string; children?: React.ReactNode; tone?: "late" | "ok"; className?: string }) {
  return (
    <div className={cn("card-glass relative flex min-w-0 flex-col gap-2 overflow-hidden rounded-[22px] p-4 md:gap-3 md:rounded-[24px] md:p-5", className)}>
      {tone === "late" && <span aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-danger/70 to-transparent" />}
      {tone === "ok" && <span aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-signal/70 to-transparent" />}
      <p className="text-[0.75rem] text-ink-300 md:text-[0.8125rem]">{label}</p>
      <p data-money className={cn("font-headline text-[1.3125rem] whitespace-nowrap tabular-nums sm:text-[1.75rem] lg:text-[2rem]", tone === "late" ? "text-[#ff8f8f]" : "text-ink-50")}>{value}</p>
      {children}
    </div>
  );
}

/** Resumo: recebido no mês (com variação e tendência), próximos 30 dias, vencido e receita mensal. */
export function Kpis({ totals, months, upcomingTotal, upcomingCount, lateCount }: { totals: PayTotals; months: PayMonth[]; upcomingTotal: number; upcomingCount: number; lateCount: number }) {
  const cur = months[months.length - 1];
  const prev = months[months.length - 2];
  const change = cur && prev ? delta(cur.received, prev.received) : null;
  return (
    <section aria-label="Resumo das vendas" className="grid min-w-0 grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
      <Card label="Recebido este mês" value={brl(totals.received_month)} tone="ok" className="col-span-2 xl:col-span-1">
        <div className="flex items-end justify-between gap-3">
          <p className="text-[0.75rem] leading-snug text-ink-400 md:text-[0.8125rem]">
            {change === null ? (
              <>
                <span data-money>{brl(totals.received_month_net)}</span> líquido
              </>
            ) : (
              <>
                <Delta value={change} label="vs. mês passado" /> · <span data-money>{brl(totals.received_month_net)}</span> líquido
              </>
            )}
          </p>
          {months.filter((m) => m.received > 0).length >= 2 && <Sparkline values={months.map((m) => m.received)} className="max-w-28 shrink-0" />}
        </div>
      </Card>
      <Card label="Próximos 30 dias" value={brl(upcomingTotal)}>
        <p className="mt-auto text-[0.75rem] leading-snug text-ink-400 md:text-[0.8125rem]">
          {upcomingCount ? `${upcomingCount} ${upcomingCount === 1 ? "cobrança vence" : "cobranças vencem"}` : "nada vencendo"}
          {totals.pending > upcomingTotal && (
            <>
              {" · "}
              <span data-money>{brl(totals.pending)}</span> em aberto no total
            </>
          )}
        </p>
      </Card>
      <Card label="Vencido" value={brl(totals.overdue)} tone={totals.overdue > 0 ? "late" : undefined}>
        <p className="mt-auto text-[0.75rem] leading-snug text-ink-400 md:text-[0.8125rem]">
          {lateCount ? `${lateCount} ${lateCount === 1 ? "cliente atrasado" : "clientes atrasados"}: mande um lembrete` : "nenhuma cobrança atrasada"}
        </p>
      </Card>
      <Card label="Receita mensal" value={brl(totals.mrr)}>
        <p className="mt-auto text-[0.75rem] leading-snug text-ink-400 md:text-[0.8125rem]">
          {totals.active_subscriptions} {totals.active_subscriptions === 1 ? "assinatura ativa" : "assinaturas ativas"}
          {totals.mrr > 0 && (
            <>
              {" · "}
              <span data-money>{brl(totals.mrr * 12)}</span> por ano
            </>
          )}
        </p>
      </Card>
    </section>
  );
}
