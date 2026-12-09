"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CopyButton } from "@/features/affiliates/CopyButton";
import { cn } from "@/lib/utils/cn";
import { deleteConversationAction, loadConversationAction, renameConversationAction } from "./actions";
import { Markdown } from "./Markdown";
import type { AgentConversationItem, AgentMessage } from "./types";

const MAX_CHARS = 8000;

/** O que aparece enquanto o agente usa cada ferramenta. */
const TOOL_LABEL: Record<string, string> = {
  recomendar_stack: "Montando a stack no Stack Builder…",
  ler_site: "Lendo o seu site…",
  preparar_site: "Escolhendo o estilo e preparando o site…",
};

/** Pontos de partida: preenchem a caixa; o que está entre colchetes a pessoa troca. */
const STARTERS = [
  { title: "Planejar um projeto", text: "Quero criar [descreva a ideia]. Monte um plano em etapas com o escopo do MVP, a stack, o custo mensal e um checklist para lançar." },
  { title: "Proposta para cliente", text: "Monte uma proposta de site para [nome do negócio], um(a) [nicho] em [cidade]. Inclua escopo, prazo, preço sugerido e próximos passos." },
  { title: "Mensagem de prospecção", text: "Escreva uma mensagem curta de WhatsApp para oferecer um site a [tipo de negócio] que ainda não tem site. Tom amigável, sem parecer spam." },
  { title: "Escolher a stack", text: "Qual stack e quanto custa por mês para um [SaaS, app ou automação] com [recursos: login, pagamentos, IA...], começando com até 100 usuários?" },
  { title: "Destravar um erro", text: "Estou com este erro: [cole o erro]. O que ele significa e como resolvo, passo a passo?" },
  { title: "Melhorar um prompt", text: "Melhore este prompt para eu usar com IA e explique o que mudou: [cole o prompt]" },
];

const dayFmt = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" });
const dayKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(d);
function when(iso: string) {
  const d = new Date(iso);
  const today = dayKey(new Date());
  if (dayKey(d) === today) return "hoje";
  if (dayKey(new Date(d.getTime() + 86_400_000)) === today) return "ontem";
  return dayFmt.format(d);
}

interface Props {
  initialConversations: AgentConversationItem[];
  initialConversation: { id: string; title: string; messages: AgentMessage[] } | null;
  initialUsage: { used: number; limit: number };
  effort: "low" | "high";
  canUpgrade: boolean;
  /** Texto vindo de outra área (?pergunta=): só preenche a caixa, nunca envia sozinho. */
  initialInput?: string;
}

