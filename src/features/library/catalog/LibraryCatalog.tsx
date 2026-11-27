"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { MatrixGlyph } from "@/components/matrix/MatrixGlyph";
import { categories, formats, levels, objectives, technologies, timeBuckets, tools, type FormatId } from "@/content/taxonomy";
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
  /** Fixa um formato (ex.: a área Guias mostra só guias). */
  lockedFormat?: FormatId;
}

export function LibraryCatalog({ entries, lockedFormat }: LibraryCatalogProps) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const favorites = useFavorites();
  const favSet = useMemo(() => new Set(favorites.values), [favorites.values]);

  const query = useMemo(() => {
    const q = parseQuery(new URLSearchParams(params.toString()));
    if (lockedFormat) q.format = [lockedFormat];
    return q;
  }, [params, lockedFormat]);

  const [text, setText] = useState(query.q);
  const [sheet, setSheet] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const commit = (next: LibraryQuery) => {
    const clean = lockedFormat ? { ...next, format: [] } : next;
    const qs = serializeQuery(clean);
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
  const filters = activeFilterCount(query) - (lockedFormat ? 1 : 0);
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

  const facets = (Object.keys(facetMeta) as FacetKey[]).filter((k) => !(lockedFormat && k === "format"));

  const panel = (
    <div className="space-y-7">
      <label className="flex cursor-pointer items-center justify-between gap-3 border border-ink-700 px-3 py-2.5">
        <span className="flex items-center gap-2.5 text-[0.8125rem] text-ink-100">
          <span aria-hidden="true" className="grid grid-cols-3 gap-px">
            {[0, 1, 0, 1, 1, 1, 0, 1, 0].map((c, i) => (
              <i key={i} className={cn("block size-[3px]", c ? (query.favorites ? "bg-signal" : "bg-ink-400") : "bg-transparent")} />
            ))}
          </span>
          Meus favoritos
        </span>
        <span className="flex items-center gap-2">
          <span className="font-mono text-[0.6875rem] text-ink-500">{favorites.values.length}</span>
          <input type="checkbox" className="peer sr-only" checked={query.favorites} onChange={() => commit({ ...query, favorites: !query.favorites })} />
          <span aria-hidden="true" className={cn("flex h-4 w-7 items-center p-0.5 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-signal", query.favorites ? "justify-end bg-signal" : "bg-ink-700")}>
            <i className="block size-3 bg-ink-950" />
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
        <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 grid -translate-y-1/2 grid-cols-3 gap-px">
          {[1, 1, 1, 1, 0, 1, 1, 1, 1].map((c, i) => (
            <i key={i} className={cn("block size-[3px]", c ? "bg-ink-400" : "bg-transparent")} />
          ))}
        </span>
        <input
          ref={searchRef}
          id="biblioteca-busca"
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Buscar por tarefa, tecnologia ou ferramenta…"
          autoComplete="off"
          className="h-14 w-full border border-ink-600 bg-ink-950 pr-14 pl-11 text-[0.9375rem] text-ink-50 outline-none transition-colors placeholder:text-ink-500 focus:border-signal md:h-16 md:text-base"
        />
        <kbd className="pointer-events-none absolute top-1/2 right-4 hidden -translate-y-1/2 border border-ink-600 px-1.5 font-mono text-[0.6875rem] text-ink-500 md:block">/</kbd>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[15rem_minmax(0,1fr)] xl:gap-14">
        {/* filtros (desktop) */}
        <aside aria-label="Filtros" className="hidden lg:block">
          <div className="sticky top-[calc(var(--header-h)+1.5rem)] max-h-[calc(100svh-var(--header-h)-3rem)] overflow-y-auto pr-2 pb-6">{panel}</div>
        </aside>

        <div className="min-w-0">
          {/* barra de resultados */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-700 pb-3">
            <p className="label-sys text-[0.5625rem] text-ink-400" aria-live="polite">
              <span className="text-ink-50">{results.length}</span> {results.length === 1 ? "conteúdo" : "conteúdos"}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSheet(true)}
                className="label-sys flex h-9 items-center gap-2 border border-ink-600 px-3 text-[0.5625rem] text-ink-100 lg:hidden"
              >
                Filtros
                {filters > 0 && <span className="bg-signal px-1.5 text-void">{filters}</span>}
              </button>
              <label htmlFor="biblioteca-ordem" className="sr-only">
                Ordenar
              </label>
              <select
                id="biblioteca-ordem"
                value={query.sort}
                onChange={(e) => commit({ ...query, sort: e.target.value as SortId })}
                className="h-9 border border-ink-600 bg-ink-950 px-2 text-[0.75rem] text-ink-100 outline-none focus:border-signal"
              >
                {(Object.keys(sortLabels) as SortId[]).map((s) => (
                  <option key={s} value={s}>
                    {sortLabels[s]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* filtros ativos */}
          {(filters > 0 || query.q) && (
            <div className="flex flex-wrap items-center gap-2 border-b border-ink-700 py-3">
              {query.q && <Chip label={`“${query.q}”`} onRemove={() => setText("")} />}
              {query.favorites && <Chip label="Favoritos" onRemove={() => commit({ ...query, favorites: false })} />}
              {facets.flatMap((key) =>
                (query[key] as string[]).map((v) => <Chip key={`${key}-${v}`} label={facetMeta[key].options[v]?.label ?? v} onRemove={() => toggle(key, v)} />),
              )}
              <button type="button" onClick={clearAll} className="label-sys ml-1 text-[0.5625rem] text-ink-400 hover:text-ink-50">
                Limpar tudo
              </button>
            </div>
          )}

          {results.length === 0 ? (
            <div className="flex flex-col items-center gap-5 border-b border-ink-700 py-20 text-center">
              <MatrixGlyph glyph="explore" cell={6} gap={2} />
              <div>
                <p className="font-display text-2xl text-ink-50">Nada encontrado.</p>
                <p className="mt-2 text-sm text-ink-400">
                  {query.favorites && !favorites.values.length ? "Você ainda não favoritou nenhum conteúdo." : "Tente outros termos ou remova alguns filtros."}
                </p>
              </div>
              <button type="button" onClick={clearAll} className="label-sys h-9 border border-ink-600 px-4 text-[0.5625rem] text-ink-100 hover:border-signal hover:text-signal">
                Limpar filtros
              </button>
            </div>
          ) : (
            <div>
              {pristine && featured ? (
                <>
                  <p className="label-sys pt-5 text-[0.5625rem] text-signal">Comece por aqui</p>
                  <DocRow entry={featured} featured />
                  {rest.map((e) => (
                    <DocRow key={e.slug} entry={e} />
                  ))}
                </>
              ) : (
                results.map((e) => <DocRow key={e.slug} entry={e} />)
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
          "fixed inset-x-0 bottom-0 z-[70] flex max-h-[85svh] flex-col border-t border-ink-600 bg-ink-950 transition-transform duration-500 ease-(--ease-forge) lg:hidden",
          sheet ? "translate-y-0" : "translate-y-full",
        )}
      >
        <div className="flex items-center justify-between border-b border-ink-700 px-(--gutter) py-3">
          <p className="label-sys text-[0.5625rem] text-ink-300">Filtros</p>
          <button type="button" onClick={clearAll} className="label-sys text-[0.5625rem] text-ink-400">
            Limpar
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-(--gutter) py-5">{panel}</div>
        <div className="border-t border-ink-700 p-(--gutter) pb-[calc(var(--gutter)+env(safe-area-inset-bottom))]">
          <button type="button" onClick={() => setSheet(false)} className="h-12 w-full bg-signal text-sm font-semibold text-void">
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
      className="group inline-flex h-7 items-center gap-2 border border-ink-600 bg-ink-900 px-2.5 text-[0.75rem] text-ink-100 hover:border-ink-400"
      aria-label={`Remover filtro ${label}`}
    >
      {label}
      <span aria-hidden="true" className="text-ink-500 group-hover:text-ink-50">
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
      <legend className="label-sys mb-2.5 text-[0.5625rem] text-ink-500">{meta.label}</legend>
      <ul className="space-y-px">
        {visible.map((o) => (
          <li key={o.id}>
            <label className="group flex cursor-pointer items-center gap-3 py-1.5 text-[0.8125rem]">
              <input type="checkbox" checked={o.on} onChange={() => onToggle(o.id)} className="peer sr-only" />
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-3.5 shrink-0 items-center justify-center border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-signal",
                  o.on ? "border-signal bg-signal" : "border-ink-500 group-hover:border-ink-300",
                )}
              >
                {o.on && <i className="block size-1.5 bg-void" />}
              </span>
              <span className={cn("flex-1 transition-colors", o.on ? "text-ink-50" : "text-ink-300 group-hover:text-ink-100")}>{o.label}</span>
              <span className="font-mono text-[0.6875rem] text-ink-600">{o.count}</span>
            </label>
          </li>
        ))}
      </ul>
      {options.length > limit && (
        <button type="button" onClick={() => setExpanded((v) => !v)} className="label-sys mt-1.5 text-[0.5625rem] text-ink-500 hover:text-ink-100">
          {expanded ? "Mostrar menos" : `Mostrar mais (${options.length - limit})`}
        </button>
      )}
    </fieldset>
  );
}
