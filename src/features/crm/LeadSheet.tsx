"use client";

import Link from "next/link";
import { useEffect, useId, useState, useTransition } from "react";
import { Toggle } from "@/components/ui/Toggle";
import { buttonClass } from "@/components/ui/Button";
import { agentHref } from "@/features/agent/link";
import { prospectCategories } from "@/features/prospect/config";
import { addDays, brl, dateBr } from "@/features/payments/format";
import { Sheet } from "@/features/payments/Sheet";
import { fieldClass } from "@/features/platform/ui";
import { LIST, ROW } from "@/components/ui/ListRow";
import { cn } from "@/lib/utils/cn";
import {
  addNoteAction,
  addTaskAction,
  archiveLeadAction,
  deleteLeadAction,
  deleteNoteAction,
  deleteTaskAction,
  leadDetailAction,
  moveLeadAction,
  saveLeadAction,
  taskDoneAction,
} from "./actions";
import { dateTimeBr, dueText, eventText, nicheLabel, phoneBr, STAGES, taskIcs, waMessage, waUrl } from "./format";
import { Icon } from "./icons";
import { salesTips, tipAction, tipQuestion } from "./tips";
import type { CrmBoard, CrmDetail, CrmLead, CrmStage, LeadInput } from "./types";

type Tab = "detalhes" | "tarefas" | "notas" | "historico";
const label = "grid gap-1.5 text-[0.8125rem] text-ink-300";

const toInput = (lead: CrmLead | null, stage: CrmStage): LeadInput => ({
  id: lead?.id,
  name: lead?.name ?? "",
  contact: lead?.contact ?? "",
  phone: lead?.phone ? phoneBr(lead.phone) : "",
  niche: nicheLabel(lead?.niche ?? null) ?? "",
  place: lead?.place ?? "",
  expected: lead?.expected_cents ? (lead.expected_cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 }) : "",
  site_id: lead?.site_id ?? "",
  priority: lead?.priority ?? false,
  stage,
});

/** O que falta para salvar (o botão diz, em vez de ficar aceso e dar erro). */
function missing(f: LeadInput): string | null {
  if (!f.name.trim()) return "nome do cliente";
  const digits = f.phone.replace(/\D/g, "");
  if (digits && (digits.length < 10 || digits.length > 13)) return "telefone com DDD";
  if (f.expected.trim() && !/^(R\$\s*)?\d{1,3}(\.\d{3})*(,\d{1,2})?$|^(R\$\s*)?\d+([.,]\d{1,2})?$/.test(f.expected.trim())) return "valor previsto (ex.: 1.200,00)";
  return null;
}

/** Data AAAA-MM-DD → AAAAMMDDTHHMMSSZ (agora, para o DTSTAMP). */
const stamp = () => new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

