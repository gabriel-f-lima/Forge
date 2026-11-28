import type { PlanDefinition } from "@/types/forge";

/**
 * Dois planos, as mesmas três ferramentas: muda a IA por trás delas, o alcance
 * da prospecção e os limites. Preço `null` exibe "Em breve".
 */
export const plans: PlanDefinition[] = [
  {
    id: "builder",
    name: "Builder",
    tagline: "Para colocar o primeiro projeto de pé com as ferramentas certas.",
    price: null,
    access: "builder",
    ai: "Forge 4.5 High",
    tools: [
      { name: "IA de prompt", detail: "Forge 4.5 High" },
      { name: "IA construtora de sites", detail: "Forge 4.5 High" },
      { name: "Prospecção", detail: "Alcance padrão" },
    ],
    features: ["Biblioteca completa: guias, conceitos e playgrounds", "Stack Builder e catálogo de ferramentas", "Limites mensais de uso"],
  },
  {
    id: "forge",
    name: "Forge",
    tagline: "A IA mais avançada da FORGE e o maior alcance, para construir e vender em escala.",
    price: null,
    access: "pro",
    ai: "Forge 5.0 Ultra",
    tools: [
      { name: "IA de prompt", detail: "Forge 5.0 Ultra" },
      { name: "IA construtora de sites", detail: "Forge 5.0 Ultra" },
      { name: "Prospecção", detail: "Alcance ampliado" },
    ],
    features: ["Tudo do Builder", "Limites de uso maiores", "Acesso antecipado a novos recursos"],
    highlight: true,
  },
];
