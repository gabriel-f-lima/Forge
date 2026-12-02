"use client";

import { useMemo, useState, useTransition } from "react";
import { buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { brl, dateBr } from "@/features/payments/format";
import { cn } from "@/lib/utils/cn";
import { importSitesAction, moveLeadAction } from "./actions";
import { BOARD_STAGES, dueText, matches, nicheLabel, OPEN_STAGES, stageInfo, STAGES } from "./format";
import { Icon } from "./icons";
import { LeadCard, TaskChip } from "./LeadCard";
import { LeadSheet } from "./LeadSheet";
import type { CrmBoard, CrmLead, CrmStage } from "./types";

type Filter = "andamento" | "prioritarios" | "atrasadas" | "perdidos" | "arquivados";
type View = "quadro" | "lista";
type SheetState = null | { mode: "new"; stage: CrmStage } | { mode: "lead"; id: string; askLost?: boolean };

function Stat({ label, value, hint, tone, money = false }: { label: string; value: string; hint: string; tone?: "ok" | "late"; money?: boolean }) {
  return (
    <div className="card-glass relative flex min-w-0 flex-col gap-1.5 overflow-hidden rounded-[22px] p-4 md:p-5">
      {tone === "late" && <span aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-danger/70 to-transparent" />}
      {tone === "ok" && <span aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-signal/70 to-transparent" />}
      <p className="text-[0.75rem] text-ink-300 md:text-[0.8125rem]">{label}</p>
      <p data-money={money ? "" : undefined} className={cn("font-headline text-[1.375rem] whitespace-nowrap tabular-nums md:text-[1.75rem]", tone === "late" ? "text-[#ff8f8f]" : "text-ink-50")}>
        {value}
      </p>
      <p className="text-[0.75rem] leading-snug text-ink-400 md:text-[0.8125rem]">{hint}</p>
    </div>
  );
}

export function FunnelBoard({ initial, origin, openNew = false, openId = null }: { initial: CrmBoard; origin: string; openNew?: boolean; openId?: string | null }) {
  const [board, setBoard] = useState(initial);
  const [filter, setFilter] = useState<Filter>("andamento");
  const [view, setView] = useState<View>("quadro");
  const [query, setQuery] = useState("");
  const [sheet, setSheet] = useState<SheetState>(() =>
    openId && initial.leads.some((l) => l.id === openId) ? { mode: "lead", id: openId } : openNew ? { mode: "new", stage: "contato" } : null,
  );
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<CrmStage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const today = board.today;

  const active = useMemo(() => board.leads.filter((l) => !l.archived), [board.leads]);
  const stats = useMemo(() => {
    const open = active.filter((l) => OPEN_STAGES.includes(l.stage));
    const won = active.filter((l) => l.stage === "fechado");
    const lost = active.filter((l) => l.stage === "perdido");
    const decided = won.length + lost.length;
    return {
      openCount: open.length,
      openCents: open.reduce((s, l) => s + (l.expected_cents ?? 0), 0),
      wonCount: won.length,
      wonCents: won.reduce((s, l) => s + l.received_cents, 0),
      rate: decided ? Math.round((won.length / decided) * 100) : null,
      decided,
      late: active.reduce((s, l) => s + l.late_tasks, 0),
      dueToday: active.filter((l) => l.next_due === today && l.late_tasks === 0).length,
    };
  }, [active, today]);
  const counts = {
    perdidos: active.filter((l) => l.stage === "perdido").length,
    arquivados: board.leads.length - active.length,
  };
  const sitesWithout = board.sites.filter((s) => !s.lead_id).length;

  const visible = useMemo(() => {
    let list: CrmLead[];
    if (filter === "arquivados") list = board.leads.filter((l) => l.archived);
    else if (filter === "perdidos") list = active.filter((l) => l.stage === "perdido");
    else if (filter === "prioritarios") list = active.filter((l) => l.priority && l.stage !== "perdido");
    else if (filter === "atrasadas") list = active.filter((l) => l.late_tasks > 0);
    else list = active.filter((l) => l.stage !== "perdido");
    return list.filter((l) => matches(l, query));
  }, [board.leads, active, filter, query]);
  const listOnly = filter === "perdidos" || filter === "arquivados" || filter === "atrasadas";
  const showBoard = view === "quadro" && !listOnly;

  const current = sheet?.mode === "lead" ? (board.leads.find((l) => l.id === sheet.id) ?? null) : null;

  const move = (id: string, stage: CrmStage) => {
    const lead = board.leads.find((l) => l.id === id);
    if (!lead || lead.stage === stage) return;
    if (stage === "perdido") return setSheet({ mode: "lead", id, askLost: true });
    const before = board;
    setBoard((b) => ({ ...b, leads: b.leads.map((l) => (l.id === id ? { ...l, stage, stage_changed_at: new Date().toISOString() } : l)) }));
    start(async () => {
      const r = await moveLeadAction(id, stage);
      if (!r.ok) {
        setBoard(before);
        return setError(r.error);
      }
      setError(null);
      setBoard(r.board);
    });
  };

  const importSites = () =>
    start(async () => {
      const r = await importSitesAction();
      if (!r.ok) return setError(r.error);
      setError(null);
      setBoard(r.board);
      setNotice(r.count ? `${r.count} ${r.count === 1 ? "site entrou" : "sites entraram"} no funil.` : "Todos os seus sites já estão no funil.");
    });

  const FILTERS: { id: Filter; label: string; count?: number }[] = [
    { id: "andamento", label: "Em andamento" },
    { id: "prioritarios", label: "Prioritários" },
    { id: "atrasadas", label: "Tarefa atrasada", count: active.filter((l) => l.late_tasks > 0).length },
    { id: "perdidos", label: "Perdidos", count: counts.perdidos },
    { id: "arquivados", label: "Arquivados", count: counts.arquivados },
  ];

  return (
    <div className="grid min-w-0 grid-cols-1 gap-5 md:gap-6">
      <section aria-label="Resumo do funil" className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <Stat label="Em aberto (previsto)" value={brl(stats.openCents)} hint={stats.openCount === 1 ? "1 cliente em andamento" : `${stats.openCount} clientes em andamento`} money />
        <Stat label="Recebido dos fechados" value={brl(stats.wonCents)} hint={stats.wonCount === 1 ? "1 cliente fechado" : `${stats.wonCount} clientes fechados`} tone={stats.wonCents > 0 ? "ok" : undefined} money />
        <Stat
          label="Taxa de fechamento"
          value={stats.rate === null ? "—" : `${stats.rate}%`}
          hint={stats.rate === null ? "aparece quando fechar ou perder o 1º" : `de ${stats.decided} ${stats.decided === 1 ? "decidido" : "decididos"} (fechados ou perdidos)`}
        />
        <Stat
          label="Tarefas atrasadas"
          value={String(stats.late)}
          hint={stats.dueToday ? `${stats.dueToday} ${stats.dueToday === 1 ? "cliente tem tarefa" : "clientes têm tarefa"} para hoje` : stats.late ? "abra o cartão e resolva" : "nada atrasado"}
          tone={stats.late > 0 ? "late" : undefined}
        />
      </section>

      <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label="Filtro" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-0.5">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[0.8125rem] transition-colors",
                filter === f.id ? "bg-white/[0.1] text-ink-50" : "text-ink-300 hover:bg-white/[0.05] hover:text-ink-100",
              )}
            >
              {f.label}
              {!!f.count && (
                <span className={cn("rounded-full px-1.5 text-[0.6875rem] tabular-nums", f.id === "atrasadas" ? "bg-danger/15 text-[#ff8f8f]" : "bg-white/[0.08] text-ink-200")}>{f.count}</span>
              )}
            </button>
          ))}
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <label className="relative min-w-0 flex-1 lg:w-60 lg:flex-none">
            <span className="sr-only">Buscar cliente</span>
            <Icon name="search" size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar cliente"
              className="h-10 w-full rounded-xl border border-white/10 bg-void/60 pr-3 pl-9 text-[0.875rem] text-ink-50 outline-none placeholder:text-ink-400 focus:border-signal/60"
            />
          </label>
          {!listOnly && (
            <div role="group" aria-label="Ver como" className="flex shrink-0 rounded-xl border border-white/10 p-0.5">
              {(["quadro", "lista"] as View[]).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={view === v}
                  onClick={() => setView(v)}
                  className={cn("grid h-8 w-9 place-items-center rounded-[10px] transition-colors", view === v ? "bg-white/[0.1] text-ink-50" : "text-ink-400 hover:text-ink-100")}
                >
                  <Icon name={v === "quadro" ? "board" : "list"} size={16} />
                  <span className="sr-only">{v === "quadro" ? "Quadro" : "Lista"}</span>
                </button>
              ))}
            </div>
          )}
          <button type="button" onClick={() => setSheet({ mode: "new", stage: "contato" })} className={buttonClass("primary", "sm", "shrink-0")}>
            <Icon name="plus" size={15} />
            Novo cliente
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-2xl border border-danger/30 bg-danger/5 px-4 py-3 text-[0.875rem] text-[#ffb3b3]">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-2xl border border-signal/25 bg-signal/[0.05] px-4 py-3 text-[0.875rem] text-ink-100">
          {notice}
        </p>
      )}

      {board.leads.length === 0 ? (
        <div className="card-glass rounded-[24px] p-6 md:p-10">
          <EmptyState
            icon="funil"
            title="Seu funil está vazio"
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => setSheet({ mode: "new", stage: "contato" })} className={buttonClass("primary", "sm")}>
                  Novo cliente
                </button>
                {sitesWithout > 0 && (
                  <button type="button" disabled={pending} onClick={importSites} className={buttonClass("secondary", "sm")}>
                    {pending ? "Trazendo…" : `Trazer ${sitesWithout === 1 ? "meu site" : `meus ${sitesWithout} sites`}`}
                  </button>
                )}
              </div>
            }
          >
            Um cartão para cada cliente, do primeiro contato ao pagamento. Daqui pra frente, criar um site já cria o cartão; publicar e receber pelo Asaas fazem ele avançar sozinho.
          </EmptyState>
        </div>
      ) : (
        <>
          {sitesWithout > 0 && filter === "andamento" && (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8125rem] text-ink-300">
              {sitesWithout === 1 ? "1 site seu ainda não tem cartão." : `${sitesWithout} sites seus ainda não têm cartão.`}
              <button type="button" disabled={pending} onClick={importSites} className="text-signal underline-offset-2 hover:underline">
                Trazer para o funil
              </button>
            </p>
          )}
          {showBoard ? (
            <Board
              leads={visible}
              today={today}
              origin={origin}
              dragging={dragging}
              over={over}
              setDragging={setDragging}
              setOver={setOver}
              onOpen={(id) => setSheet({ mode: "lead", id })}
              onNew={(stage) => setSheet({ mode: "new", stage })}
              onMove={move}
            />
          ) : (
            <LeadList leads={visible} today={today} onOpen={(id) => setSheet({ mode: "lead", id })} empty={query ? "Nenhum cliente com essa busca." : filter === "arquivados" ? "Nada arquivado." : filter === "perdidos" ? "Nenhum cliente perdido." : filter === "atrasadas" ? "Nenhuma tarefa atrasada." : "Nenhum cliente aqui."} />
          )}
        </>
      )}

      <LeadSheet
        open={sheet !== null && (sheet.mode === "new" || current !== null)}
        lead={current}
        newStage={sheet?.mode === "new" ? sheet.stage : "contato"}
        board={board}
        origin={origin}
        askLost={sheet?.mode === "lead" && !!sheet.askLost}
        onClose={() => {
          setSheet(null);
          // tira ?novo=1 / ?c=… do endereço: recarregar não reabre, e o Ctrl/⌘+K abre de novo
          if (window.location.search) window.history.replaceState(null, "", window.location.pathname);
        }}
        onBoard={setBoard}
        onCreated={(id) => setSheet({ mode: "lead", id })}
      />
    </div>
  );
}

