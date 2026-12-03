"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { buttonClass } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { useEffect, useMemo, useRef, useState } from "react";
import { categories, formats, levels, objectives, technologies, timeBuckets, tools } from "@/content/taxonomy";
import {
  activeFilterCount,
  facetCounts,
  parseQuery,
  runQuery,
  serializeQuery,
  sortLabels,
  type FacetKey,
  type LibraryQuery,
  type SortId,
} from "@/domain/library/query";
import { track } from "@/integrations/analytics";
import { cn } from "@/lib/utils/cn";
import type { LibraryIndexEntry } from "@/types/library";
import { DocRow } from "../shared";
import { useFavorites } from "../state/local-store";
import { EmptyState } from "@/components/ui/EmptyState";

const facetMeta: Record<FacetKey, { label: string; options: Record<string, { label: string }>; collapsed?: number }> = {
  format: { label: "Formato", options: formats },
  category: { label: "Categoria", options: categories },
  level: { label: "Nível", options: levels },
  time: { label: "Tempo", options: timeBuckets },
  objective: { label: "Objetivo", options: objectives, collapsed: 5 },
  technology: { label: "Tecnologia", options: technologies, collapsed: 6 },
  tool: { label: "Ferramenta", options: tools, collapsed: 6 },
};

interface LibraryCatalogProps {
  entries: LibraryIndexEntry[];
  /** Etiquetas "Aberto"/"Assinantes" para quem não assina (vem do servidor). */
  badges?: Record<string, "aberto" | "assinantes">;
}

