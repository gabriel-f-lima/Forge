import { areas } from "@/config/areas";
import type { AreaDefinition, AreaId, AreaScope, AreaStatus, ModuleId } from "@/types/forge";

export const statusLabels: Record<AreaStatus, string> = {
  available: "Disponível",
  building: "Em construção",
  planned: "Planejado",
};

export function areasByScope(scope: AreaScope): AreaDefinition[] {
  return areas.filter((a) => a.scope === scope);
}

export function areasByModule(module: ModuleId): AreaDefinition[] {
  return areas.filter((a) => a.module === module);
}

export function resolveAreas(ids: AreaId[]): AreaDefinition[] {
  return ids.map((id) => {
    const a = areas.find((x) => x.id === id);
    if (!a) throw new Error(`Área desconhecida: ${id}`);
    return a;
  });
}

/** Encontra a área ativa a partir do pathname (o prefixo mais longo vence). */
export function areaFromPath(pathname: string): AreaDefinition | undefined {
  return [...areas]
    .sort((a, b) => b.href.length - a.href.length)
    .find((a) => (a.href === "/" ? pathname === "/" : pathname === a.href || pathname.startsWith(`${a.href}/`)));
}
