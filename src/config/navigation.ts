import type { AreaId } from "@/types/forge";

/** Agrupamento da sidebar da plataforma, pelo que a pessoa vai fazer. */
export const platformNav: { label: string; items: AreaId[] }[] = [
  { label: "Seu espaço", items: ["painel", "projetos"] },
  { label: "Clientes", items: ["prospeccao", "cobrancas", "agente"] },
  { label: "Aprender e construir", items: ["biblioteca", "stack-builder", "ferramentas", "laboratorios"] },
];

/** Nome do grupo de uma área (rótulo acima do título das telas). */
export function navGroupOf(id: AreaId): string | null {
  return platformNav.find((g) => g.items.includes(id))?.label ?? null;
}

/** Tab bar inferior no mobile: 4 destinos + "mais". */
export const mobileTabs: AreaId[] = ["painel", "projetos", "prospeccao", "agente"];