export function LibraryCatalog({ entries, badges = {} }: LibraryCatalogProps) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const favorites = useFavorites();
  const favSet = useMemo(() => new Set(favorites.values), [favorites.values]);

  const query = useMemo(() => parseQuery(new URLSearchParams(params.toString())), [params]);

  const [text, setText] = useState(query.q);
  const [sheet, setSheet] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const commit = (next: LibraryQuery) => {
    const qs = serializeQuery(next);
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  // busca com debounce para a URL
  useEffect(() => {
    if (text === query.q) return;
    const t = setTimeout(() => {
      commit({ ...query, q: text });
      if (text.trim()) track({ name: "library_search", props: { q: text.trim().slice(0, 60) } });
    }, 280);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  // atalho "/" para buscar
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) && !el.isContentEditable) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const results = useMemo(() => runQuery(entries, query, favSet), [entries, query, favSet]);
  const counts = useMemo(() => facetCounts(entries, query, favSet), [entries, query, favSet]);
  const filters = activeFilterCount(query);
  const pristine = !query.q && filters === 0 && query.sort === "populares";
  const [featured, ...rest] = results;

  const toggle = (key: FacetKey, value: string) => {
    const list = query[key] as string[];
    const next = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
    commit({ ...query, [key]: next });
    track({ name: "library_filter", props: { facet: key, value } });
  };
  const clearAll = () => {
    setText("");
    commit({ ...query, q: "", format: [], category: [], level: [], time: [], objective: [], technology: [], tool: [], favorites: false });
  };

  const facets = Object.keys(facetMeta) as FacetKey[];

  const panel = (
    <div className="space-y-5">
      <label className="row-3d flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5" data-on={query.favorites || undefined}>
        <span className="flex items-center gap-2.5 text-[0.8125rem] text-ink-100">
          <span aria-hidden="true" className="grid grid-cols-3 gap-px">
            {[0, 1, 0, 1, 1, 1, 0, 1, 0].map((c, i) => (
              <i key={i} className={cn("block size-[3px] rounded-[1px]", c ? (query.favorites ? "bg-signal" : "bg-ink-400") : "bg-transparent")} />
            ))}
          </span>
          Meus favoritos
        </span>
        <span className="flex items-center gap-2">
          <span className="font-mono text-[0.6875rem] text-ink-400">{favorites.values.length}</span>
          <input type="checkbox" className="peer sr-only" checked={query.favorites} onChange={() => commit({ ...query, favorites: !query.favorites })} />
          <span aria-hidden="true" className={cn("flex h-4 w-7 items-center rounded-full p-0.5 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-signal", query.favorites ? "justify-end bg-signal" : "bg-ink-700")}>
            <i className="block size-3 rounded-full bg-ink-950" />
          </span>
        </span>
      </label>
      {facets.map((key) => (
        <FacetGroup key={key} facet={key} selected={query[key] as string[]} counts={counts[key]} onToggle={(v) => toggle(key, v)} />
      ))}
    </div>
  );

  return (
    <div>
      {/* busca */}
      <div className="relative">
        <label htmlFor="biblioteca-busca" className="sr-only">
          Buscar na Biblioteca
        </label>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 left-5 size-[18px] -translate-y-1/2 text-ink-400">
          <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="m16 16 4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <input
          ref={searchRef}
          id="biblioteca-busca"
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Buscar por tarefa, tecnologia ou ferramenta…"
          autoComplete="off"
          className="well-3d h-14 w-full rounded-2xl pr-14 pl-12 text-[0.9375rem] text-ink-50 outline-none placeholder:text-ink-500 md:text-base"
        />
        <kbd className="chip-3d pointer-events-none absolute top-1/2 right-4 hidden -translate-y-1/2 rounded-lg px-2 py-0.5 font-mono text-[0.6875rem] text-ink-300 md:block">/</kbd>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[16rem_minmax(0,1fr)] xl:gap-8">
        {/* filtros (desktop) */}
        <aside aria-label="Filtros" className="hidden lg:block">
          <div className="card-3d rounded-[24px] p-4">{panel}</div>
        </aside>

        <div className="min-w-0">
          {/* barra de resultados */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
            <p className="text-[0.875rem] text-ink-300" aria-live="polite">
              <span className="font-semibold text-ink-50 tabular-nums">{results.length}</span> {results.length === 1 ? "conteúdo" : "conteúdos"}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSheet(true)}
                className={buttonClass("secondary", "sm", "lg:hidden")}
              >
                Filtros
                {filters > 0 && <span className="rounded-full bg-signal px-1.5 text-[0.6875rem] font-semibold text-void">{filters}</span>}
              </button>
              <div className="w-44">
                <Select
                  label="Ordenar"
                  value={query.sort}
                  options={(Object.keys(sortLabels) as SortId[]).map((s) => ({ value: s, label: sortLabels[s] }))}
                  onChange={(v) => commit({ ...query, sort: v })}
                  className="h-9 rounded-xl text-[0.75rem]"
                />
              </div>
            </div>
          </div>

          {/* filtros ativos */}
          {(filters > 0 || query.q) && (
            <div className="flex flex-wrap items-center gap-2 pb-4">
              {query.q && <Chip label={`“${query.q}”`} onRemove={() => setText("")} />}
              {query.favorites && <Chip label="Favoritos" onRemove={() => commit({ ...query, favorites: false })} />}
              {facets.flatMap((key) =>
                (query[key] as string[]).map((v) => <Chip key={`${key}-${v}`} label={facetMeta[key].options[v]?.label ?? v} onRemove={() => toggle(key, v)} />),
              )}
              <button type="button" onClick={clearAll} className="ml-1 text-[0.8125rem] text-ink-300 underline-offset-2 hover:text-ink-50 hover:underline">
                Limpar tudo
              </button>
            </div>
          )}

          {results.length === 0 ? (
            <div className="card-3d rounded-[24px] py-10">
              <EmptyState
                icon="biblioteca"
                title="Nada encontrado."
                action={
                  <button type="button" onClick={clearAll} className={buttonClass("secondary", "sm")}>
                    Limpar filtros
                  </button>
                }
              >
                {query.favorites && !favorites.values.length ? "Você ainda não favoritou nenhum conteúdo." : "Tente outros termos ou remova alguns filtros."}
              </EmptyState>
            </div>
          ) : (
            <div className="grid gap-3">
              {pristine && featured ? (
                <>
                  <p className="eyebrow inline-flex items-center gap-3 text-signal">
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-signal shadow-[0_0_14px_2px_rgb(45_255_133/0.7)]" />
                    Comece por aqui
                  </p>
                  <DocRow entry={featured} featured badge={badges[featured.slug]} />
                  {rest.map((e) => (
                    <DocRow key={e.slug} entry={e} badge={badges[e.slug]} />
                  ))}
                </>
              ) : (
                results.map((e) => <DocRow key={e.slug} entry={e} badge={badges[e.slug]} />)
              )}
            </div>
          )}
        </div>
      </div>

      {/* filtros (mobile) */}
      <div
        className={cn("fixed inset-0 z-[60] bg-void/70 backdrop-blur-sm transition-opacity lg:hidden", sheet ? "opacity-100" : "pointer-events-none opacity-0")}
        onClick={() => setSheet(false)}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-label="Filtros"
        aria-hidden={!sheet}
        inert={!sheet}
        className={cn(
          "fixed inset-x-0 bottom-0 z-[70] flex max-h-[85svh] flex-col rounded-t-[28px] border-t border-white/10 bg-[linear-gradient(180deg,#121714,#070908)] shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] transition-transform duration-500 ease-(--ease-forge) lg:hidden",
          sheet ? "translate-y-0" : "translate-y-full",
        )}
      >
        <div className="flex items-center justify-between border-b border-white/[0.06] px-(--gutter) py-4">
          <p className="text-[1rem] font-semibold text-ink-50">Filtros</p>
          <button type="button" onClick={clearAll} className="text-[0.8125rem] text-ink-300 hover:text-ink-50">
            Limpar
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-(--gutter) py-5">{panel}</div>
        <div className="border-t border-white/[0.06] p-(--gutter) pb-[calc(var(--gutter)+env(safe-area-inset-bottom))]">
          <button type="button" onClick={() => setSheet(false)} className={buttonClass("primary", "md", "w-full justify-center")}>
            Ver {results.length} {results.length === 1 ? "resultado" : "resultados"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Chip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <button
      type="button"
      onClick={onRemove}
      className="chip-3d group inline-flex h-8 items-center gap-2 rounded-full px-3 text-[0.75rem] text-ink-100"
      aria-label={`Remover filtro ${label}`}
    >
      {label}
      <span aria-hidden="true" className="text-ink-400 group-hover:text-ink-50">
        ×
      </span>
    </button>
  );
}

function FacetGroup({
  facet,
  selected,
  counts,
  onToggle,
}: {
  facet: FacetKey;
  selected: string[];
  counts: Record<string, number>;
  onToggle: (v: string) => void;
}) {
  const meta = facetMeta[facet];
  const [expanded, setExpanded] = useState(false);
  const options = Object.entries(meta.options)
    .map(([id, o]) => ({ id, label: o.label, count: counts[id] ?? 0, on: selected.includes(id) }))
    .filter((o) => o.count > 0 || o.on);
  if (!options.length) return null;
  const limit = meta.collapsed ?? Infinity;
  const visible = expanded ? options : options.slice(0, limit);

  return (
    <fieldset>
      <legend className="mb-2 text-[0.75rem] font-medium text-ink-300">{meta.label}</legend>
      <ul className="space-y-px">
        {visible.map((o) => (
          <li key={o.id}>
            <label className="group flex cursor-pointer items-center gap-3 rounded-lg px-1.5 py-1.5 text-[0.8125rem] transition-colors hover:bg-white/[0.04]">
              <input type="checkbox" checked={o.on} onChange={() => onToggle(o.id)} className="peer sr-only" />
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-4 shrink-0 items-center justify-center rounded-[5px] border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-signal",
                  o.on ? "border-signal bg-signal shadow-[0_0_10px_rgb(45_255_133/0.45)]" : "border-white/20 bg-black/30 shadow-[inset_0_1px_2px_rgb(0_0_0/0.6)] group-hover:border-white/35",
                )}
              >
                {o.on && (
                  <svg viewBox="0 0 12 12" className="size-2.5 text-void">
                    <path d="m2.5 6.2 2.3 2.3 4.7-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>
              <span className={cn("flex-1 transition-colors", o.on ? "text-ink-50" : "text-ink-300 group-hover:text-ink-100")}>{o.label}</span>
              <span className="text-[0.75rem] text-ink-500 tabular-nums">{o.count}</span>
            </label>
          </li>
        ))}
      </ul>
      {options.length > limit && (
        <button type="button" onClick={() => setExpanded((v) => !v)} className="mt-1 px-1.5 text-[0.75rem] text-signal underline-offset-2 hover:underline">
          {expanded ? "Mostrar menos" : `Mostrar mais (${options.length - limit})`}
        </button>
      )}
    </fieldset>
  );
}
