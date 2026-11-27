import type { GlyphId } from "@/lib/matrix/glyphs";
import type { BuildPathDefinition, BuildTypeId, ModuleDefinition, ModuleId } from "@/types/forge";

export interface ComposedStep {
  index: number;
  title: string;
  detail: string;
  module: Pick<ModuleDefinition, "id" | "name" | "code">;
}

export interface ComposedBuildPath {
  id: BuildTypeId;
  label: string;
  glyph: GlyphId;
  headline: string;
  slug: string;
  steps: ComposedStep[];
  stack: string[];
  complexity: number;
  modulesInvolved: Pick<ModuleDefinition, "id" | "name">[];
}

/**
 * Monta um caminho de construção a partir da definição editorial,
 * resolvendo módulos e calculando metadados exibidos na interface.
 */
export function composeBuildPath(def: BuildPathDefinition, modules: ModuleDefinition[]): ComposedBuildPath {
  const byId = new Map(modules.map((m) => [m.id, m]));
  const resolve = (id: ModuleId) => {
    const m = byId.get(id);
    if (!m) throw new Error(`Módulo desconhecido no caminho ${def.id}: ${id}`);
    return m;
  };

  const steps = def.steps.map((s, i) => {
    const m = resolve(s.module);
    return { index: i + 1, title: s.title, detail: s.detail, module: { id: m.id, name: m.name, code: m.code } };
  });

  const seen = new Set<ModuleId>();
  const modulesInvolved = steps
    .filter((s) => (seen.has(s.module.id) ? false : (seen.add(s.module.id), true)))
    .map((s) => ({ id: s.module.id, name: s.module.name }));

  return {
    id: def.id,
    label: def.label,
    glyph: def.glyph,
    headline: def.headline,
    slug: slugify(def.label),
    steps,
    stack: def.stack,
    complexity: def.complexity,
    modulesInvolved,
  };
}

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
