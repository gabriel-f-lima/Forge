"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { signOut } from "@/auth/actions";
import { AreaIcon, type AreaIconName } from "@/components/ui/AreaIcon";
import { getArea } from "@/config/areas";
import { areaHints, platformNav } from "@/config/navigation";
import { routes } from "@/config/site";
import { agentHref } from "@/features/agent/link";
import { commandSitesAction } from "@/features/platform/command-actions";
import { setPrivate, usePrivate } from "@/features/platform/privacy";
import { clearSavedSearches } from "@/features/prospect/saved-search";
import { cn } from "@/lib/utils/cn";

type Item = { id: string; group: "Ações" | "Áreas" | "Sites" | "Conta"; label: string; hint?: string; icon: AreaIconName; keywords?: string; run: () => void };

const OPEN_EVENT = "forge:comandos";
/** Abre a busca de qualquer lugar (botão do topo, atalho). */
export const openCommandPalette = () => window.dispatchEvent(new Event(OPEN_EVENT));

const norm = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

/**
 * Busca e comandos (Ctrl/⌘+K): ir para qualquer área, ações rápidas (novo site, nova
 * cobrança, prospectar, perguntar ao Agente), abrir um site e ocultar valores.
 * Teclado: setas, Enter e Esc. Usa o <dialog> nativo (foco preso e Esc de graça).
 */
