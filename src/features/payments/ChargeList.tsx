"use client";

import { useState, useTransition } from "react";
import { cn } from "@/lib/utils/cn";
import { useRouter } from "next/navigation";
import { cancelChargeAction, pixCodeAction } from "./actions";
import { deleteManualAction, setCostAction } from "./sales-actions";
import { CopyButton } from "./CopyButton";
import {
  billingLabel,
  brl,
  cancellable,
  dateBr,
  initials,
  statusInfo,
  whatsappMessage,
  whatsappUrl,
} from "./format";
import type { PayCharge } from "./types";
import { EmptyState } from "@/components/ui/EmptyState";
import { TONE_CHIP } from "@/components/ui/Tone";

type Filter = "all" | "open" | "paid" | "subs";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "open", label: "Em aberto" },
  { id: "paid", label: "Recebidas" },
  { id: "subs", label: "Assinaturas" },
];
const OPEN = new Set(["PENDING", "OVERDUE", "AWAITING_RISK_ANALYSIS"]);
const PAID = new Set(["RECEIVED", "CONFIRMED", "RECEIVED_IN_CASH"]);


/** Custo da venda: o que você gastou para entregar (lucro = líquido − custo). */
function CostEditor({ c }: { c: PayCharge }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(c.cost_cents !== null ? (c.cost_cents / 100).toFixed(2).replace(".", ",") : "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!editing)
    return (
      <button type="button" onClick={() => setEditing(true)} className="text-[0.75rem] text-ink-300 underline-offset-2 hover:text-ink-50 hover:underline">
        {c.cost_cents !== null ? (
          <>
            custo <span data-money>{brl(c.cost_cents)}</span> · lucro <span data-money>{brl((c.net_cents ?? c.value_cents) - c.cost_cents)}</span>
          </>
        ) : (
          "+ custo"
        )}
      </button>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await setCostAction(c.id, value);
          if (!r.ok) return setError(r.error);
          setError(null);
          setEditing(false);
          router.refresh();
        });
      }}
      className="flex flex-wrap items-center gap-1.5"
    >
      <label className="sr-only" htmlFor={`custo-${c.id}`}>
        Custo da venda (R$)
      </label>
      <input
        id={`custo-${c.id}`}
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        inputMode="decimal"
        placeholder="custo, ex.: 80,00"
        className="h-8 w-32 rounded-lg border border-white/12 bg-void/60 px-2.5 text-[0.8125rem] text-ink-50 outline-none focus:border-signal/60"
      />
      <button type="submit" disabled={pending} className="h-8 rounded-lg bg-white/[0.08] px-2.5 text-[0.75rem] text-ink-100 hover:bg-white/[0.12]">
        {pending ? "…" : "Salvar"}
      </button>
      <button type="button" onClick={() => setEditing(false)} className="px-1.5 text-[0.75rem] text-ink-400 hover:text-ink-100">
        Cancelar
      </button>
      {error && <span className="w-full text-[0.75rem] text-[#ff8f8f]">{error}</span>}
    </form>
  );
}

