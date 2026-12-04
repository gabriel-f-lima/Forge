"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useState, useTransition } from "react";
import { buttonClass } from "@/components/ui/Button";
import { DateField } from "@/components/ui/DateField";
import { fieldClass } from "@/features/platform/ui";
import { cn } from "@/lib/utils/cn";
import { brl, todaySp } from "./format";
import { addManualAction, balanceAction, monthSummaryAction, type MonthSummary } from "./sales-actions";
import type { PayTotals } from "./types";

/** Saldo real da conta Asaas (só leitura, buscado ao abrir; não fica guardado). */
export function AsaasBalance() {
  const [cents, setCents] = useState<number | null>(null);
  useEffect(() => {
    balanceAction().then((r) => r.ok && setCents(r.cents), () => undefined);
  }, []);
  if (cents === null) return null;
  return (
    <p className="text-[0.8125rem] text-ink-300">
      Saldo no Asaas agora:{" "}
      <strong data-money className="font-semibold text-ink-50">
        {brl(cents)}
      </strong>
    </p>
  );
}

/** Ticket médio, lucro e margem do mês (lucro aparece quando há custo lançado). */
export function ProfitStrip({ totals }: { totals: PayTotals }) {
  const ticket = totals.count_month ? Math.round(totals.received_month / totals.count_month) : 0;
  const profit = totals.received_month_net - totals.cost_month;
  const margin = totals.received_month_net > 0 ? Math.round((profit / totals.received_month_net) * 100) : 0;
  const item = "row-3d flex min-w-0 flex-col gap-0.5 rounded-2xl px-4 py-3";
  return (
    <section aria-label="Lucro do mês" className="grid min-w-0 grid-cols-2 gap-3 md:grid-cols-4">
      <div className={item}>
        <span className="text-[0.75rem] text-ink-300">Ticket médio do mês</span>
        <span data-money className="text-[1.125rem] font-semibold text-ink-50 tabular-nums">
          {totals.count_month ? brl(ticket) : "—"}
        </span>
        <span className="text-[0.75rem] text-ink-400">{totals.count_month} {totals.count_month === 1 ? "venda recebida" : "vendas recebidas"}</span>
      </div>
      {totals.costed_month > 0 ? (
        <>
          <div className={item}>
            <span className="text-[0.75rem] text-ink-300">Lucro do mês</span>
            <span data-money className={cn("text-[1.125rem] font-semibold tabular-nums", profit >= 0 ? "text-signal" : "text-[#ff8f8f]")}>
              {brl(profit)}
            </span>
            <span className="text-[0.75rem] text-ink-400">líquido menos custos</span>
          </div>
          <div className={item}>
            <span className="text-[0.75rem] text-ink-300">Margem do mês</span>
            <span className="text-[1.125rem] font-semibold text-ink-50 tabular-nums">margem {margin}%</span>
            <span className="text-[0.75rem] text-ink-400">do líquido recebido</span>
          </div>
          <div className={item}>
            <span className="text-[0.75rem] text-ink-300">Custos lançados</span>
            <span data-money className="text-[1.125rem] font-semibold text-ink-50 tabular-nums">
              {brl(totals.cost_month)}
            </span>
            <span className="text-[0.75rem] text-ink-400">
              em {totals.costed_month} de {totals.count_month} vendas
            </span>
          </div>
        </>
      ) : (
        <p className="col-span-1 flex items-center rounded-2xl border border-dashed border-white/12 px-4 py-3 text-[0.8125rem] leading-relaxed text-ink-300 md:col-span-3">
          Lance o custo de cada venda (o que você gastou para entregar) na lista abaixo e veja aqui o lucro e a margem do mês.
        </p>
      )}
    </section>
  );
}

/** Resumo do mês feito pela IA, só com os números (sem nomes de clientes). */
export function MonthSummaryCard() {
  const [summary, setSummary] = useState<MonthSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <section aria-labelledby="resumo-ia" className="card-glass grid min-w-0 gap-3 rounded-[24px] p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="resumo-ia" className="text-[1rem] font-semibold text-ink-50">
            Resumo do mês
          </h2>
          <p className="text-[0.8125rem] text-ink-400">A IA lê só os números (nada de nome de cliente) e diz o que fazer em seguida.</p>
        </div>
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              setError(null);
              const r = await monthSummaryAction();
              if (r.ok) setSummary(r.summary);
              else setError(r.error);
            })
          }
          className={buttonClass("secondary", "sm")}
        >
          {pending ? "Resumindo…" : summary ? "Resumir de novo" : "Resumir com IA"}
        </button>
      </div>
      {summary && (
        <div data-money className="grid gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
          <p className="text-[0.9375rem] font-medium text-ink-50">{summary.headline}</p>
          {summary.points.length > 0 && (
            <ul className="grid list-disc gap-1 pl-5 text-[0.875rem] leading-relaxed text-ink-200">
              {summary.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          )}
          {summary.next && (
            <p className="text-[0.875rem] text-ink-200">
              <strong className="text-signal">Próximo passo:</strong> {summary.next}
            </p>
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="text-[0.8125rem] text-[#ff8f8f]">
          {error}
        </p>
      )}
    </section>
  );
}

/** Lançar venda feita fora do Asaas (dinheiro, outra maquininha): entra como recebida. */
export function ManualSaleForm({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const ids = useId();
  const label = "grid gap-1.5 text-[0.8125rem] text-ink-300";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        start(async () => {
          const r = await addManualAction({ description: f.get("description"), customer: f.get("customer"), value: f.get("value"), cost: f.get("cost"), day: f.get("day") });
          if (!r.ok) return setError(r.error);
          router.refresh();
          onDone();
        });
      }}
      className="grid gap-4"
    >
      <p className="rounded-2xl border border-white/[0.07] bg-white/[0.02] px-4 py-3 text-[0.8125rem] leading-relaxed text-ink-300">
        Para vendas que não passaram pelo Asaas (dinheiro, outra maquininha). Entra como recebida e soma no mês, no ticket médio e no lucro. Nada é enviado ao Asaas.
      </p>
      <label className={label}>
        O que foi vendido
        <input name="description" required maxLength={200} placeholder="Site institucional" className={fieldClass} />
      </label>
      <label className={label}>
        Cliente (opcional)
        <input name="customer" maxLength={120} placeholder="Barbearia do Zé" className={fieldClass} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>
          Valor recebido (R$)
          <input name="value" required inputMode="decimal" placeholder="350,00" className={fieldClass} />
        </label>
        <label className={label}>
          Custo (opcional)
          <input name="cost" inputMode="decimal" placeholder="80,00" className={fieldClass} />
        </label>
      </div>
      <div className={label}>
        <span id={`${ids}-day`}>Quando recebeu</span>
        <DateField name="day" labelId={`${ids}-day`} defaultValue={todaySp()} max={todaySp()} />
      </div>
      {error && (
        <p role="alert" className="text-[0.8125rem] text-[#ff8f8f]">
          {error}
        </p>
      )}
      <button type="submit" disabled={pending} className={cn(buttonClass("primary", "md"), "justify-center")}>
        {pending ? "Lançando…" : "Lançar venda"}
      </button>
    </form>
  );
}
