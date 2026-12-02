"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { agentHref } from "@/features/agent/link";
import { DEFAULT_FEATURES, OBJECTIVES, type Objective } from "@/features/stack/catalog";
import { parseAnswers, toQuery as stackQuery } from "@/features/stack/engine";
import { cn } from "@/lib/utils/cn";
import { CATEGORIES, type CatalogTool, type Category, COMPARISONS, type Cost, COSTS, KITS, type Level, LEVELS, linksOf, PRICES_CHECKED, priceOf } from "./catalog";
import { categoryCounts, EMPTY, type Filters, filterTools, MAX_COMPARE, toolById, toQuery } from "./query";
import { EmptyState } from "@/components/ui/EmptyState";

const objectiveLabel = (o: Objective) => OBJECTIVES.find((x) => x.id === o)?.label ?? o;
const guideHref = (slug: string) => `/biblioteca/${slug}`;

function Chip({ on, onClick, children, count }: { on: boolean; onClick: () => void; children: React.ReactNode; count?: number }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[0.8125rem] transition-colors",
        on ? "border-signal/60 bg-signal/12 text-signal" : "border-white/10 text-ink-200 hover:border-white/25",
      )}
    >
      {children}
      {count !== undefined && <span className="font-mono text-[0.625rem] text-ink-400">{count}</span>}
    </button>
  );
}

function Badge({ children, tone = "plain" }: { children: React.ReactNode; tone?: "plain" | "signal" }) {
  return <span className={cn("rounded-full px-2 py-0.5 text-[0.6875rem]", tone === "signal" ? "bg-signal/12 text-signal" : "bg-white/[0.06] text-ink-300")}>{children}</span>;
}