function Row({ c, watch }: { c: PayCharge; watch: boolean }) {
  const router = useRouter();
  const manual = c.origin === "manual";
  const [pix, setPix] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const status = statusInfo(c.status, c.kind);
  const monthly = c.kind === "subscription";
  const open = monthly ? c.status === "ACTIVE" : OPEN.has(c.status);
  const message = c.invoice_url
    ? whatsappMessage({
        name: c.customer_name,
        description: c.description,
        cents: c.value_cents,
        dueDate: c.due_date,
        url: c.invoice_url,
        monthly,
        billingType: c.billing_type,
      })
    : null;
  const wa = open && message && !manual ? whatsappUrl(c.customer_phone, message) : null;
  const paid = !monthly && PAID.has(c.status);

  return (
    <li className="grid min-w-0 gap-3 border-t border-white/[0.06] py-4 first:border-t-0 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-6">
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-xl text-[0.8125rem] font-semibold",
            monthly
              ? "bg-[#5b8def]/15 text-[#9db8f7]"
              : status.tone === "ok"
                ? "bg-signal/12 text-signal"
                : status.tone === "late"
                  ? "bg-danger/15 text-[#ff8f8f]"
                  : "bg-white/[0.06] text-ink-200",
          )}
        >
          {initials(c.customer_name)}
        </span>
        <div className="grid min-w-0 gap-1">
          <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <span className="truncate text-[0.9375rem] font-medium text-ink-50">
              {c.customer_name ?? "Cliente do Asaas"}
            </span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[0.6875rem] font-medium",
                TONE_CHIP[status.tone],
              )}
            >
              {status.label}
            </span>
            {monthly && (
              <span className="rounded-full border border-white/12 px-2 py-0.5 text-[0.6875rem] text-ink-300">
                Mensal
              </span>
            )}
            {manual && <span className="rounded-full border border-white/12 px-2 py-0.5 text-[0.6875rem] text-ink-300">Fora do Asaas</span>}
            {c.subscription_ref && !monthly && (
              <span className="text-[0.6875rem] text-ink-400">
                da assinatura
              </span>
            )}
          </p>
          <p className="truncate text-[0.8125rem] text-ink-400">
            {[
              c.description,
              c.site_name && `site ${c.site_name}`,
              billingLabel(c.billing_type),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 md:justify-end">
        <div className="text-left md:text-right">
          <p className="text-[0.9375rem] font-semibold text-ink-50 tabular-nums">
            <span data-money>{brl(c.value_cents)}</span>
            {monthly && (
              <span className="text-[0.75rem] font-normal text-ink-400">
                /mês
              </span>
            )}
          </p>
          <p className="text-[0.75rem] text-ink-400">
            {c.paid_on && PAID.has(c.status)
              ? `pago ${dateBr(c.paid_on)}`
              : c.due_date
                ? `${monthly ? "próx." : "vence"} ${dateBr(c.due_date)}`
                : ""}
          </p>
          {paid && <CostEditor c={c} />}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {c.invoice_url && open && (
            <CopyButton text={c.invoice_url} label="Link" />
          )}
          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center rounded-xl border border-white/12 px-3 text-[0.8125rem] text-ink-200 hover:text-ink-50"
            >
              WhatsApp
            </a>
          )}
          {!monthly && open && !watch && c.billing_type === "PIX" && (
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await pixCodeAction(c.asaas_id);
                  if (r.ok) setPix(r.payload);
                  else setError(r.error);
                })
              }
              className="inline-flex h-9 items-center rounded-xl border border-white/12 px-3 text-[0.8125rem] text-ink-200 hover:text-ink-50"
            >
              Pix
            </button>
          )}
          {manual &&
            (confirm ? (
              <span className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      const r = await deleteManualAction(c.id);
                      if (!r.ok) setError(r.error);
                      setConfirm(false);
                      router.refresh();
                    })
                  }
                  className="inline-flex h-9 items-center rounded-xl bg-danger/15 px-3 text-[0.8125rem] font-medium text-[#ff8f8f] hover:bg-danger/25"
                >
                  {pending ? "Apagando…" : "Apagar venda"}
                </button>
                <button type="button" onClick={() => setConfirm(false)} className="px-1.5 text-[0.75rem] text-ink-400 hover:text-ink-100">
                  Voltar
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirm(true)}
                className="inline-flex h-9 items-center px-2 text-[0.8125rem] text-ink-400 hover:text-ink-100"
                aria-label={`Apagar a venda ${c.description ?? ""}`}
              >
                Apagar
              </button>
            ))}
          {!watch && !manual && cancellable(c.status, c.kind) &&
            (confirm ? (
              <span className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      const r = await cancelChargeAction(c.asaas_id, c.kind);
                      if (!r.ok) setError(r.error);
                      setConfirm(false);
                    })
                  }
                  className="inline-flex h-9 items-center rounded-xl bg-danger/15 px-3 text-[0.8125rem] font-medium text-[#ff8f8f] hover:bg-danger/25"
                >
                  {pending
                    ? "Cancelando…"
                    : monthly
                      ? "Cancelar assinatura"
                      : "Cancelar cobrança"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirm(false)}
                  className="px-1.5 text-[0.75rem] text-ink-400 hover:text-ink-100"
                >
                  Voltar
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirm(true)}
                className="inline-flex h-9 items-center px-2 text-[0.8125rem] text-ink-400 hover:text-ink-100"
                aria-label={`Cancelar ${monthly ? "assinatura" : "cobrança"} de ${c.customer_name ?? "cliente"}`}
              >
                Cancelar
              </button>
            ))}
        </div>
      </div>
      {confirm && monthly && (
        <p className="text-[0.75rem] text-ink-400 md:col-span-2">
          Cancelar a assinatura para as próximas cobranças. As pendentes desta
          assinatura também saem do Asaas.
        </p>
      )}
      {pix && (
        <div className="flex min-w-0 items-center gap-2 md:col-span-2">
          <code className="min-w-0 flex-1 truncate rounded-lg bg-void/70 px-3 py-2 font-mono text-[0.6875rem] text-ink-200">
            {pix}
          </code>
          <CopyButton text={pix} label="Copiar Pix" />
        </div>
      )}
      {error && (
        <p role="alert" className="text-[0.8125rem] text-danger md:col-span-2">
          {error}
        </p>
      )}
    </li>
  );
}

