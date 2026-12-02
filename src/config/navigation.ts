import type { AreaId } from "@/types/forge";

/** Agrupamento da sidebar da plataforma, pelo que a pessoa vai fazer. */
export const platformNav: { label: string; items: AreaId[] }[] = [
  { label: "Seu espaço", items: ["painel", "projetos"] },
  { label: "Clientes", items: ["prospeccao", "funil", "cobrancas", "agente"] },
  { label: "Aprender e construir", items: ["biblioteca", "stack-builder", "ferramentas", "laboratorios"] },
];

/** Nome do grupo de uma área (rótulo acima do título das telas). */
export function navGroupOf(id: AreaId): string | null {
  return platformNav.find((g) => g.items.includes(id))?.label ?? null;
}

/** Descrição curta de cada área (menu "Mais" do celular e outros atalhos). */
export const areaHints: Partial<Record<AreaId, string>> = {
  painel: "Resumo e próximo passo",
  projetos: "Seus sites e versões",
  prospeccao: "Ache clientes sem site",
  funil: "Acompanhe cada cliente",
  cobrancas: "Receba pelo seu Asaas",
  agente: "Pergunte à IA da FORGE",
  biblioteca: "Guias e referências",
  "stack-builder": "Monte a stack do projeto",
  ferramentas: "Ferramentas e preços",
  laboratorios: "Teste prompts e APIs",
};

/** Tab bar inferior no mobile: 4 destinos + "mais". */
export const mobileTabs: AreaId[] = ["painel", "projetos", "prospeccao", "agente"];
