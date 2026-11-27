import {
  categories,
  formats,
  levels,
  objectives,
  technologies,
  timeBucketOf,
  tools,
  type CategoryId,
  type FormatId,
  type LevelId,
  type ObjectiveId,
  type TechnologyId,
  type TimeBucketId,
  type ToolId,
} from "@/content/taxonomy";
import type { LibraryIndexEntry } from "@/types/library";

/**
 * Consulta ao catálogo da Biblioteca: busca, filtros por faceta, contagem e ordenação.
 * Funções puras — usadas no cliente hoje, reutilizáveis num endpoint de busca amanhã.
 */

export type SortId = "populares" | "recentes" | "rapidos" | "nivel";

export interface LibraryQuery {
  q: string;
  format: FormatId[];
  category: CategoryId[];
  level: LevelId[];
  time: TimeBucketId[];
  objective: ObjectiveId[];
  technology: TechnologyId[];
  tool: ToolId[];
  favorites: boolean;
  sort: SortId;
}

export type FacetKey = "format" | "category" | "level" | "time" | "objective" | "technology" | "tool";

export const FACET_KEYS: FacetKey[] = ["format", "category", "level", "time", "objective", "technology", "tool"];

/** Nomes dos parâmetros na URL (em português, compartilháveis). */
export const PARAM: Record<FacetKey | "q" | "sort" | "favorites", string> = {
  q: "q",
  format: "formato",
  category: "categoria",
  level: "nivel",
  time: "tempo",
  objective: "objetivo",
  technology: "tecnologia",
  tool: "ferramenta",
  favorites: "favoritos",
  sort: "ordem",
};

export const sortLabels: Record<SortId, string> = {
  populares: "Mais populares",
  recentes: "Mais recentes",
  rapidos: "Mais rápidos",
  nivel: "Nível: iniciante primeiro",
};

const valid: Record<FacetKey, Record<string, unknown>> = {
  format: formats,
  category: categories,
  level: levels,
  time: { rapido: 1, medio: 1, longo: 1 },
  objective: objectives,
  technology: technologies,
  tool: tools,
};

export function emptyQuery(): LibraryQuery {
  return { q: "", format: [], category: [], level: [], time: [], objective: [], technology: [], tool: [], favorites: false, sort: "populares" };
}

export function parseQuery(params: URLSearchParams): LibraryQuery {
  const q = emptyQuery();
  q.q = params.get(PARAM.q)?.slice(0, 120) ?? "";
  for (const key of FACET_KEYS) {
    const raw = params.get(PARAM[key]);
    if (!raw) continue;
    (q[key] as string[]) = raw.split(",").filter((v) => v in valid[key]);
  }
  q.favorites = params.get(PARAM.favorites) === "1";
  const sort = params.get(PARAM.sort);
  if (sort && sort in sortLabels) q.sort = sort as SortId;
  return q;
}

export function serializeQuery(query: LibraryQuery): string {
  const p = new URLSearchParams();
  if (query.q.trim()) p.set(PARAM.q, query.q.trim());
  for (const key of FACET_KEYS) if (query[key].length) p.set(PARAM[key], query[key].join(","));
  if (query.favorites) p.set(PARAM.favorites, "1");
  if (query.sort !== "populares") p.set(PARAM.sort, query.sort);
  return p.toString();
}

export function activeFilterCount(query: LibraryQuery): number {
  return FACET_KEYS.reduce((n, k) => n + query[k].length, 0) + (query.favorites ? 1 : 0);
}

// ───────────────────────────────────────────── busca

export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

function haystack(e: LibraryIndexEntry) {
  return {
    title: normalize(e.title),
    keywords: normalize((e.keywords ?? []).join(" ")),
    description: normalize(e.description),
    taxonomy: normalize(
      [
        categories[e.category].label,
        formats[e.format].label,
        levels[e.level].label,
        ...e.technologies.map((t) => technologies[t].label),
        ...e.tools.map((t) => tools[t].label),
        ...e.objectives.map((o) => objectives[o].label),
      ].join(" "),
    ),
  };
}

/** Pontuação de relevância; 0 = não corresponde (todos os termos precisam aparecer). */
export function searchScore(e: LibraryIndexEntry, q: string): number {
  const terms = normalize(q).split(/\s+/).filter((t) => t.length > 1);
  if (!terms.length) return 1;
  const h = haystack(e);
  let score = 0;
  for (const t of terms) {
    const s = (h.title.includes(t) ? 6 : 0) + (h.keywords.includes(t) ? 3 : 0) + (h.description.includes(t) ? 2 : 0) + (h.taxonomy.includes(t) ? 1 : 0);
    if (!s) return 0;
    score += s;
  }
  return score;
}

// ───────────────────────────────────────────── filtros

function facetValues(e: LibraryIndexEntry, key: FacetKey): string[] {
  switch (key) {
    case "format":
      return [e.format];
    case "category":
      return [e.category];
    case "level":
      return [e.level];
    case "time":
      return [timeBucketOf(e.minutes)];
    case "objective":
      return e.objectives;
    case "technology":
      return e.technologies;
    case "tool":
      return e.tools;
  }
}

function matches(e: LibraryIndexEntry, query: LibraryQuery, favorites: Set<string>, skip?: FacetKey): boolean {
  if (query.favorites && !favorites.has(e.slug)) return false;
  for (const key of FACET_KEYS) {
    if (key === skip || !query[key].length) continue;
    const values = facetValues(e, key);
    if (!(query[key] as string[]).some((v) => values.includes(v))) return false;
  }
  return true;
}

export function runQuery(entries: LibraryIndexEntry[], query: LibraryQuery, favorites: Set<string> = new Set()) {
  const scored = entries
    .map((e) => ({ e, score: searchScore(e, query.q) }))
    .filter(({ e, score }) => score > 0 && matches(e, query, favorites));

  const published = (e: LibraryIndexEntry) => (e.status === "publicado" ? 0 : 1);
  scored.sort((a, b) => {
    // conteúdo publicado sempre antes do que está em produção
    const pub = published(a.e) - published(b.e);
    if (pub) return pub;
    if (query.q.trim() && b.score !== a.score) return b.score - a.score;
    switch (query.sort) {
      case "recentes":
        return b.e.updatedAt.localeCompare(a.e.updatedAt);
      case "rapidos":
        return a.e.minutes - b.e.minutes;
      case "nivel":
        return levels[a.e.level].rank - levels[b.e.level].rank || b.e.popularity - a.e.popularity;
      default:
        return b.e.popularity - a.e.popularity;
    }
  });
  return scored.map(({ e }) => e);
}

/**
 * Contagem por opção de cada faceta, considerando todos os outros filtros
 * ativos (padrão de busca facetada: cada grupo mostra o que ainda é possível).
 */
export function facetCounts(entries: LibraryIndexEntry[], query: LibraryQuery, favorites: Set<string> = new Set()) {
  const counts = {} as Record<FacetKey, Record<string, number>>;
  const searched = entries.filter((e) => searchScore(e, query.q) > 0);
  for (const key of FACET_KEYS) {
    const c: Record<string, number> = {};
    for (const e of searched) {
      if (!matches(e, query, favorites, key)) continue;
      for (const v of facetValues(e, key)) c[v] = (c[v] ?? 0) + 1;
    }
    counts[key] = c;
  }
  return counts;
}