function ExtLink({ href, external, children, className }: { href: string; external: boolean; children: React.ReactNode; className?: string }) {
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children} <span aria-hidden="true">↗</span>
      <span className="sr-only">(abre em nova aba)</span>
    </a>
  ) : (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

/** Catálogo de ferramentas: kit por projeto, comparativos, filtros e comparação lado a lado. */
export function ToolsCatalog({ initial, guideTitles }: { initial: Filters; guideTitles: Record<string, string> }) {
  const [f, setF] = useState<Filters>(initial);
  const [showFilters, setShowFilters] = useState(false);
  const set = (patch: Partial<Filters>) => setF((cur) => ({ ...cur, ...patch }));

  // o endereço guarda os filtros (link para mandar a alguém)
  useEffect(() => {
    const q = toQuery(f);
    window.history.replaceState(null, "", q ? `?${q}` : window.location.pathname);
  }, [f]);

  const list = useMemo(() => filterTools(f), [f]);
  const counts = useMemo(() => categoryCounts(f), [f]);
  const compared = f.compare.map(toolById).filter((t): t is CatalogTool => t !== null);
  const active = [f.q.trim(), f.category, f.cost, f.level, f.br].filter(Boolean).length;

  function toggleCompare(id: string) {
    setF((cur) => {
      if (cur.compare.includes(id)) return { ...cur, compare: cur.compare.filter((x) => x !== id) };
      if (cur.compare.length >= MAX_COMPARE) return cur;
      return { ...cur, compare: [...cur.compare, id] };
    });
  }

  function showComparison(ids: string[]) {
    set({ compare: ids.slice(0, MAX_COMPARE) });
    requestAnimationFrame(() => document.getElementById("comparacao")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  return (
    <div className="mt-10 grid gap-10">
      {/* ── para que projeto ── */}
      <section aria-labelledby="projeto" className="grid gap-4">
        <h2 id="projeto" className="label-sys text-ink-400">
          Para que projeto?
        </h2>
        <div className="flex flex-wrap gap-2">
          <Chip on={!f.objective} onClick={() => set({ objective: null })}>
            Todos
          </Chip>
          {OBJECTIVES.map((o) => (
            <Chip key={o.id} on={f.objective === o.id} onClick={() => set({ objective: f.objective === o.id ? null : o.id })}>
              {o.label}
            </Chip>
          ))}
        </div>
        {f.objective && <Kit objective={f.objective} onCompare={showComparison} />}
      </section>

      {/* ── comparativos prontos ── */}
      <section aria-labelledby="comparativos" className="grid gap-4">
        <h2 id="comparativos" className="label-sys text-ink-400">
          Comparativos prontos
        </h2>
        <div className="flex flex-wrap gap-2">
          {COMPARISONS.map((c) => (
            <Chip key={c.id} on={c.tools.join() === f.compare.join()} onClick={() => showComparison(c.tools)}>
              {c.title}
            </Chip>
          ))}
        </div>
      </section>

      {compared.length >= 2 && <Comparison tools={compared} onRemove={toggleCompare} onClear={() => set({ compare: [] })} />}

      {/* ── catálogo ── */}
      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8">
        <div className="lg:hidden">
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            className="btn-forge btn-line h-9 px-4 text-[0.8125rem] font-medium [--cut:7px]"
          >
            Filtros{active ? ` (${active})` : ""}
          </button>
        </div>
        {/* no computador, os filtros ficam fixos ao lado e rolam sozinhos (sem mexer na lista) */}
        <aside
          aria-label="Filtros"
          className={cn(
            "min-w-0 content-start gap-6 lg:sticky lg:top-[calc(var(--header-h)_+_1.5rem)] lg:grid lg:max-h-[calc(100dvh_-_var(--header-h)_-_3rem)] lg:self-start lg:scroll-panel lg:pr-3",
            showFilters ? "grid" : "hidden",
          )}
        >
          <label className="grid gap-1.5">
            <span className="label-sys text-[0.625rem] text-ink-400">Buscar</span>
            <input
              type="search"
              value={f.q}
              maxLength={60}
              onChange={(e) => set({ q: e.target.value })}
              placeholder="Ex.: pix, site, automação"
              className="h-10 w-full min-w-0 rounded-full border border-white/12 bg-void/60 px-4 text-[0.875rem] text-ink-50 outline-none placeholder:text-ink-600 focus:border-signal/70"
            />
          </label>
          <FilterGroup legend="Categoria">
            {(Object.keys(CATEGORIES) as Category[]).map((c) => (
              <Option key={c} on={f.category === c} onClick={() => set({ category: f.category === c ? null : c })} count={counts[c]} disabled={counts[c] === 0 && f.category !== c}>
                {CATEGORIES[c].label}
              </Option>
            ))}
          </FilterGroup>
          <FilterGroup legend="Quanto custa">
            {(Object.keys(COSTS) as Cost[]).map((c) => (
              <Option key={c} on={f.cost === c} onClick={() => set({ cost: f.cost === c ? null : c })}>
                {COSTS[c].label}
              </Option>
            ))}
          </FilterGroup>
          <FilterGroup legend="Nível">
            {(Object.keys(LEVELS) as Level[]).map((l) => (
              <Option key={l} on={f.level === l} onClick={() => set({ level: f.level === l ? null : l })}>
                {LEVELS[l].label}
              </Option>
            ))}
          </FilterGroup>
          <label className="flex cursor-pointer items-center gap-2.5 text-[0.8125rem] text-ink-200">
            <input type="checkbox" checked={f.br} onChange={(e) => set({ br: e.target.checked })} className="size-4 accent-[#2dff85]" />
            Bom para vender no Brasil
          </label>
          {(active > 0 || f.objective) && (
            <button type="button" onClick={() => set({ ...EMPTY, compare: f.compare })} className="justify-self-start text-[0.8125rem] text-signal underline underline-offset-2">
              Limpar filtros
            </button>
          )}
        </aside>

        <section aria-label="Ferramentas" className="grid min-w-0 content-start gap-4">
          <p aria-live="polite" className="text-[0.875rem] text-ink-300">
            <span className="font-medium text-ink-50">{list.length}</span> {list.length === 1 ? "ferramenta" : "ferramentas"}
            {f.objective && ` para ${objectiveLabel(f.objective).toLowerCase()}`}
            <span className="text-ink-400"> · preços de referência ({PRICES_CHECKED}): confira sempre na página oficial</span>
          </p>
          {list.length === 0 ? (
            <div className="rounded-[22px] border border-dashed border-white/12 p-6">
              <EmptyState
                icon="ferramentas"
                title="Nenhuma ferramenta com esses filtros."
                action={
                  <button type="button" onClick={() => set({ ...EMPTY, compare: f.compare })} className="text-[0.8125rem] text-signal underline underline-offset-2">
                    Limpar filtros
                  </button>
                }
              />
            </div>
          ) : (
            <ul className="grid gap-4 md:grid-cols-2">
              {list.map((t) => (
                <li key={t.id} className="min-w-0">
                  <ToolCard tool={t} guideTitles={guideTitles} comparing={f.compare.includes(t.id)} full={f.compare.length >= MAX_COMPARE} onCompare={() => toggleCompare(t.id)} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* bandeja de comparação: acompanha a rolagem */}
      {f.compare.length > 0 && (
        <div
          role="region"
          aria-label="Bandeja de comparação"
          className="sticky bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-20 grid gap-2 rounded-[22px] border border-white/12 bg-[#0d100e]/95 px-4 py-3 backdrop-blur-xl lg:bottom-4 lg:flex lg:items-center lg:gap-3 lg:px-4 lg:py-3"
        >
          {/* celular: título e botão numa linha, nomes embaixo; computador: tudo numa linha */}
          <div className="flex items-center justify-between gap-3 lg:contents">
            <span className="label-sys text-[0.625rem] text-ink-400 lg:order-1">
              Comparar {f.compare.length}/{MAX_COMPARE}
            </span>
            {compared.length >= 2 ? (
              <button
                type="button"
                onClick={() => showComparison(f.compare)}
                className="h-8 bg-signal px-3 text-[0.75rem] font-semibold text-void hover:bg-signal-bright lg:order-3 lg:h-9 lg:px-3.5 lg:text-[0.8125rem]"
              >
                Ver comparação
              </button>
            ) : (
              <span className="text-[0.75rem] text-ink-400 lg:order-3">Escolha mais uma</span>
            )}
          </div>
          <span className="flex min-w-0 flex-wrap gap-1.5 lg:order-2 lg:flex-1 lg:gap-2">
            {compared.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => toggleCompare(t.id)}
                className="rounded-full border border-white/12 px-2.5 py-0.5 text-[0.6875rem] whitespace-nowrap text-ink-100 hover:border-danger lg:text-[0.75rem]"
                aria-label={`Tirar ${t.name} da comparação`}
              >
                {t.name} <span aria-hidden="true">×</span>
              </button>
            ))}
          </span>
        </div>
      )}
    </div>
  );
}

function FilterGroup({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-1">
      <legend className="label-sys mb-2 text-[0.625rem] text-ink-400">{legend}</legend>
      {children}
    </fieldset>
  );
}

function Option({ on, onClick, children, count, disabled }: { on: boolean; onClick: () => void; children: React.ReactNode; count?: number; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex items-center justify-between gap-3 px-2.5 py-1.5 text-left text-[0.8125rem] transition-colors disabled:opacity-40",
        on ? "bg-signal-ghost/40 text-signal" : "text-ink-200 hover:bg-ink-900",
      )}
    >
      <span className="min-w-0">{children}</span>
      {count !== undefined && <span className="font-mono text-[0.625rem] text-ink-400">{count}</span>}
    </button>
  );
}

function Kit({ objective, onCompare }: { objective: Objective; onCompare: (ids: string[]) => void }) {
  const kit = KITS[objective].map(toolById).filter((t): t is CatalogTool => t !== null);
  const stack = `/stack-builder?${stackQuery(parseAnswers({ objective, features: DEFAULT_FEATURES[objective] }))}`;
  return (
    <div className="grid gap-4 border border-signal/40 bg-signal-ghost/15 p-4 md:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="text-[0.9375rem] font-semibold text-ink-50">Kit inicial para {objectiveLabel(objective).toLowerCase()}</p>
        <Link href={stack} className="text-[0.8125rem] text-signal underline underline-offset-2">
          Montar sob medida no Stack Builder
        </Link>
      </div>
      <ol className="flex flex-wrap gap-2">
        {kit.map((t, i) => (
          <li key={t.id}>
            <a href={`#ferramenta-${t.id}`} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[0.8125rem] text-ink-100 hover:border-white/25">
              <span className="font-mono text-[0.625rem] text-signal">{i + 1}</span>
              {t.name}
            </a>
          </li>
        ))}
      </ol>
      <p className="text-[0.75rem] text-ink-400">
        Na ordem em que costumam entrar no projeto.{" "}
        <button type="button" onClick={() => onCompare(kit.slice(0, 2).map((t) => t.id))} className="text-ink-300 underline underline-offset-2 hover:text-ink-100">
          Comparar os dois primeiros
        </button>
      </p>
    </div>
  );
}

function ToolCard({ tool: t, guideTitles, comparing, full, onCompare }: { tool: CatalogTool; guideTitles: Record<string, string>; comparing: boolean; full: boolean; onCompare: () => void }) {
  return (
    <article id={`ferramenta-${t.id}`} className={cn("card-glass flex h-full scroll-mt-24 flex-col gap-3 rounded-[22px] p-5", comparing && "border-signal/60")}>
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[1rem] font-semibold text-ink-50">{t.name}</h3>
          <p className="text-[0.75rem] text-ink-400">{CATEGORIES[t.category].label}</p>
        </div>
        <label className={cn("flex shrink-0 items-center gap-2 text-[0.75rem]", full && !comparing ? "cursor-not-allowed text-ink-600" : "cursor-pointer text-ink-300")}>
          <input type="checkbox" checked={comparing} disabled={full && !comparing} onChange={onCompare} className="size-3.5 accent-[#2dff85]" />
          Comparar
        </label>
      </header>
      <div className="flex flex-wrap gap-1.5">
        <Badge tone={t.cost === "gratis" || t.cost === "incluso" ? "signal" : "plain"}>{COSTS[t.cost].label}</Badge>
        <Badge>{LEVELS[t.level].label}</Badge>
        {t.br && <Badge>Bom no Brasil</Badge>}
      </div>
      <p className="text-[0.875rem] leading-relaxed text-pretty text-ink-200">{t.summary}</p>
      <dl className="grid gap-2 text-[0.8125rem] leading-relaxed">
        <div>
          <dt className="inline font-medium text-ink-100">Melhor para: </dt>
          <dd className="inline text-ink-300">{t.bestFor}</dd>
        </div>
        <div>
          <dt className="inline font-medium text-ink-100">Atenção: </dt>
          <dd className="inline text-ink-300">{t.watch}</dd>
        </div>
        <div>
          <dt className="inline font-medium text-ink-100">Quanto custa: </dt>
          <dd className="inline text-ink-300">{priceOf(t)}</dd>
        </div>
      </dl>
      {t.guides && t.guides.length > 0 && (
        <p className="text-[0.75rem] text-ink-400">
          Na Biblioteca:{" "}
          {t.guides.map((g, i) => (
            <span key={g}>
              {i > 0 && " · "}
              <Link href={guideHref(g)} className="text-ink-200 underline decoration-ink-600 underline-offset-2 hover:text-ink-50">
                {guideTitles[g] ?? g}
              </Link>
            </span>
          ))}
        </p>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-ink-800 pt-3 text-[0.75rem]">
        {linksOf(t).map((l) => (
          <ExtLink key={l.label} href={l.href} external={l.external} className="text-ink-300 hover:text-ink-50">
            {l.label}
          </ExtLink>
        ))}
        <Link
          href={agentHref(`Estou pensando em usar ${t.name} no meu projeto: [descreva o projeto]. Vale a pena? Quais cuidados devo ter e quanto devo gastar no começo?`)}
          className="ml-auto text-signal hover:underline"
        >
          Perguntar ao Agente
        </Link>
      </div>
    </article>
  );
}

function Comparison({ tools, onRemove, onClear }: { tools: CatalogTool[]; onRemove: (id: string) => void; onClear: () => void }) {
  const cols = { gridTemplateColumns: `repeat(${tools.length}, minmax(0, 1fr))` };
  const preset = COMPARISONS.find((c) => c.tools.length === tools.length && c.tools.every((id) => tools.some((t) => t.id === id)));
  const rows: { label: string; cell: (t: CatalogTool) => React.ReactNode }[] = [
    { label: "Categoria", cell: (t) => CATEGORIES[t.category].label },
    { label: "Quanto custa", cell: (t) => <><span className="text-ink-100">{COSTS[t.cost].label}</span> · {priceOf(t)}</> },
    { label: "Nível", cell: (t) => LEVELS[t.level].label },
    { label: "Melhor para", cell: (t) => t.bestFor },
    { label: "Atenção", cell: (t) => t.watch },
    { label: "Vender no Brasil", cell: (t) => (t.br ? "Bom (Pix, português ou suporte local)" : "Funciona; confira meios de pagamento e idioma") },
    {
      label: "Links",
      cell: (t) => (
        <span className="flex flex-wrap gap-x-3 gap-y-1">
          {linksOf(t).map((l) => (
            <ExtLink key={l.label} href={l.href} external={l.external} className="text-ink-300 underline decoration-ink-600 underline-offset-2 hover:text-ink-50">
              {l.label}
            </ExtLink>
          ))}
        </span>
      ),
    },
  ];
  return (
    <section id="comparacao" aria-labelledby="comparacao-titulo" className="grid scroll-mt-24 gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="comparacao-titulo" className="label-sys text-ink-400">
          Comparação lado a lado
        </h2>
        <button type="button" onClick={onClear} className="text-[0.8125rem] text-ink-400 underline underline-offset-2 hover:text-ink-100">
          Limpar comparação
        </button>
      </div>
      <div className="card-glass overflow-hidden rounded-[22px]">
        <div className="grid gap-3 border-b border-white/[0.06] p-3 md:p-4" style={cols}>
          {tools.map((t) => (
            <div key={t.id} className="flex min-w-0 items-start justify-between gap-2">
              <p className="min-w-0 text-[0.9375rem] font-semibold break-words text-ink-50">{t.name}</p>
              <button type="button" onClick={() => onRemove(t.id)} aria-label={`Tirar ${t.name} da comparação`} className="shrink-0 text-ink-400 hover:text-danger">
                ×
              </button>
            </div>
          ))}
        </div>
        {rows.map((r) => (
          <div key={r.label} className="border-b border-ink-800 p-3 last:border-0 md:p-4">
            <p className="label-sys mb-2 text-[0.625rem] text-ink-400">{r.label}</p>
            <div className="grid gap-3 text-[0.8125rem] leading-relaxed text-ink-300" style={cols}>
              {tools.map((t) => (
                <div key={t.id} className="min-w-0 break-words">
                  {r.cell(t)}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="flex flex-wrap gap-x-5 gap-y-2 text-[0.8125rem]">
        <Link
          href={agentHref(`Compare ${tools.map((t) => t.name).join(", ")} para o meu projeto: [descreva o projeto]. Quero saber custo para começar, facilidade, limites e qual você escolheria.`)}
          className="text-signal underline underline-offset-2"
        >
          Decidir com o Agente FORGE
        </Link>
        {preset?.guide && (
          <Link href={guideHref(preset.guide)} className="text-ink-200 underline underline-offset-2 hover:text-ink-50">
            Ler o comparativo na Biblioteca
          </Link>
        )}
      </p>
    </section>
  );
}
