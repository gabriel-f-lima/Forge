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
      { name: "Prospecção", detail: "5 km do centro" },
    ],
    features: [
      "100 requisições de prospecção por mês",
      "Editor visual de sites: 2 sites por dia, 5 imagens de IA por site, até 5 publicados",
      "Busca por tipo de estabelecimento, com telefone e site quando disponíveis",
      "Biblioteca completa: guias, conceitos e playgrounds",
      "Stack Builder e catálogo de ferramentas",
    ],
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
      { name: "Prospecção", detail: "15 km · área no mapa" },
    ],
    features: [
      "Tudo do Builder",
      "300 requisições de prospecção por mês",
      "Editor visual de sites: 3 sites por dia, 6 imagens de IA por site, até 20 publicados",
      "Busca por tipo de estabelecimento com alcance ampliado",
      "Limites de uso maiores nas IAs",
      "Acesso antecipado a novos recursos",
    ],
    highlight: true,
  },
];

/**
 * Aviso de escassez na página de Planos ("últimas vagas").
 * Só deixe ligado enquanto for verdade: anúncio de escassez falsa é publicidade
 * enganosa (Código de Defesa do Consumidor, art. 37). Para desligar: enabled: false.
 */
export const scarcity = {
  enabled: true,
  badge: "Últimas vagas",
  title: "Últimas vagas com a condição de lançamento",
  text: "As vagas desta turma estão acabando. Garanta a sua antes que o valor de lançamento feche.",
};
