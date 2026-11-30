/**
 * Filtros do catálogo de Ferramentas: lidos do endereço (link compartilhável) e aplicados
 * na lista. Módulo puro: testável.
 */
import { OBJECTIVES, type Objective } from "../stack/catalog.ts";
import { CATALOG, CATEGORIES, type CatalogTool, type Category, type Cost, COSTS, type Level, LEVELS } from "./catalog.ts";

export interface Filters {
  q: string;
  category: Category | null;
  cost: Cost | null;
  level: Level | null;
  objective: Objective | null;
  br: boolean;
  compare: string[];
}

export const EMPTY: Filters = { q: "", category: null, cost: null, level: null, objective: null, br: false, compare: [] };
export const MAX_COMPARE = 3;

const oneOf = <T extends string>(v: unknown, keys: readonly string[]): T | null => (typeof v === "string" && keys.includes(v) ? (v as T) : null);
const ids = new Set(CATALOG.map((t) => t.id));

/** Filtros válidos a partir do endereço (qualquer valor estranho é ignorado). */
export function parseFilters(q: URLSearchParams | Record<string, string | string[] | undefined>): Filters {
  const get = (k: string) => (q instanceof URLSearchParams ? q.get(k) : typeof q[k] === "string" ? (q[k] as string) : null);
  return {
    q: (get("busca") ?? "").slice(0, 60),
    category: oneOf<Category>(get("categoria"), Object.keys(CATEGORIES)),
    cost: oneOf<Cost>(get("custo"), Object.keys(COSTS)),
    level: oneOf<Level>(get("nivel"), Object.keys(LEVELS)),
    objective: oneOf<Objective>(get("projeto"), OBJECTIVES.map((o) => o.id)),
    br: get("brasil") === "1",
    compare: [...new Set((get("comparar") ?? "").split(",").filter((id) => ids.has(id)))].slice(0, MAX_COMPARE),
  };
}

export function toQuery(f: Filters): string {
  const q = new URLSearchParams();
  if (f.q.trim()) q.set("busca", f.q.trim());
  if (f.category) q.set("categoria", f.category);
  if (f.cost) q.set("custo", f.cost);
  if (f.level) q.set("nivel", f.level);
  if (f.objective) q.set("projeto", f.objective);
  if (f.br) q.set("brasil", "1");
  if (f.compare.length) q.set("comparar", f.compare.join(","));
  return q.toString();
}

/** Sem acento e em minúsculas, para a busca achar "automacao" e "Automação". */
const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Ferramentas que passam nos filtros (sem a categoria, para contar por categoria). */
export function matches(t: CatalogTool, f: Filters, ignore?: "category"): boolean {
  if (ignore !== "category" && f.category && t.category !== f.category) return false;
  if (f.cost && t.cost !== f.cost) return false;
  if (f.level && t.level !== f.level) return false;
  if (f.objective && !t.objectives.includes(f.objective)) return false;
  if (f.br && !t.br) return false;
  const q = fold(f.q.trim());
  if (q) {
    const hay = fold([t.name, t.summary, t.bestFor, CATEGORIES[t.category].label].join(" "));
    if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
  }
  return true;
}

export function filterTools(f: Filters, list: CatalogTool[] = CATALOG): CatalogTool[] {
  return list.filter((t) => matches(t, f));
}

/** Quantas ferramentas cada categoria teria com os outros filtros atuais. */
export function categoryCounts(f: Filters, list: CatalogTool[] = CATALOG): Record<Category, number> {
  const counts = Object.fromEntries(Object.keys(CATEGORIES).map((c) => [c, 0])) as Record<Category, number>;
  for (const t of list) if (matches(t, f, "category")) counts[t.category]++;
  return counts;
}

export const toolById = (id: string) => CATALOG.find((t) => t.id === id) ?? null;
