import type { ModuleDefinition } from "@/types/forge";

export const modules: ModuleDefinition[] = [
  {
    id: "learn",
    code: "M.01",
    name: "LEARN",
    label: "Conhecimento e guias",
    description:
      "Guias práticos, trilhas e uma biblioteca de referência. Conhecimento organizado para ser aplicado, não apenas consumido.",
    glyph: "learn",
    areas: ["biblioteca"],
    connects: ["build", "stack", "agent"],
  },
  {
    id: "build",
    code: "M.02",
    name: "BUILD",
    label: "Construção de projetos",
    description:
      "O espaço onde a ideia vira projeto: etapas, progresso e tudo o que você está construindo em um só lugar.",
    glyph: "build",
    areas: ["painel", "projetos"],
    connects: ["learn", "stack", "lab", "agent", "projects"],
  },
  {
    id: "lab",
    code: "M.03",
    name: "LAB",
    label: "Experimentação com APIs e tecnologias",
    description:
      "Ambientes para testar modelos, APIs e integrações antes de colocar em produção. Errar barato, aprender rápido.",
    glyph: "lab",
    areas: ["laboratorios"],
    connects: ["build", "stack", "agent"],
  },
  {
    id: "agent",
    code: "M.04",
    name: "AGENT",
    label: "Assistente inteligente",
    description:
      "O Agente FORGE conhece o seu projeto e o acervo da plataforma. Ajuda a planejar, decidir e destravar cada etapa.",
    glyph: "spark",
    areas: ["agente"],
    connects: ["learn", "build", "lab", "prospect", "stack", "projects"],
  },
  {
    id: "prospect",
    code: "M.05",
    name: "PROSPECT",
    label: "Prospecção comercial",
    description:
      "Do produto pronto ao primeiro cliente: listas, abordagens e acompanhamento de oportunidades com apoio de IA.",
    glyph: "prospect",
    areas: ["prospeccao", "funil", "cobrancas"],
    connects: ["agent", "projects"],
  },
  {
    id: "stack",
    code: "M.06",
    name: "STACK",
    label: "Arquitetura e ferramentas",
    description:
      "Quais tecnologias usar, como elas se conectam e quanto custam. Decisões de arquitetura com critério.",
    glyph: "stack",
    areas: ["stack-builder", "ferramentas"],
    connects: ["learn", "build", "lab"],
  },
  {
    id: "projects",
    code: "M.07",
    name: "PROJECTS",
    label: "Projetos reais",
    description:
      "Produtos reais documentados do problema ao deploy. Referência concreta do que é possível construir.",
    glyph: "projects",
    areas: ["projetos"],
    connects: ["build", "prospect", "agent"],
  },
];
