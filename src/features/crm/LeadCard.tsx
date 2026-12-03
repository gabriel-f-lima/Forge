"use client";

import { brl } from "@/features/payments/format";
import { cn } from "@/lib/utils/cn";
import { daysInStage, dueText, nicheLabel, STAGES, waMessage, waUrl } from "./format";
import { Icon } from "./icons";
import type { CrmLead, CrmStage } from "./types";

/** Chip pequeno do cartão. Vermelho só para tarefa atrasada. */
function Chip({ tone = "off", children }: { tone?: "off" | "ok" | "late"; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.6875rem] font-medium whitespace-nowrap",
        tone === "ok" ? "bg-signal/12 text-signal" : tone === "late" ? "bg-danger/15 text-[#ff8f8f]" : "bg-white/[0.06] text-ink-300",
      )}
    >
      {children}
    </span>
  );
}

/** O que o cartão mostra sobre tarefas: atrasada (vermelho), próxima data ou nada. */
export function TaskChip({ lead, today }: { lead: CrmLead; today: string }) {
  if (lead.late_tasks > 0)
    return (
      <Chip tone="late">
        <Icon name="task" size={12} />
        {lead.late_tasks === 1 ? "1 tarefa atrasada" : `${lead.late_tasks} tarefas atrasadas`}
      </Chip>
    );
  if (lead.open_tasks > 0)
    return (
      <Chip>
        <Icon name="task" size={12} />
        {lead.next_due ? `tarefa ${dueText(lead.next_due, today)}` : lead.open_tasks === 1 ? "1 tarefa" : `${lead.open_tasks} tarefas`}
      </Chip>
    );
  return null;
}

export function LeadCard({
  lead,
  today,
  origin,
  onOpen,
  onMove,
  dragging,
  onDragStart,
  onDragEnd,
}: {
  lead: CrmLead;
  today: string;
  origin: string;
  onOpen: () => void;
  onMove: (stage: CrmStage) => void;
  dragging: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
}) {
  const won = lead.stage === "fechado";
  const value = won ? lead.received_cents || lead.expected_cents : lead.expected_cents;
  const stale = !won && lead.stage !== "perdido" ? daysInStage(lead.stage_changed_at, today) : 0;
  const wa = waUrl(lead.phone, waMessage(lead, origin));
  const sub = [lead.contact, nicheLabel(lead.niche), lead.place].filter(Boolean).join(" · ");

  return (
    <article
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", lead.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      data-lead={lead.id}
      className={cn(
        "group relative grid min-w-0 grid-cols-1 gap-2.5 rounded-2xl border bg-[#0f1311] p-3.5 transition-[border-color,opacity,transform] hover:border-white/20",
        won ? "border-signal/25" : "border-white/[0.08]",
        dragging && "opacity-40",
      )}
    >
      <button type="button" onClick={onOpen} className="absolute inset-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-signal" aria-label={`Abrir ${lead.name}`} />
      <div className="pointer-events-none flex min-w-0 items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[0.9375rem] leading-snug font-medium text-ink-50">
            {lead.priority && (
              <span className="text-warn" title="Prioritário">
                <Icon name="star" size={14} filled />
                <span className="sr-only">Prioritário:</span>
              </span>
            )}
            <span className="line-clamp-2 min-w-0 break-words">{lead.name}</span>
          </p>
          {sub && <p className="mt-0.5 truncate text-[0.8125rem] text-ink-400">{sub}</p>}
        </div>
        {value !== null && value > 0 && (
          <p data-money className={cn("shrink-0 text-[0.8125rem] font-semibold tabular-nums", won ? "text-signal" : "text-ink-100")}>
            {brl(value)}
          </p>
        )}
      </div>

      {(lead.site_id || lead.open_tasks > 0 || lead.notes > 0 || stale >= 7) && (
        <div className="pointer-events-none flex flex-wrap items-center gap-1.5">
          {lead.site_id && (
            <Chip tone={lead.site_published ? "ok" : "off"}>
              <Icon name="site" size={12} />
              {lead.site_published ? "site no ar" : "site em rascunho"}
            </Chip>
          )}
          <TaskChip lead={lead} today={today} />
          {lead.notes > 0 && (
            <Chip>
              <Icon name="note" size={12} />
              {lead.notes}
              <span className="sr-only">{lead.notes === 1 ? "nota" : "notas"}</span>
            </Chip>
          )}
          {stale >= 7 && <span className="text-[0.6875rem] text-ink-400">parado há {stale} dias</span>}
        </div>
      )}

      <div className="relative z-10 flex items-center justify-between gap-2 pt-0.5">
        <label className="sr-only" htmlFor={`mover-${lead.id}`}>
          Mover {lead.name} para
        </label>
        <select
          id={`mover-${lead.id}`}
          value={lead.stage}
          onChange={(e) => onMove(e.target.value as CrmStage)}
          className="h-8 min-w-0 flex-1 rounded-lg border border-white/10 bg-void/60 px-2 text-[0.75rem] text-ink-200 outline-none hover:border-white/20 focus:border-signal/60"
        >
          {STAGES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.id === lead.stage ? s.label : `Mover para ${s.label}`}
            </option>
          ))}
        </select>
        {wa && (
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`WhatsApp de ${lead.name}`}
            title="Abrir conversa no WhatsApp com a mensagem pronta"
            className="grid size-8 shrink-0 place-items-center rounded-lg border border-white/10 text-ink-200 transition-colors hover:border-signal/40 hover:text-signal"
          >
            <Icon name="whatsapp" size={16} />
          </a>
        )}
      </div>
    </article>
  );
}
