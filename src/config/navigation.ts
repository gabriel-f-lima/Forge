import type { AreaId, ModuleId } from "@/types/forge";

/** Itens do cabeçalho público (desktop). O menu mobile mostra todas as áreas. */
export const primaryNav: AreaId[] = ["explorar", "biblioteca", "ferramentas", "laboratorios", "agente", "planos"];

/** Agrupamento da sidebar da plataforma, por módulo. */
export const platformNav: { label: string; module: ModuleId | null; items: AreaId[] }[] = [
  { label: "Espaço", module: "build", items: ["painel", "projetos"] },
  { label: "Learn", module: "learn", items: ["biblioteca"] },
  { label: "Stack", module: "stack", items: ["stack-builder", "ferramentas"] },
  { label: "Lab", module: "lab", items: ["laboratorios"] },
  { label: "Agent", module: "agent", items: ["agente"] },
  { label: "Prospect", module: "prospect", items: ["prospeccao"] },
];

/** Tab bar inferior no mobile: 4 destinos + "mais". */
export const mobileTabs: AreaId[] = ["painel", "biblioteca", "agente", "projetos"];