export function AgentChat({ initialConversations, initialConversation, initialUsage, effort, canUpgrade, initialInput = "" }: Props) {
  const [conversations, setConversations] = useState(initialConversations);
  const [activeId, setActiveId] = useState<string | null>(initialConversation?.id ?? null);
  const [messages, setMessages] = useState<AgentMessage[]>(initialConversation?.messages ?? []);
  const [usage, setUsage] = useState(initialUsage);
  const [input, setInput] = useState(initialInput);
  const [streaming, setStreaming] = useState<{ text: string; tool: string | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [showList, setShowList] = useState(false);
  const [listSize, setListSize] = useState(8);
  const scroller = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const buffer = useRef("");
  const frame = useRef<number | null>(null);
  const stick = useRef(true);

  const active = conversations.find((c) => c.id === activeId) ?? null;
  const busy = streaming !== null;
  const exhausted = usage.limit > 0 && usage.used >= usage.limit;
  // com conversa: painel de altura fixa e rolagem própria; tela inicial cresce com o conteúdo (sem barra)
  const chatting = messages.length > 0 || busy || loading;

  // endereço com a conversa aberta (dá para voltar a ela pelo histórico do navegador)
  useEffect(() => {
    const url = activeId ? `?c=${activeId}` : window.location.pathname;
    window.history.replaceState(null, "", url);
  }, [activeId]);

  // acompanha a resposta chegando, a menos que a pessoa tenha subido a conversa
  useEffect(() => {
    const el = scroller.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [messages, streaming]);

  // texto vindo de outra área: caixa pronta para enviar, com o primeiro [campo] selecionado
  useEffect(() => {
    const el = box.current;
    if (!initialInput || !el) return;
    el.focus();
    const start = initialInput.indexOf("[");
    const end = initialInput.indexOf("]", start);
    el.setSelectionRange(start >= 0 && end > start ? start : initialInput.length, start >= 0 && end > start ? end + 1 : initialInput.length);
  }, [initialInput]);

  // caixa cresce com o texto (até um limite)
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    // altura do texto + bordas; a barra só aparece quando passa do limite
    const max = Math.round(window.innerHeight * 0.4);
    const full = el.scrollHeight + el.offsetHeight - el.clientHeight;
    el.style.height = `${Math.min(full, max)}px`;
    el.style.overflowY = full > max ? "auto" : "hidden";
  }, [input]);

  function upsert(item: AgentConversationItem) {
    setConversations((list) => [item, ...list.filter((c) => c.id !== item.id)]);
  }

  function fill(text: string) {
    setInput(text);
    requestAnimationFrame(() => {
      const el = box.current;
      if (!el) return;
      el.focus();
      const start = text.indexOf("[");
      const end = text.indexOf("]", start);
      if (start >= 0 && end > start) el.setSelectionRange(start, end + 1);
    });
  }

  async function open(id: string) {
    if (busy || id === activeId) return setShowList(false);
    setLoading(true);
    setError(null);
    const res = await loadConversationAction(id);
    setLoading(false);
    setShowList(false);
    if (!res.ok) {
      setError(res.error);
      setConversations((list) => list.filter((c) => c.id !== id));
      return;
    }
    stick.current = true;
    setActiveId(id);
    setMessages(res.data.messages);
  }

  function startNew() {
    if (busy) return;
    setActiveId(null);
    setMessages([]);
    setError(null);
    setShowList(false);
    requestAnimationFrame(() => box.current?.focus());
  }

  async function remove(id: string) {
    if (busy || !window.confirm("Apagar esta conversa? Não dá para desfazer.")) return;
    const res = await deleteConversationAction(id);
    if (!res.ok) return setError(res.error);
    setConversations((list) => list.filter((c) => c.id !== id));
    if (id === activeId) startNew();
  }

  async function rename(id: string, title: string) {
    setRenaming(null);
    const clean = title.replace(/\s+/g, " ").trim().slice(0, 80);
    const current = conversations.find((c) => c.id === id);
    if (!clean || !current || clean === current.title) return;
    const res = await renameConversationAction(id, clean);
    if (!res.ok) return setError(res.error);
    setConversations((list) => list.map((c) => (c.id === id ? { ...c, title: clean } : c)));
  }

  async function send(raw: string) {
    const content = raw.trim();
    if (!content || busy || content.length > MAX_CHARS) return;
    const tempId = `u-${Date.now()}`;
    const wasNew = activeId === null;
    let conversationId = activeId;
    let finished = false;

    const fail = (message: string, removed = false) => {
      finished = true;
      setMessages((m) => m.filter((x) => x.id !== tempId));
      setStreaming(null);
      setInput(content); // devolve o texto para a caixa
      setError(message);
      if (removed && wasNew && conversationId) {
        const gone = conversationId;
        setConversations((list) => list.filter((c) => c.id !== gone));
        setActiveId(null);
      }
    };

    setError(null);
    setInput("");
    stick.current = true;
    buffer.current = "";
    setMessages((m) => [...m, { id: tempId, role: "user", content }]);
    setStreaming({ text: "", tool: null });

    let res: Response;
    try {
      res = await fetch("/api/agente", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conversationId, message: content }) });
    } catch {
      return fail("Sem conexão. Confira a internet e tente de novo.");
    }
    if (!res.ok || !res.body) {
      const data = await res.json().catch(() => null);
      return fail(typeof data?.error === "string" ? data.error : "Não foi possível enviar agora. Tente de novo.");
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let pending = "";
    const handle = (event: Record<string, unknown>) => {
      // cota do mês: chega no início e de novo no fim (com o gasto desta resposta em tokens)
      if (event.usage && typeof event.usage === "object") setUsage(event.usage as { used: number; limit: number });
      if (event.start && typeof event.start === "object") {
        const s = event.start as { id: string; title: string };
        conversationId = s.id;
        setActiveId(s.id);
        upsert({ id: s.id, title: s.title || "Nova conversa", updated_at: new Date().toISOString() });
      } else if (typeof event.delta === "string") {
        buffer.current += event.delta;
        if (frame.current === null) {
          frame.current = requestAnimationFrame(() => {
            frame.current = null;
            const text = buffer.current;
            setStreaming((s) => (s ? { ...s, text } : s));
          });
        }
      } else if (typeof event.tool === "string") {
        const tool = event.tool;
        setStreaming((s) => (s ? { ...s, tool } : s));
      } else if (event.done) {
        finished = true;
        if (frame.current !== null) cancelAnimationFrame(frame.current);
        frame.current = null;
        const text = typeof event.text === "string" ? event.text : buffer.current;
        setMessages((m) => [...m, { id: `a-${Date.now()}`, role: "assistant", content: text }]);
        setStreaming(null);
      } else if (typeof event.error === "string") {
        fail(event.error, event.removed === true);
      }
    };
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        pending += decoder.decode(value, { stream: true });
        const lines = pending.split("\n");
        pending = lines.pop() ?? "";
        for (const line of lines) if (line.trim()) handle(JSON.parse(line));
      }
      if (pending.trim()) handle(JSON.parse(pending));
    } catch {
      /* conexão caiu no meio: tratado abaixo */
    }
    if (!finished) {
      // a resposta pode ter sido salva mesmo assim: recarrega a conversa
      setStreaming(null);
      if (conversationId) {
        const again = await loadConversationAction(conversationId);
        if (again.ok) {
          setMessages(again.data.messages);
          if (again.data.messages.at(-1)?.role !== "assistant") setError("A conexão caiu antes da resposta terminar. Envie de novo em instantes.");
          return;
        }
      }
      fail("A conexão caiu. Tente de novo.");
    }
  }

  const list = (
    <nav aria-label="Conversas" className="grid content-start gap-2">
      <button
        type="button"
        onClick={startNew}
        disabled={busy}
        className="btn-forge h-11 gap-2 text-[0.875rem] [--cut:9px]"
      >
        <span aria-hidden="true">+</span> Nova conversa
      </button>
      {conversations.length === 0 ? (
        <p className="px-1 py-3 text-[0.8125rem] text-ink-400">Suas conversas aparecem aqui.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-1">
          {conversations.slice(0, listSize).map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => open(c.id)}
                disabled={busy && c.id !== activeId}
                aria-current={c.id === activeId ? "true" : undefined}
                className={cn(
                  "flex w-full items-baseline justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors disabled:opacity-50",
                  c.id === activeId ? "row-3d text-ink-50" : "border border-transparent text-ink-300 hover:bg-white/[0.04] hover:text-ink-100",
                )}
              >
                <span className="min-w-0 truncate text-[0.8125rem]">{c.title}</span>
                <span suppressHydrationWarning className="shrink-0 font-mono text-[0.625rem] text-ink-400">
                  {when(c.updated_at)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {conversations.length > listSize && (
        <button type="button" onClick={() => setListSize((n) => n + 20)} className="rounded-full px-3 py-1.5 text-left text-[0.75rem] text-ink-400 hover:text-ink-100">
          Mostrar mais ({conversations.length - listSize})
        </button>
      )}
    </nav>
  );

  return (
    <div className="mt-8 grid gap-4 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-6">
      <aside className={cn("min-w-0 lg:block", showList ? "block" : "hidden")}>{list}</aside>

      <section
        aria-label="Conversa com o Agente FORGE"
        className={cn(
          "card-glass flex min-w-0 flex-col overflow-hidden rounded-[28px]",
          chatting && "h-[min(82dvh,880px)] min-h-[520px] lg:h-[max(540px,calc(100dvh-20rem))] lg:max-h-[960px]",
        )}
      >
        <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/[0.06] px-5 py-3.5">
          <button type="button" onClick={() => setShowList((v) => !v)} aria-expanded={showList} className="btn-forge btn-line h-8 px-3 text-[0.75rem] font-medium [--cut:6px] lg:hidden">
            Conversas ({conversations.length})
          </button>
          <div className="min-w-0 flex-1">
            {renaming && active ? (
              <input
                autoFocus
                defaultValue={active.title}
                maxLength={80}
                aria-label="Nome da conversa"
                onBlur={(e) => rename(active.id, e.currentTarget.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                  if (e.key === "Escape") setRenaming(null);
                }}
                className="w-full rounded-lg border border-white/12 bg-void/60 px-2.5 py-1 text-[0.875rem] text-ink-50 outline-none focus:border-signal/70"
              />
            ) : (
              <p className="truncate text-[0.875rem] font-semibold text-ink-50">{active?.title ?? "Nova conversa"}</p>
            )}
          </div>
          {active && !renaming && (
            <div className="flex gap-2">
              <button type="button" onClick={() => setRenaming(active.id)} disabled={busy} className="text-[0.75rem] text-ink-400 hover:text-ink-100 disabled:opacity-50">
                Renomear
              </button>
              <button type="button" onClick={() => remove(active.id)} disabled={busy} className="text-[0.75rem] text-ink-400 hover:text-danger disabled:opacity-50">
                Apagar
              </button>
            </div>
          )}
          <Usage used={usage.used} limit={usage.limit} effort={effort} />
        </header>

        <div
          ref={scroller}
          onScroll={(e) => {
            const el = e.currentTarget;
            stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
          }}
          className={cn("px-4 py-5 md:px-6", chatting && "min-h-0 flex-1 overflow-y-auto")}
          aria-live="polite"
          aria-busy={busy}
        >
          {loading ? (
            <div className="grid gap-3" aria-label="Carregando conversa">
              {[70, 45, 85].map((w) => (
                <div key={w} className="h-4 animate-pulse rounded-full bg-white/[0.06]" style={{ width: `${w}%` }} />
              ))}
            </div>
          ) : messages.length === 0 && !busy ? (
            <Welcome effort={effort} onPick={fill} />
          ) : (
            <ol className="grid gap-6">
              {messages.map((m) => (
                <li key={m.id}>{m.role === "user" ? <UserBubble text={m.content} /> : <AssistantBubble text={m.content} />}</li>
              ))}
              {streaming && (
                <li>
                  <AssistantBubble text={streaming.text} live tool={streaming.tool} effort={effort} />
                </li>
              )}
            </ol>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="border-t border-white/[0.06] p-3 md:p-4"
        >
          {error && (
            <p role="alert" className="mb-3 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-[0.8125rem] text-ink-100">
              {error}
            </p>
          )}
          {exhausted ? (
            <p className="rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3 text-[0.8125rem] text-ink-300">
              Você usou a cota do Agente deste mês. Ela renova no dia 1º (horário de Brasília).
              {canUpgrade && (
                <>
                  {" "}
                  <Link href="/planos" className="text-signal underline underline-offset-2">
                    No Forge são cerca de 200 mensagens por mês, com raciocínio profundo.
                  </Link>
                </>
              )}
            </p>
          ) : (
            <div className="flex items-end gap-2">
              <label className="sr-only" htmlFor="agente-mensagem">
                Mensagem para o Agente FORGE
              </label>
              <textarea
                id="agente-mensagem"
                ref={box}
                rows={1}
                value={input}
                maxLength={MAX_CHARS}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    send(input);
                  }
                }}
                placeholder="Pergunte, peça um plano, cole um erro…"
                className="max-h-[40dvh] min-h-11 w-full min-w-0 resize-none rounded-2xl border border-white/12 bg-void/60 px-4 py-2.5 text-[0.9375rem] text-ink-50 outline-none transition-colors placeholder:text-ink-600 focus:border-signal"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                className="btn-forge h-11 shrink-0 px-5 text-[0.8125rem] [--cut:8px]"
              >
                {busy ? "Respondendo…" : "Enviar"}
              </button>
            </div>
          )}
          <p className="mt-2 flex flex-wrap justify-between gap-x-4 gap-y-1 text-[0.6875rem] text-ink-400">
            <span>Não cole senhas nem chaves de API. Enter envia; Shift+Enter quebra a linha.</span>
            {input.length > MAX_CHARS - 1000 && <span className={input.length >= MAX_CHARS ? "text-danger" : ""}>{input.length.toLocaleString("pt-BR")} / 8.000</span>}
          </p>
        </form>
      </section>
    </div>
  );
}

/** Cota do mês em tokens; used e limit vêm em "mensagens médias" (mensagem longa gasta mais). */
function Usage({ used, limit, effort }: { used: number; limit: number; effort: "low" | "high" }) {
  const pct = limit ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  return (
    <div className="flex items-center gap-3" title={effort === "high" ? "Modo profundo: o Agente pensa mais antes de responder" : "Modo rápido: respostas diretas"}>
      <span className={cn("label-sys text-[0.625rem]", effort === "high" ? "text-signal" : "text-ink-400")}>{effort === "high" ? "Modo profundo" : "Modo rápido"}</span>
      <span className="grid gap-1">
        <span className="font-mono text-[0.6875rem] text-ink-300" title={`Cerca de ${Math.max(0, Math.floor(limit - used))} mensagens médias restantes. Respostas longas gastam mais.`}>
          {pct}% do mês
        </span>
        <span aria-hidden="true" className="block h-1 w-16 overflow-hidden rounded-full bg-white/[0.08]">
          <span className={cn("block h-full rounded-full", pct >= 90 ? "bg-warn" : "bg-signal")} style={{ width: `${pct}%` }} />
        </span>
      </span>
    </div>
  );
}

function Welcome({ effort, onPick }: { effort: "low" | "high"; onPick: (text: string) => void }) {
  return (
    <div className="mx-auto grid max-w-2xl gap-6 py-4">
      <div>
        <p className="text-[1.0625rem] font-semibold text-ink-50">Como posso ajudar no seu projeto hoje?</p>
        <p className="mt-2 text-[0.875rem] leading-relaxed text-ink-400">
          O Agente conhece a FORGE e os seus sites. Ele planeja, escreve propostas, escolhe ferramentas (com o Stack Builder) e ajuda a destravar erros.
          {effort === "high" ? " No seu plano ele pensa mais antes de responder." : " No seu plano as respostas são rápidas e diretas."}
        </p>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {STARTERS.map((s) => (
          <li key={s.title}>
            <button
              type="button"
              onClick={() => onPick(s.text)}
              className="row-3d grid h-full w-full gap-1 rounded-2xl px-4 py-3 text-left"
            >
              <span className="text-[0.8125rem] font-semibold text-ink-50">{s.title}</span>
              <span className="line-clamp-2 text-[0.75rem] text-ink-400">{s.text}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function UserBubble({ text }: { text: string }) {
  return (
    <div className="ml-auto w-fit max-w-[88%] rounded-[20px] rounded-br-md bg-ink-800 px-4 py-3 text-[0.9375rem] leading-relaxed break-words whitespace-pre-wrap text-ink-100">
      {text}
    </div>
  );
}

function AssistantBubble({ text, live = false, tool = null, effort }: { text: string; live?: boolean; tool?: string | null; effort?: "low" | "high" }) {
  return (
    <div className="grid min-w-0 gap-2">
      <p className="label-sys flex items-center gap-2 text-[0.625rem] text-signal">
        <i aria-hidden="true" className={cn("block size-1.5 rounded-full bg-signal", live && "animate-pulse")} />
        Agente FORGE
      </p>
      {tool && live && <p className="w-fit rounded-full border border-white/10 px-3 py-1 text-[0.75rem] text-ink-300">{TOOL_LABEL[tool] ?? "Consultando a FORGE…"}</p>}
      {text ? (
        <Markdown text={text} />
      ) : (
        live && <p className="text-[0.875rem] text-ink-400">{effort === "high" ? "Pensando…" : "Escrevendo…"}</p>
      )}
      {!live && text && (
        <div>
          <CopyButton value={text} label="Copiar resposta" className="px-2.5 py-0.5 text-[0.6875rem]" />
        </div>
      )}
    </div>
  );
}