/** Cobranças e assinaturas: busca, filtro, link, WhatsApp, Pix e cancelamento. */
export function ChargeList({
  charges,
  onNew,
  watch = false,
}: {
  charges: PayCharge[];
  onNew?: () => void;
  /** Só acompanhar: sem chave, não dá para gerar Pix nem cancelar por aqui. */
  watch?: boolean;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(20);
  const q = query.trim().toLocaleLowerCase("pt-BR");
  const shown = charges
    .filter((c) =>
      filter === "all"
        ? true
        : filter === "subs"
          ? c.kind === "subscription"
          : filter === "open"
            ? c.kind === "payment" && OPEN.has(c.status)
            : c.kind === "payment" && PAID.has(c.status),
    )
    .filter(
      (c) =>
        !q ||
        [c.customer_name, c.description, c.site_name].some((v) =>
          v?.toLocaleLowerCase("pt-BR").includes(q),
        ),
    );
  return (
    <section
      aria-labelledby="lista-cobrancas"
      className="card-glass grid min-w-0 gap-3 rounded-[24px] p-5 md:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="lista-cobrancas"
          className="text-[1rem] font-semibold text-ink-50"
        >
          Cobranças{" "}
          <span className="font-normal text-ink-400">· {charges.length}</span>
        </h2>
        <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
          <label className="relative flex w-full min-w-0 items-center sm:w-auto">
            <span className="sr-only">Buscar cobrança</span>
            <svg
              viewBox="0 0 16 16"
              aria-hidden="true"
              className="pointer-events-none absolute left-3 size-3.5 text-ink-400"
            >
              <circle
                cx="7"
                cy="7"
                r="4.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <path
                d="m10.5 10.5 3 3"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cliente, serviço ou site"
              className="h-9 w-full rounded-full sm:w-52 border border-white/10 bg-white/[0.03] pr-3 pl-8 text-[0.8125rem] text-ink-50 outline-none placeholder:text-ink-500 focus:border-signal/60"
            />
          </label>
          <div
            role="group"
            aria-label="Filtrar cobranças"
            className="grid w-full grid-cols-4 gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1 sm:flex sm:w-auto"
          >
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={cn(
                  "rounded-full px-1 py-1 text-[0.6875rem] transition-colors sm:px-3 sm:text-[0.75rem]",
                  filter === f.id
                    ? "bg-ink-50 font-semibold text-void"
                    : "text-ink-300 hover:text-ink-50",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      {shown.length === 0 ? (
        <EmptyState
          icon={charges.length === 0 ? "cobrancas" : undefined}
          title={charges.length === 0 ? "Nenhuma cobrança ainda." : "Nada por aqui com essa busca ou filtro."}
          action={
            charges.length === 0 &&
            onNew && (
              <button
                type="button"
                onClick={onNew}
                className="rounded-full border border-signal/40 px-4 py-1.5 text-[0.8125rem] text-signal transition-colors hover:bg-signal/10"
              >
                Criar a primeira cobrança
              </button>
            )
          }
        >
          {charges.length === 0 ? "Crie uma cobrança e mande o link pelo WhatsApp. O que for pago aparece aqui sozinho." : "Troque o filtro ou limpe a busca."}
        </EmptyState>
      ) : (
        <ul className="grid min-w-0">
          {shown.slice(0, limit).map((c) => (
            <Row key={c.id} c={c} watch={watch} />
          ))}
        </ul>
      )}
      {shown.length > limit && (
        <button
          type="button"
          onClick={() => setLimit((n) => n + 20)}
          className="justify-self-center rounded-full border border-white/12 px-4 py-1.5 text-[0.8125rem] text-ink-200 hover:text-ink-50"
        >
          Mostrar mais ({shown.length - limit})
        </button>
      )}
      <p className="text-[0.75rem] text-ink-400">
        Mostra as 100 mais recentes. Vendas feitas direto no Asaas também
        aparecem aqui, depois da conexão.
      </p>
    </section>
  );
}
