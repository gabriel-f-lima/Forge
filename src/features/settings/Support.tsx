"use client";

import { useState, useTransition } from "react";
import { Select } from "@/components/ui/Select";
import { buttonClass } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";
import { closeTicketAction, openTicketAction } from "./actions";
import { browserSummary, whenFull } from "./format";
import { TOPIC_LABEL, type Ticket, type TicketTopic } from "./types";
import { Notice } from "./ui";

const TOPICS = Object.entries(TOPIC_LABEL).map(([value, label]) => ({ value: value as TicketTopic, label }));

/** Caminho da tela de onde a pessoa veio (do próprio site), sem parâmetros. */
function previousPage(from: string | null): string | null {
  if (from && from.startsWith("/") && !from.startsWith("//")) return from.split(/[?#]/)[0].slice(0, 200);
  try {
    const ref = new URL(document.referrer);
    if (ref.origin === window.location.origin && !ref.pathname.startsWith("/configuracoes/suporte")) return ref.pathname.slice(0, 200);
  } catch {
    // sem página anterior
  }
  return null;
}

/** Formulário de suporte: assunto, mensagem e, se a pessoa deixar, a tela e o navegador. */
export function SupportForm({ from }: { from: string | null }) {
  const [topic, setTopic] = useState<TicketTopic | "">("");
  const [message, setMessage] = useState("");
  const [attach, setAttach] = useState(true);
  const [context, setContext] = useState<{ page: string | null; browser: string } | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  // o que vai junto aparece antes de enviar (lido do navegador só quando a pessoa abre o detalhe ou envia)
  const read = () => {
    const c = { page: previousPage(from), browser: browserSummary(navigator.userAgent, window.screen.width, window.screen.height, navigator.language) };
    setContext(c);
    return c;
  };

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const c = attach ? (context ?? read()) : null;
        start(async () => {
          const r = await openTicketAction({ topic, message, page: c?.page ?? null, browser: c?.browser ?? null });
          setMsg(r.ok ? { ok: true, text: r.message ?? "Recebemos." } : { ok: false, text: r.error });
          if (r.ok) {
            setMessage("");
            setTopic("");
          }
        });
      }}
    >
      <div className="grid gap-2">
        <label htmlFor="suporte-assunto" className="text-[0.875rem] font-medium text-ink-100">
          Assunto
        </label>
        <Select<TicketTopic | ""> id="suporte-assunto" value={topic} onChange={setTopic} options={TOPICS} placeholder="Escolha o assunto" />
      </div>
      <div className="grid gap-2">
        <label htmlFor="suporte-mensagem" className="text-[0.875rem] font-medium text-ink-100">
          Mensagem
        </label>
        <textarea
          id="suporte-mensagem"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={5}
          maxLength={4000}
          placeholder="Conte o que aconteceu ou o que você precisa. Se for um erro, diga o que você clicou antes."
          className="w-full rounded-xl border border-white/12 bg-void/60 px-3.5 py-3 text-[0.9375rem] leading-relaxed text-ink-50 outline-none transition-colors placeholder:text-ink-500 focus:border-signal/70"
        />
        <p className="text-right text-[0.75rem] text-ink-500 tabular-nums">{message.length}/4000</p>
      </div>
      <div className="grid gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
        <label className="flex items-start gap-3 text-[0.875rem] text-ink-100">
          <input type="checkbox" checked={attach} onChange={(e) => setAttach(e.target.checked)} className="mt-0.5 size-4 accent-[var(--color-signal)]" />
          <span>
            Anexar a tela em que eu estava e o navegador
            <span className="mt-0.5 block text-[0.8125rem] text-ink-400">Ajuda a achar o problema mais rápido. Não vai senha, e-mail nem dados dos seus clientes.</span>
          </span>
        </label>
        {attach && (
          <details className="text-[0.8125rem] text-ink-300" onToggle={(e) => e.currentTarget.open && !context && read()}>
            <summary className="cursor-pointer text-ink-300 hover:text-ink-50">Ver o que vai junto</summary>
            <dl className="mt-2 grid gap-1 pl-1">
              <div>
                <dt className="inline text-ink-400">Tela: </dt>
                <dd className="inline font-mono text-[0.75rem] text-ink-100">{context?.page ?? "não identificada"}</dd>
              </div>
              <div>
                <dt className="inline text-ink-400">Navegador: </dt>
                <dd className="inline text-ink-100">{context?.browser ?? "…"}</dd>
              </div>
            </dl>
          </details>
        )}
      </div>
      <div>
        <button type="submit" disabled={pending} className={buttonClass("primary", "sm")}>
          {pending ? "Enviando…" : "Enviar para o suporte"}
        </button>
      </div>
      {msg && <Notice tone={msg.ok ? "ok" : "error"}>{msg.text}</Notice>}
    </form>
  );
}

const STATUS: Record<Ticket["status"], { label: string; cls: string }> = {
  aberto: { label: "Aguardando resposta", cls: "bg-warn/12 text-warn" },
  respondido: { label: "Respondido", cls: "bg-signal/12 text-signal" },
  fechado: { label: "Resolvido", cls: "bg-white/[0.06] text-ink-300" },
};

/** Pedidos anteriores, com a resposta da FORGE. */
export function TicketList({ tickets }: { tickets: Ticket[] }) {
  const [closed, setClosed] = useState<string[]>([]);
  const [pending, start] = useTransition();
  return (
    <ul className="grid gap-3">
      {tickets.map((t) => {
        const status = closed.includes(t.id) ? "fechado" : t.status;
        return (
          <li key={t.id} className="min-w-0 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[0.875rem] font-medium text-ink-50">{TOPIC_LABEL[t.topic]}</p>
              <span className={cn("rounded-full px-2.5 py-0.5 text-[0.6875rem] font-medium", STATUS[status].cls)}>{STATUS[status].label}</span>
            </div>
            <p className="mt-1 text-[0.75rem] text-ink-400">
              {whenFull(t.created_at)}
              {t.page && <span className="font-mono"> · {t.page}</span>}
            </p>
            <p className="mt-3 text-[0.875rem] leading-relaxed break-words whitespace-pre-line text-ink-200">{t.message}</p>
            {t.reply && (
              <div className="mt-3 rounded-xl border border-signal/20 bg-signal/[0.05] p-3">
                <p className="text-[0.75rem] font-medium text-signal">Resposta da FORGE{t.replied_at ? ` · ${whenFull(t.replied_at)}` : ""}</p>
                <p className="mt-1 text-[0.875rem] leading-relaxed break-words whitespace-pre-line text-ink-100">{t.reply}</p>
              </div>
            )}
            {status !== "fechado" && (
              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    const r = await closeTicketAction(t.id);
                    if (r.ok) setClosed((c) => [...c, t.id]);
                  })
                }
                className="mt-3 text-[0.8125rem] text-ink-300 underline underline-offset-2 hover:text-ink-50"
              >
                Marcar como resolvido
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