function Board({
  leads,
  today,
  origin,
  dragging,
  over,
  setDragging,
  setOver,
  onOpen,
  onNew,
  onMove,
}: {
  leads: CrmLead[];
  today: string;
  origin: string;
  dragging: string | null;
  over: CrmStage | null;
  setDragging: (id: string | null) => void;
  setOver: (s: CrmStage | null) => void;
  onOpen: (id: string) => void;
  onNew: (stage: CrmStage) => void;
  onMove: (id: string, stage: CrmStage) => void;
}) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-3">
      {/* celular e telas médias: atalhos para cada coluna (o quadro rola para o lado) */}
      <nav aria-label="Etapas" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 xl:hidden">
        {BOARD_STAGES.map((id) => (
          <a key={id} href={`#etapa-${id}`} className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-white/10 px-3 text-[0.75rem] text-ink-200">
            {stageInfo(id).label}
            <span className="tabular-nums text-ink-400">{leads.filter((l) => l.stage === id).length}</span>
          </a>
        ))}
      </nav>
      <div className="-mx-(--gutter) min-w-0 snap-x snap-mandatory overflow-x-auto scroll-px-(--gutter) px-(--gutter) pb-2 xl:mx-0 xl:snap-none xl:overflow-visible xl:px-0">
        <div className="grid w-max grid-flow-col auto-cols-[min(300px,calc(100vw-4rem))] gap-3 xl:w-full xl:grid-flow-row xl:grid-cols-4 xl:auto-cols-auto">
          {BOARD_STAGES.map((id) => {
            const s = stageInfo(id);
            const items = leads.filter((l) => l.stage === id);
            const total = items.reduce((sum, l) => sum + (id === "fechado" ? l.received_cents || l.expected_cents || 0 : l.expected_cents ?? 0), 0);
            const isOver = over === id && dragging !== null;
            return (
              <section
                key={id}
                id={`etapa-${id}`}
                aria-label={`${s.label}: ${items.length} ${items.length === 1 ? "cliente" : "clientes"}`}
                onDragOver={(e) => {
                  if (!dragging) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (over !== id) setOver(id);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const lead = e.dataTransfer.getData("text/plain") || dragging;
                  setOver(null);
                  setDragging(null);
                  if (lead) onMove(lead, id);
                }}
                className={cn(
                  "flex min-h-[18rem] min-w-0 snap-start flex-col gap-2.5 rounded-[22px] border p-2.5 transition-colors",
                  s.tone === "won" ? "border-signal/15 bg-signal/[0.025]" : "border-white/[0.06] bg-white/[0.015]",
                  isOver && "border-signal/50 bg-signal/[0.06]",
                )}
              >
                <header className="flex items-start justify-between gap-2 px-1.5 pt-1">
                  <div className="min-w-0">
                    <h3 className="flex items-center gap-2 text-[0.875rem] font-semibold text-ink-50">
                      <span aria-hidden="true" className={cn("size-2 rounded-full", s.tone === "won" ? "bg-signal" : "bg-ink-300")} />
                      {s.label}
                      <span className="text-[0.75rem] font-normal tabular-nums text-ink-400">{items.length}</span>
                    </h3>
                    <p className="mt-0.5 text-[0.75rem] text-ink-400">
                      {total > 0 ? (
                        <>
                          <span data-money>{brl(total)}</span> {id === "fechado" ? "recebido" : "previsto"}
                        </>
                      ) : (
                        "sem valor"
                      )}
                    </p>
                  </div>
                  {id !== "fechado" && (
                    <button type="button" onClick={() => onNew(id)} aria-label={`Novo cliente em ${s.label}`} className="grid size-8 shrink-0 place-items-center rounded-lg text-ink-300 transition-colors hover:bg-white/[0.06] hover:text-ink-50">
                      <Icon name="plus" size={16} />
                    </button>
                  )}
                </header>
                {items.length === 0 ? (
                  <p className="m-1 grid flex-1 place-items-center rounded-2xl border border-dashed border-white/10 px-4 py-6 text-center text-[0.8125rem] leading-relaxed text-ink-400">{s.hint}</p>
                ) : (
                  <div className="grid min-w-0 grid-cols-1 gap-2">
                    {items.map((l) => (
                      <LeadCard
                        key={l.id}
                        lead={l}
                        today={today}
                        origin={origin}
                        onOpen={() => onOpen(l.id)}
                        onMove={(stage) => onMove(l.id, stage)}
                        dragging={dragging === l.id}
                        onDragStart={() => setDragging(l.id)}
                        onDragEnd={() => {
                          setDragging(null);
                          setOver(null);
                        }}
                      />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function LeadList({ leads, today, onOpen, empty }: { leads: CrmLead[]; today: string; onOpen: (id: string) => void; empty: string }) {
  const order = (s: CrmStage) => STAGES.findIndex((x) => x.id === s);
  const sorted = [...leads].sort((a, b) => order(a.stage) - order(b.stage) || Number(b.priority) - Number(a.priority));
  if (!sorted.length) return <p className="card-glass rounded-[22px] px-5 py-8 text-center text-[0.875rem] text-ink-400">{empty}</p>;
  return (
    <ul className="card-glass grid rounded-[22px] px-4 md:px-5">
      {sorted.map((l) => {
        const s = stageInfo(l.stage);
        const value = l.stage === "fechado" ? l.received_cents || l.expected_cents : l.expected_cents;
        return (
          <li key={l.id} className="border-t border-white/[0.06] first:border-t-0">
            <button type="button" onClick={() => onOpen(l.id)} className="grid w-full gap-1.5 py-3.5 text-left md:grid-cols-[minmax(0,1.6fr)_10rem_8rem_minmax(0,1fr)] md:items-center md:gap-4">
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 text-[0.9375rem] font-medium text-ink-50">
                  {l.priority && <Icon name="star" size={13} filled className="text-warn" />}
                  <span className="truncate">{l.name}</span>
                </span>
                <span className="block truncate text-[0.8125rem] text-ink-400">{[l.contact, nicheLabel(l.niche), l.place].filter(Boolean).join(" · ") || "sem detalhes"}</span>
              </span>
              <span>
                <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[0.6875rem] font-medium", s.tone === "won" ? "bg-signal/12 text-signal" : "bg-white/[0.06] text-ink-300")}>{s.label}</span>
                {l.lost_reason && <span className="ml-1.5 text-[0.75rem] text-ink-400">{l.lost_reason}</span>}
              </span>
              <span data-money className="text-[0.875rem] tabular-nums text-ink-100">
                {value ? brl(value) : "—"}
              </span>
              <span className="flex flex-wrap items-center gap-1.5 text-[0.75rem] text-ink-400">
                <TaskChip lead={l} today={today} />
                {!l.open_tasks && <span>desde {dateBr(l.stage_changed_at.slice(0, 10))}</span>}
                {l.next_due && l.late_tasks === 0 && l.open_tasks > 0 && <span className="sr-only">próxima tarefa {dueText(l.next_due, today)}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