function downloadIcs(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const slug = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "tarefa";

export function LeadSheet({
  open,
  lead,
  newStage,
  board,
  origin,
  askLost,
  onClose,
  onBoard,
  onCreated,
}: {
  open: boolean;
  /** null: cartão novo. */
  lead: CrmLead | null;
  newStage: CrmStage;
  board: CrmBoard;
  origin: string;
  /** Abriu pelo "Mover para Perdido": já mostra o motivo. */
  askLost: boolean;
  onClose: () => void;
  onBoard: (b: CrmBoard) => void;
  onCreated: (id: string) => void;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={lead ? lead.name : "Novo cliente"} description={lead ? undefined : "Um cartão por cliente. Ligue um site para ele avançar sozinho."} wide>
      {open && <Body key={lead?.id ?? `novo-${newStage}`} lead={lead} newStage={newStage} board={board} origin={origin} askLost={askLost} onClose={onClose} onBoard={onBoard} onCreated={onCreated} />}
    </Sheet>
  );
}

function Body({
  lead,
  newStage,
  board,
  origin,
  askLost,
  onClose,
  onBoard,
  onCreated,
}: {
  lead: CrmLead | null;
  newStage: CrmStage;
  board: CrmBoard;
  origin: string;
  askLost: boolean;
  onClose: () => void;
  onBoard: (b: CrmBoard) => void;
  onCreated: (id: string) => void;
}) {
  const ids = useId();
  const [tab, setTab] = useState<Tab>("detalhes");
  const [detail, setDetail] = useState<CrmDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const leadId = lead?.id ?? null;

  useEffect(() => {
    if (!leadId) return;
    let alive = true;
    leadDetailAction(leadId).then((r) => {
      if (!alive) return;
      if (r.ok) setDetail(r.detail);
      else setLoadError(r.error);
    });
    return () => {
      alive = false;
    };
  }, [leadId]);

  const tabs: { id: Tab; label: string; count?: number }[] = lead
    ? [
        { id: "detalhes", label: "Detalhes" },
        { id: "tarefas", label: "Tarefas", count: detail ? detail.tasks.filter((t) => !t.done).length : lead.open_tasks },
        { id: "notas", label: "Notas", count: detail ? detail.notes.length : lead.notes },
        { id: "historico", label: "Histórico" },
      ]
    : [];

  return (
    <div className="grid gap-5">
      {lead && (
        <div role="tablist" aria-label="Partes do cartão" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-0.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`${ids}-tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`${ids}-panel`}
              onClick={() => setTab(t.id)}
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[0.8125rem] transition-colors",
                tab === t.id ? "bg-white/[0.1] text-ink-50" : "text-ink-300 hover:bg-white/[0.05] hover:text-ink-100",
              )}
            >
              {t.label}
              {t.count !== undefined && t.count > 0 && <span className="rounded-full bg-white/[0.08] px-1.5 text-[0.6875rem] tabular-nums text-ink-200">{t.count}</span>}
            </button>
          ))}
        </div>
      )}
      {loadError && (
        <p role="alert" className="text-[0.8125rem] text-[#ff8f8f]">
          {loadError}
        </p>
      )}
      <div role={lead ? "tabpanel" : undefined} id={`${ids}-panel`} aria-labelledby={lead ? `${ids}-tab-${tab}` : undefined}>
        {tab === "detalhes" && <Details lead={lead} newStage={newStage} board={board} origin={origin} askLost={askLost} onClose={onClose} onBoard={onBoard} onCreated={onCreated} />}
        {lead && tab === "tarefas" && <Tasks lead={lead} today={board.today} detail={detail} onDetail={setDetail} onBoard={onBoard} />}
        {lead && tab === "notas" && <Notes lead={lead} detail={detail} onDetail={setDetail} onBoard={onBoard} />}
        {lead && tab === "historico" && <History detail={detail} />}
      </div>
    </div>
  );
}

/* ── Detalhes ─────────────────────────────────────────────────────────── */

/** Próximo passo para este cliente, com o pedido de mensagem pronto para o Agente. */
function SalesTips({ lead, today, origin }: { lead: CrmLead; today: string; origin: string }) {
  const id = useId();
  const tips = salesTips(lead, today);
  if (!tips.length) return null;
  return (
    <section aria-labelledby={`${id}-dicas`} data-sales-tips className="grid gap-2.5">
      <h3 id={`${id}-dicas`} className="text-[0.8125rem] text-ink-300">
        Dicas de venda para este cliente
      </h3>
      <ul className="grid gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.06]">
        {tips.map((t) => (
          <li key={t.id} data-tip={t.id} className="flex gap-3 bg-[#0c100e] px-4 py-3.5">
            <span
              aria-hidden="true"
              className={cn("mt-[0.4rem] size-2 shrink-0 rounded-full", t.tone === "agora" ? "bg-warn shadow-[0_0_8px_rgb(255_201_77/0.6)]" : "bg-signal/70")}
            />
            <div className="min-w-0 flex-1">
              <p className="text-[0.875rem] font-medium text-ink-50">
                {t.tone === "agora" && <span className="mr-1.5 align-[0.08em] text-[0.6875rem] font-semibold tracking-wide text-warn uppercase">Agora</span>}
                {t.title}
              </p>
              <p className="mt-0.5 text-[0.8125rem] leading-relaxed text-pretty text-ink-300">{t.text}</p>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                {(() => {
                  const a = tipAction(lead, t);
                  return a ? (
                    <Link href={a.href} className={cn(buttonClass("secondary", "sm"), "h-8")}>
                      {a.label}
                    </Link>
                  ) : null;
                })()}
                <Link
                  href={agentHref(tipQuestion(lead, t, today, origin))}
                  aria-label={`Pedir ao Agente a mensagem: ${t.title}`}
                  className="inline-flex min-h-8 items-center gap-1 text-[0.8125rem] font-medium text-signal underline-offset-2 hover:underline"
                >
                  Pedir a mensagem ao Agente <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <p className="text-[0.75rem] text-ink-400">O Agente escreve, você revisa e manda. Nada sai sozinho.</p>
    </section>
  );
}

function StagePicker({ lead, askLost, onBoard }: { lead: CrmLead; askLost: boolean; onBoard: (b: CrmBoard) => void }) {
  const [lost, setLost] = useState(askLost && lead.stage !== "perdido");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const move = (stage: CrmStage, why?: string) =>
    start(async () => {
      const r = await moveLeadAction(lead.id, stage, why);
      if (!r.ok) return setError(r.error);
      setError(null);
      setLost(false);
      onBoard(r.board);
    });
  return (
    <fieldset className="grid gap-2.5">
      <legend className="mb-2 text-[0.8125rem] text-ink-300">Etapa</legend>
      <div className="flex flex-wrap gap-1.5">
        {STAGES.map((s) => {
          const active = lead.stage === s.id;
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={active}
              disabled={pending}
              onClick={() => (s.id === "perdido" ? setLost(true) : move(s.id))}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[0.8125rem] transition-colors",
                active
                  ? s.tone === "won"
                    ? "border-signal/50 bg-signal/12 text-signal"
                    : s.tone === "lost"
                      ? "border-white/25 bg-white/[0.08] text-ink-200"
                      : "border-white/30 bg-white/[0.1] text-ink-50"
                  : "border-white/10 text-ink-300 hover:border-white/25 hover:text-ink-100",
              )}
            >
              {active && <Icon name="check" size={13} />}
              {s.label}
            </button>
          );
        })}
      </div>
      {lead.stage === "perdido" && lead.lost_reason && <p className="text-[0.8125rem] text-ink-400">Motivo: {lead.lost_reason}</p>}
      {lost && (
        <div className="grid gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3.5">
          <label className={label}>
            Por que não fechou? (opcional)
            <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={120} placeholder="Achou caro, já tem site, sem resposta…" className={fieldClass} autoFocus />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={pending} onClick={() => move("perdido", reason)} className={buttonClass("secondary", "sm")}>
              {pending ? "Salvando…" : "Marcar como perdido"}
            </button>
            <button type="button" onClick={() => setLost(false)} className="px-2 text-[0.8125rem] text-ink-300 hover:text-ink-50">
              Cancelar
            </button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="text-[0.8125rem] text-[#ff8f8f]">
          {error}
        </p>
      )}
    </fieldset>
  );
}

function Details({
  lead,
  newStage,
  board,
  origin,
  askLost,
  onClose,
  onBoard,
  onCreated,
}: {
  lead: CrmLead | null;
  newStage: CrmStage;
  board: CrmBoard;
  origin: string;
  askLost: boolean;
  onClose: () => void;
  onBoard: (b: CrmBoard) => void;
  onCreated: (id: string) => void;
}) {
  const ids = useId();
  const [form, setForm] = useState<LeadInput>(() => toInput(lead, newStage));
  const [initial, setInitial] = useState(() => JSON.stringify(toInput(lead, newStage)));
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, start] = useTransition();
  const set = <K extends keyof LeadInput>(k: K, v: LeadInput[K]) => {
    setSaved(false);
    setForm((f) => ({ ...f, [k]: v }));
  };
  const lack = missing(form);
  const dirty = JSON.stringify(form) !== initial;
  const wa = lead ? waUrl(lead.phone, waMessage(lead, origin)) : null;
  const sites = board.sites;
  const chargeHref = lead
    ? `/cobrancas?${new URLSearchParams({
        nova: "1",
        ...(lead.site_id ? { site: lead.site_id } : {}),
        nome: lead.name,
        ...(lead.phone ? { tel: lead.phone } : {}),
        ...(lead.expected_cents ? { valor: String(lead.expected_cents) } : {}),
      })}`
    : null;

  const save = () =>
    start(async () => {
      const r = await saveLeadAction(form);
      if (!r.ok) return setError(r.error);
      setError(null);
      onBoard(r.board);
      if (!lead && r.id) return onCreated(r.id);
      setInitial(JSON.stringify(form));
      setSaved(true);
    });
  const act = (fn: () => Promise<{ ok: true; board: CrmBoard } | { ok: false; error: string }>, close = false) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) return setError(r.error);
      onBoard(r.board);
      if (close) onClose();
    });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!lack) save();
      }}
      className="grid gap-5"
    >
      {lead && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm")}>
                <Icon name="whatsapp" size={15} />
                WhatsApp
              </a>
            )}
            {chargeHref && lead.stage !== "perdido" && (
              <Link href={chargeHref} className={buttonClass("secondary", "sm")}>
                Cobrar este cliente
              </Link>
            )}
            {lead.site_id &&
              (lead.site_published && lead.site_slug ? (
                <a href={`/sites/${lead.site_slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 px-2 text-[0.8125rem] text-ink-200 hover:text-ink-50">
                  <Icon name="site" size={15} />
                  Ver site no ar
                </a>
              ) : (
                <Link href={`/editor/${lead.site_id}`} className="inline-flex h-9 items-center gap-1.5 px-2 text-[0.8125rem] text-ink-200 hover:text-ink-50">
                  <Icon name="site" size={15} />
                  Abrir no editor
                </Link>
              ))}
          </div>
          <StagePicker lead={lead} askLost={askLost} onBoard={onBoard} />
          {lead.received_cents > 0 && (
            <p className="rounded-2xl border border-signal/20 bg-signal/[0.05] px-4 py-3 text-[0.875rem] text-ink-100">
              Recebido pelas cobranças do site: <strong data-money className="text-signal">{brl(lead.received_cents)}</strong>
            </p>
          )}
          <SalesTips lead={lead} today={board.today} origin={origin} />
        </>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className={cn(label, "sm:col-span-2")}>
          Cliente (empresa ou nome) *
          <input value={form.name} onChange={(e) => set("name", e.target.value)} maxLength={80} required placeholder="Barbearia Navalha" className={fieldClass} autoFocus={!lead} />
        </label>
        <label className={label}>
          Pessoa de contato
          <input value={form.contact} onChange={(e) => set("contact", e.target.value)} maxLength={80} placeholder="Carlos" className={fieldClass} />
        </label>
        <label className={label}>
          WhatsApp
          <input value={form.phone} onChange={(e) => set("phone", e.target.value)} type="tel" inputMode="tel" maxLength={20} placeholder="(11) 98888-7777" className={fieldClass} />
        </label>
        <label className={label}>
          Ramo
          <input value={form.niche} onChange={(e) => set("niche", e.target.value)} maxLength={40} list={`${ids}-ramos`} placeholder="Barbearias" className={fieldClass} />
          <datalist id={`${ids}-ramos`}>
            {prospectCategories.map((c) => (
              <option key={c.id} value={c.label} />
            ))}
          </datalist>
        </label>
        <label className={label}>
          Bairro ou cidade
          <input value={form.place} onChange={(e) => set("place", e.target.value)} maxLength={80} placeholder="Mooca, São Paulo" className={fieldClass} />
        </label>
        <label className={label}>
          Valor previsto (R$)
          <input value={form.expected} onChange={(e) => set("expected", e.target.value)} inputMode="decimal" maxLength={20} placeholder="1.200,00" className={fieldClass} />
        </label>
        <label className={label}>
          Site deste cliente
          <select value={form.site_id} onChange={(e) => set("site_id", e.target.value)} className={cn(fieldClass, "[color-scheme:dark]")}>
            <option value="">Nenhum</option>
            {sites.map((s) => {
              const taken = s.lead_id !== null && s.lead_id !== lead?.id;
              return (
                <option key={s.id} value={s.id} disabled={taken}>
                  {s.name}
                  {s.published ? " (no ar)" : ""}
                  {taken ? " · em outro cartão" : ""}
                </option>
              );
            })}
          </select>
        </label>
      </div>
      <p className="-mt-2 text-[0.75rem] leading-relaxed text-ink-400">
        Com um site ligado, o cartão avança sozinho: publicou o site → Proposta enviada; cobrança desse site paga no Asaas → Fechado.
      </p>
      <Toggle checked={form.priority} onChange={(v) => set("priority", v)} label="Prioritário" description="Fica no topo da coluna e no filtro Prioritários." onText="Sim" offText="Não" />

      {lead && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/[0.06] pt-4 text-[0.8125rem]">
          <span className="text-ink-400">
            Criado em {dateBr(lead.created_at.slice(0, 10))}
            {lead.origin === "site" ? " junto com o site" : ""}
          </span>
          <button type="button" disabled={pending} onClick={() => act(() => archiveLeadAction(lead.id, !lead.archived), !lead.archived)} className="inline-flex items-center gap-1.5 text-ink-300 hover:text-ink-50">
            <Icon name="archive" size={14} />
            {lead.archived ? "Tirar do arquivo" : "Arquivar"}
          </button>
          {confirmDelete ? (
            <span className="inline-flex items-center gap-2">
              <span className="text-ink-200">Apagar o cartão e o histórico?</span>
              <button type="button" disabled={pending} onClick={() => act(() => deleteLeadAction(lead.id), true)} className="font-medium text-[#ff8f8f] hover:underline">
                Apagar
              </button>
              <button type="button" onClick={() => setConfirmDelete(false)} className="text-ink-300 hover:text-ink-50">
                Cancelar
              </button>
            </span>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-1.5 text-ink-300 hover:text-[#ff8f8f]">
              <Icon name="trash" size={14} />
              Apagar
            </button>
          )}
        </div>
      )}

      {/* rodapé preso embaixo, só nesta aba (onde a ação principal faz sentido) */}
      <div className="sticky -bottom-5 z-10 -mx-5 -mb-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] bg-[#0b0e0c] px-5 py-4 md:-bottom-6 md:-mx-7 md:-mb-6 md:px-7">
        <p className="min-w-0 text-[0.8125rem]" aria-live="polite">
          {error ? (
            <span role="alert" className="text-[#ff8f8f]">
              {error}
            </span>
          ) : lack ? (
            <span className="text-ink-300">Falta: {lack}</span>
          ) : saved && !dirty ? (
            <span className="text-signal">Salvo</span>
          ) : null}
        </p>
        <button type="submit" disabled={!!lack || pending || (!!lead && !dirty)} className={buttonClass("primary", "sm", "disabled:pointer-events-none disabled:opacity-45")}>
          {pending ? "Salvando…" : lead ? "Salvar alterações" : "Criar cartão"}
        </button>
      </div>
    </form>
  );
}

/* ── Tarefas ──────────────────────────────────────────────────────────── */

function Tasks({ lead, today, detail, onDetail, onBoard }: { lead: CrmLead; today: string; detail: CrmDetail | null; onDetail: (d: CrmDetail) => void; onBoard: (b: CrmBoard) => void }) {
  const ids = useId();
  const [title, setTitle] = useState("");
  const [due, setDue] = useState<string>(addDays(today, 1));
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const quick = [
    { label: "Hoje", value: today },
    { label: "Amanhã", value: addDays(today, 1) },
    { label: "Em 3 dias", value: addDays(today, 3) },
    { label: "Em 1 semana", value: addDays(today, 7) },
    { label: "Sem data", value: "" },
  ];
  const run = (fn: () => ReturnType<typeof addTaskAction>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) return setError(r.error);
      setError(null);
      onDetail(r.detail);
      onBoard(r.board);
      after?.();
    });

  return (
    <div className="grid gap-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (title.trim()) run(() => addTaskAction(lead.id, title, due), () => setTitle(""));
        }}
        className="grid gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4"
      >
        <label className={label}>
          Nova tarefa
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="Ligar para mostrar o site" className={fieldClass} />
        </label>
        <div className="grid gap-2">
          <p id={`${ids}-quando`} className="text-[0.8125rem] text-ink-300">
            Quando {due ? <span className="text-ink-100">· {dateBr(due)}</span> : null}
          </p>
          <div role="group" aria-labelledby={`${ids}-quando`} className="flex flex-wrap items-center gap-1.5">
            {quick.map((q) => (
              <button
                key={q.label}
                type="button"
                aria-pressed={due === q.value}
                onClick={() => setDue(q.value)}
                className={cn(
                  "h-8 rounded-full border px-3 text-[0.75rem] transition-colors",
                  due === q.value ? "border-white/30 bg-white/[0.1] text-ink-50" : "border-white/10 text-ink-300 hover:text-ink-100",
                )}
              >
                {q.label}
              </button>
            ))}
            <label className="inline-flex items-center gap-1.5 text-[0.75rem] text-ink-300">
              <span>Outra data</span>
              <input type="date" value={due} min="2020-01-01" onChange={(e) => setDue(e.target.value)} className="h-8 rounded-lg border border-white/10 bg-void/60 px-2 text-[0.75rem] text-ink-100 [color-scheme:dark]" />
            </label>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3">
          <p className="text-[0.75rem] text-ink-400">Atrasadas aparecem em vermelho no cartão e no Painel.</p>
          <button type="submit" disabled={!title.trim() || pending} className={buttonClass("primary", "sm", "disabled:pointer-events-none disabled:opacity-45")}>
            {pending ? "…" : "Adicionar"}
          </button>
        </div>
      </form>
      {error && (
        <p role="alert" className="text-[0.8125rem] text-[#ff8f8f]">
          {error}
        </p>
      )}
      {!detail ? (
        <p className="text-[0.875rem] text-ink-400">Carregando…</p>
      ) : detail.tasks.length === 0 ? (
        <p className="text-[0.875rem] text-ink-400">Nenhuma tarefa. Anote o próximo passo com uma data para não esquecer.</p>
      ) : (
        <ul className={LIST}>
          {detail.tasks.map((t) => {
            const late = !t.done && !!t.due_on && t.due_on < today;
            return (
              <li key={t.id} className={cn(ROW, "flex items-center gap-3", t.done && "opacity-70")}>
                <input
                  type="checkbox"
                  checked={t.done}
                  disabled={pending}
                  onChange={(e) => run(() => taskDoneAction(t.id, lead.id, e.target.checked))}
                  aria-label={`Concluída: ${t.title}`}
                  className="size-[18px] shrink-0 accent-[#2dff85]"
                />
                <div className="min-w-0 flex-1">
                  <p className={cn("text-[0.9375rem]", t.done ? "text-ink-400 line-through" : "text-ink-50")}>{t.title}</p>
                  {t.due_on && (
                    <p className={cn("text-[0.75rem]", late ? "text-[#ff8f8f]" : "text-ink-400")}>
                      {late ? "atrasada · " : ""}
                      {dueText(t.due_on, today)} ({dateBr(t.due_on)})
                    </p>
                  )}
                </div>
                {t.due_on && !t.done && (
                  <button
                    type="button"
                    onClick={() => downloadIcs(`${slug(t.title)}.ics`, taskIcs({ id: t.id, title: t.title, due: t.due_on!, lead: lead.name, stamp: stamp() }))}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 px-2.5 text-[0.75rem] text-ink-200 hover:text-ink-50"
                    title="Baixa um lembrete para a agenda do celular (alarme às 9h)"
                  >
                    <Icon name="calendar" size={13} />
                    Agenda
                  </button>
                )}
                <button type="button" disabled={pending} onClick={() => run(() => deleteTaskAction(t.id, lead.id))} aria-label={`Apagar tarefa: ${t.title}`} className="grid size-8 place-items-center rounded-lg text-ink-400 hover:text-[#ff8f8f]">
                  <Icon name="trash" size={15} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ── Notas ────────────────────────────────────────────────────────────── */

function Notes({ lead, detail, onDetail, onBoard }: { lead: CrmLead; detail: CrmDetail | null; onDetail: (d: CrmDetail) => void; onBoard: (b: CrmBoard) => void }) {
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = (fn: () => ReturnType<typeof addNoteAction>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) return setError(r.error);
      setError(null);
      onDetail(r.detail);
      onBoard(r.board);
      after?.();
    });
  return (
    <div className="grid gap-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (body.trim()) run(() => addNoteAction(lead.id, body), () => setBody(""));
        }}
        className="grid gap-3"
      >
        <label className={label}>
          Nova nota
          <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} rows={3} placeholder="O que combinaram, preferências, quanto pode pagar…" className={cn(fieldClass, "h-auto resize-y py-3 leading-relaxed")} />
        </label>
        <div className="flex items-center justify-between gap-3">
          <span className="text-[0.75rem] text-ink-400 tabular-nums">{body.length}/2000</span>
          <button type="submit" disabled={!body.trim() || pending} className={buttonClass("primary", "sm", "disabled:pointer-events-none disabled:opacity-45")}>
            {pending ? "…" : "Salvar nota"}
          </button>
        </div>
      </form>
      {error && (
        <p role="alert" className="text-[0.8125rem] text-[#ff8f8f]">
          {error}
        </p>
      )}
      {!detail ? (
        <p className="text-[0.875rem] text-ink-400">Carregando…</p>
      ) : detail.notes.length === 0 ? (
        <p className="text-[0.875rem] text-ink-400">Nenhuma nota ainda.</p>
      ) : (
        <ul className="grid gap-3">
          {detail.notes.map((n) => (
            <li key={n.id} className="row-3d rounded-2xl px-4 py-3">
              <p className="text-[0.9375rem] leading-relaxed whitespace-pre-wrap text-ink-100">{n.body}</p>
              <div className="mt-2 flex items-center justify-between gap-3">
                <time dateTime={n.created_at} className="text-[0.75rem] text-ink-400">
                  {dateTimeBr(n.created_at)}
                </time>
                <button type="button" disabled={pending} onClick={() => run(() => deleteNoteAction(n.id, lead.id))} className="text-[0.75rem] text-ink-400 hover:text-[#ff8f8f]">
                  Apagar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ── Histórico ────────────────────────────────────────────────────────── */

function History({ detail }: { detail: CrmDetail | null }) {
  if (!detail) return <p className="text-[0.875rem] text-ink-400">Carregando…</p>;
  if (!detail.events.length) return <p className="text-[0.875rem] text-ink-400">Nada registrado ainda.</p>;
  return (
    <ol className="relative grid gap-4 border-l border-white/[0.08] pl-5">
      {detail.events.map((e) => {
        const good = e.kind === "charge_paid" || (e.kind === "stage" && e.data.to === "fechado");
        return (
          <li key={e.id} className="relative">
            <span aria-hidden="true" className={cn("absolute top-1.5 -left-[25px] size-2.5 rounded-full border-2 border-[#0b0e0c]", good ? "bg-signal" : e.data.auto ? "bg-[#9db8f7]" : "bg-ink-400")} />
            <p data-money={e.kind === "charge_paid" || e.kind === "charge_refunded" ? "" : undefined} className="text-[0.875rem] text-ink-100">
              {eventText(e)}
            </p>
            <time dateTime={e.created_at} className="text-[0.75rem] text-ink-400">
              {dateTimeBr(e.created_at)}
            </time>
          </li>
        );
      })}
    </ol>
  );
}