export function CommandPalette() {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [sites, setSites] = useState<{ id: string; name: string }[] | null>(null);
  const privateOn = usePrivate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      input.current?.focus();
      if (sites === null) commandSitesAction().then(setSites, () => setSites([]));
    } else if (!open && d.open) d.close();
  }, [open, sites]);

  const close = () => {
    setOpen(false);
    setQuery("");
    setActive(0);
  };
  const go = (href: string) => () => {
    close();
    router.push(href);
  };

  const items = useMemo<Item[]>(() => {
    const q = query.trim();
    const list: Item[] = [
      { id: "novo-site", group: "Ações", label: "Novo site", hint: "Criar com IA", icon: "novo", keywords: "criar site ia", run: go(`${routes.projects}#novo-site`) },
      { id: "nova-cobranca", group: "Ações", label: "Nova cobrança", hint: "Pix ou cartão pelo seu Asaas", icon: "cobrancas", keywords: "cobrar pix cartao asaas", run: go("/cobrancas?nova=1") },
      { id: "novo-cliente", group: "Ações", label: "Novo cliente no funil", hint: "Cartão com etapa, tarefas e notas", icon: "funil", keywords: "cliente lead crm funil oportunidade contato", run: go("/funil?novo=1") },
      { id: "prospectar", group: "Ações", label: "Prospectar clientes", hint: "Achar negócios sem site", icon: "prospeccao", keywords: "buscar empresas clientes", run: go(routes.prospect) },
      {
        id: "privado",
        group: "Ações",
        label: privateOn ? "Mostrar valores" : "Ocultar valores",
        hint: "Modo privado para usar em público",
        icon: "privado",
        keywords: "privado esconder dinheiro valores olho",
        run: () => {
          setPrivate(!privateOn);
          close();
        },
      },
      ...platformNav.flatMap((g) =>
        g.items.map<Item>((id) => {
          const a = getArea(id);
          return { id: `area-${id}`, group: "Áreas", label: a.title, hint: areaHints[id], icon: id, keywords: `${a.short} ${g.label}`, run: go(a.href) };
        }),
      ),
      ...(sites ?? []).slice(0, q ? 60 : 6).map<Item>((s) => ({ id: `site-${s.id}`, group: "Sites", label: s.name, hint: "Abrir no editor", icon: "projetos", run: go(`/editor/${s.id}`) })),
      { id: "conta", group: "Conta", label: "Configurações", hint: "Perfil, segurança, avisos e privacidade", icon: "conta", run: go(routes.account) },
      { id: "conta-plano", group: "Conta", label: "Plano e recibos", hint: "Uso do mês, próxima cobrança, cancelar", icon: "planos", run: go(routes.accountPlan) },
      { id: "conta-vitrine", group: "Conta", label: "Vitrine", hint: "Seus sites numa página pública", icon: "explorar", run: go(`${routes.account}/vitrine`) },
      { id: "conta-suporte", group: "Conta", label: "Suporte", hint: "Fale com a gente", icon: "agente", run: go(`${routes.account}/suporte`) },
      { id: "afiliados", group: "Conta", label: "Afiliados", hint: "Seu link e comissões", icon: "afiliados", run: go(routes.affiliatePanel) },
      { id: "planos", group: "Conta", label: "Planos", icon: "planos", run: go(routes.plans) },
      {
        id: "sair",
        group: "Conta",
        label: "Sair da conta",
        icon: "sair",
        run: () => {
          clearSavedSearches();
          close();
          void signOut();
        },
      },
    ];
    const n = norm(q);
    const found = n
      ? list
          .map((it) => {
            const label = norm(it.label);
            const rest = norm(`${it.hint ?? ""} ${it.keywords ?? ""}`);
            const score = label.startsWith(n) ? 3 : label.includes(n) ? 2 : rest.includes(n) ? 1 : 0;
            return { it, score };
          })
          .filter((x) => x.score > 0)
          .sort((a, b) => b.score - a.score)
          .map((x) => x.it)
      : list;
    if (q) found.push({ id: "agente", group: "Ações", label: `Perguntar ao Agente: “${q.slice(0, 80)}”`, hint: "Abre o Agente com a pergunta pronta", icon: "agente", run: go(agentHref(q)) });
    return found;
    // go/close são estáveis o bastante para a lista (recriados a cada render, sem efeito colateral)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, sites, privateOn]);

  const current = Math.min(active, Math.max(items.length - 1, 0));
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (a + 1) % Math.max(items.length, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a - 1 + items.length) % Math.max(items.length, 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      items[current]?.run();
    }
  };

  useEffect(() => {
    document.getElementById(`${listId}-${current}`)?.scrollIntoView({ block: "nearest" });
  }, [current, listId]);

  return (
    <dialog
      ref={ref}
      aria-label="Buscar e ir para"
      onClose={close}
      onClick={(e) => e.target === ref.current && close()}
      className="command-dialog m-auto mt-[12svh] w-[min(40rem,calc(100vw-2rem))] overflow-hidden rounded-[24px] border border-white/12 bg-[#0b0e0c] p-0 text-ink-50 shadow-[0_40px_120px_-30px_rgb(0_0_0/0.95)] backdrop:bg-void/70 backdrop:backdrop-blur-sm"
    >
      {open && (
        <div onKeyDown={onKeyDown}>
          <div className="flex items-center gap-3 border-b border-white/[0.07] px-4">
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0 text-ink-300">
              <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="m10.5 10.5 3 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <input
              ref={input}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={items.length ? `${listId}-${current}` : undefined}
              aria-autocomplete="list"
              placeholder="Buscar área, site ou ação… ou faça uma pergunta"
              className="h-14 min-w-0 flex-1 bg-transparent text-[0.9375rem] text-ink-50 outline-none placeholder:text-ink-400"
            />
            <kbd className="hidden rounded-md border border-white/12 px-1.5 py-0.5 font-mono text-[0.6875rem] text-ink-300 sm:block">Esc</kbd>
          </div>
          <ul id={listId} role="listbox" aria-label="Resultados" className="max-h-[min(26rem,60svh)] overflow-y-auto p-2">
            {items.length === 0 && <li className="px-3 py-6 text-center text-[0.875rem] text-ink-300">Nada encontrado.</li>}
            {items.map((it, i) => {
              const header = !query.trim() && (i === 0 || items[i - 1].group !== it.group) ? it.group : null;
              return (
                <li key={it.id} role="presentation">
                  {header && <p className="px-3 pt-3 pb-1.5 text-[0.6875rem] font-semibold tracking-[0.14em] text-ink-400 uppercase">{header}</p>}
                  <div
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={i === current}
                    onMouseMove={() => setActive(i)}
                    onClick={() => it.run()}
                    className={cn("flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5", i === current ? "bg-white/[0.07]" : "")}
                  >
                    <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", i === current ? "bg-signal/15 text-signal" : "bg-white/[0.04] text-ink-300")}>
                      <AreaIcon name={it.icon} size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.9375rem] text-ink-50">{it.label}</span>
                      {it.hint && <span className="block truncate text-[0.75rem] text-ink-300">{it.hint}</span>}
                    </span>
                    {query.trim() ? (
                      <span className="shrink-0 text-[0.6875rem] text-ink-400">{it.group}</span>
                    ) : (
                      i === current && (
                        <kbd aria-hidden="true" className="hidden font-mono text-[0.6875rem] text-ink-400 sm:block">
                          Enter
                        </kbd>
                      )
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="flex flex-wrap gap-x-4 gap-y-1 border-t border-white/[0.07] px-4 py-2.5 text-[0.6875rem] text-ink-400">
            <span>↑ ↓ para escolher</span>
            <span>Enter para abrir</span>
            <span>Ctrl/⌘ + K abre e fecha</span>
          </p>
        </div>
      )}
    </dialog>
  );
}

/** Botão do topo que abre a busca (mostra o atalho no computador). */
export function CommandButton() {
  return (
    <button
      type="button"
      onClick={openCommandPalette}
      className="flex h-9 items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.03] pr-2 pl-3 text-[0.8125rem] text-ink-300 transition-colors hover:border-white/20 hover:text-ink-50"
      aria-label="Buscar e ir para (Ctrl ou ⌘ + K)"
    >
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5">
        <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="m10.5 10.5 3 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <span className="hidden md:inline">Buscar ou ir para…</span>
      <kbd aria-hidden="true" className="hidden rounded-md border border-white/12 px-1.5 py-px font-mono text-[0.6875rem] text-ink-400 md:inline">
        Ctrl K
      </kbd>
    </button>
  );
}
