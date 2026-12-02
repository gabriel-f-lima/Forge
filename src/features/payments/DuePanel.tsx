"use client";

import { useState } from "react";
import { cn } from "@/lib/utils/cn";
import { CopyButton } from "./CopyButton";
import { brl, daysUntil, dueLabel, initials, reminderMessage, whatsappUrl } from "./format";
import type { PayDue } from "./types";

function Row({ d, late, today }: { d: PayDue; late: boolean; today: string }) {
  const msg = d.invoice_url ? reminderMessage({ name: d.customer_name, description: d.description, cents: d.value_cents, dueDate: d.due_date, url: d.invoice_url, late }) : null;
  const wa = msg ? whatsappUrl(d.customer_phone, msg) : null;
  const days = daysUntil(d.due_date, today);
  return (
    <li className="flex min-w-0 items-center gap-3 border-t border-white/[0.06] py-3 first:border-t-0">
      <span
        aria-hidden="true"
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-xl text-[0.75rem] font-semibold",
          late ? "bg-danger/15 text-[#ff8f8f]" : days <= 2 ? "bg-warn/15 text-warn" : "bg-white/[0.06] text-ink-200",
        )}
      >
        {initials(d.customer_name)}
      </span>
      <div className="grid min-w-0 flex-1 gap-0.5">
        <p className="truncate text-[0.875rem] font-medium text-ink-50">{d.customer_name ?? "Cliente do Asaas"}</p>
        <p className="truncate text-[0.75rem] text-ink-400">
          <span className={cn(late ? "text-[#ff8f8f]" : days <= 2 && "text-warn")}>{dueLabel(d.due_date, today)}</span>
          {d.description && ` · ${d.description}`}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <span data-money className="text-[0.875rem] font-semibold text-ink-50 tabular-nums">{brl(d.value_cents)}</span>
        <span className="flex gap-1">
          {wa ? (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-7 items-center rounded-lg bg-signal/12 px-2.5 text-[0.75rem] font-medium text-signal transition-colors hover:bg-signal/20"
              aria-label={`Lembrar ${d.customer_name ?? "cliente"} no WhatsApp`}
            >
              Lembrar
            </a>
          ) : (
            msg && <CopyButton text={msg} label="Copiar lembrete" className="h-7 rounded-lg px-2.5 text-[0.75rem]" />
          )}
        </span>
      </div>
    </li>
  );
}

/** Próximos 30 dias e atrasadas, com lembrete pronto para o WhatsApp. */
export function DuePanel({ upcoming, late, today }: { upcoming: PayDue[]; late: PayDue[]; today: string }) {
  const [tab, setTab] = useState<"next" | "late">(late.length ? "late" : "next");
  const list = tab === "late" ? late : upcoming;
  return (
    <section aria-labelledby="vencimentos" className="card-glass flex min-w-0 flex-col gap-3 rounded-[24px] p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="vencimentos" className="text-[1rem] font-semibold text-ink-50">
          Vencimentos
        </h2>
        <div role="tablist" aria-label="Vencimentos" className="flex rounded-full border border-white/10 bg-white/[0.03] p-1">
          {(
            [
              ["next", `Próximos${upcoming.length ? ` · ${upcoming.length}` : ""}`],
              ["late", `Atrasadas${late.length ? ` · ${late.length}` : ""}`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={cn(
                "rounded-full px-3 py-1 text-[0.75rem] transition-colors",
                tab === id ? (id === "late" ? "bg-danger/90 font-semibold text-white" : "bg-ink-50 font-semibold text-void") : "text-ink-300 hover:text-ink-50",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {list.length === 0 ? (
        <div className="grid flex-1 place-items-center gap-2 py-8 text-center">
          <span aria-hidden="true" className="grid size-11 place-items-center rounded-2xl bg-signal/10 text-signal">
            <svg viewBox="0 0 16 16" className="size-5">
              <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <p className="text-[0.875rem] text-ink-300">{tab === "late" ? "Ninguém atrasado. Ótimo sinal." : "Nada vencendo nos próximos 30 dias."}</p>
        </div>
      ) : (
        <ul role="tabpanel" aria-label={tab === "late" ? "Atrasadas" : "Próximos 30 dias"} className="grid min-w-0">
          {list.map((d) => (
            <Row key={d.id} d={d} late={tab === "late"} today={today} />
          ))}
        </ul>
      )}
      <p className="mt-auto text-[0.75rem] leading-relaxed text-ink-400">
        “Lembrar” abre o WhatsApp do cliente com a mensagem e o link de pagamento. Sem WhatsApp cadastrado, dá para copiar o lembrete.
      </p>
    </section>
  );
}
