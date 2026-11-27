import type { PlanDefinition } from "@/types/forge";

/**
 * Estrutura preliminar de planos. Preços ainda não definidos (`price: null`
 * exibe "Em breve"). Os módulos listados determinam a matriz de acesso.
 */
export const plans: PlanDefinition[] = [
  {
    id: "explorer",
    name: "Explorer",
    tagline: "Para conhecer o sistema e dar os primeiros passos.",
    price: null,
    access: "member",
    modules: ["learn", "projects"],
    features: ["Guias introdutórios", "Biblioteca essencial", "Acesso aos cases publicados", "Painel pessoal"],
  },
  {
    id: "builder",
    name: "Builder",
    tagline: "Para quem está construindo um projeto agora.",
    price: null,
    access: "builder",
    modules: ["learn", "build", "lab", "stack", "agent", "projects"],
    features: [
      "Todos os guias e trilhas",
      "Stack Builder e catálogo de ferramentas",
      "Laboratórios de APIs e modelos",
      "Agente FORGE com contexto do projeto",
    ],
    highlight: true,
  },
  {
    id: "forge",
    name: "Forge",
    tagline: "Para transformar o que foi construído em operação.",
    price: null,
    access: "pro",
    modules: ["learn", "build", "lab", "agent", "prospect", "stack", "projects"],
    features: [
      "Tudo do Builder",
      "Módulo de prospecção comercial",
      "Projetos ilimitados",
      "Acesso antecipado a novos módulos",
    ],
  },
];
