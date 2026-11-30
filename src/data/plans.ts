import type { PlanDefinition } from "@/types/forge";

/**
 * Dois planos, as mesmas três ferramentas: muda a IA por trás delas, o alcance
 * da prospecção e os limites. Preço `null` exibe "Em breve".
 * Forge com desconto só no 1º pagamento (últimas vagas); do 2º mês em diante, R$ 399,90.
 * Ao encerrar a promoção, apague `first` e `note` e desligue `scarcity`.
 */
export const plans: PlanDefinition[] = [
  {
    id: "builder",
    name: "Builder",
    tagline: "Para colocar o primeiro projeto de pé com as ferramentas certas.",
    price: { monthly: 249.9, currency: "BRL" },
    access: "builder",
    ai: "Forge 4.5 High",
    tools: [
      { name: "IA de prompt", detail: "Forge 4.5 High" },
      { name: "IA construtora de sites", detail: "Forge 4.5 High" },
      { name: "Prospecção", detail: "5 km do centro" },
    ],
    features: [
      "100 requisições de prospecção por mês",
      "Editor visual de sites com IA: 2 sites por dia, 5 imagens de IA por site",
      "Sites no ar com um pacote de hospedagem (ou exporte para a Vercel ou a Cloudflare)",
      "Busca por tipo de estabelecimento, com telefone e site quando disponíveis",
      "Agente FORGE: 50 mensagens por dia, respostas rápidas",
      "Biblioteca completa: guias, conceitos e playgrounds",
      "Stack Builder e catálogo de ferramentas",
    ],
  },
  {
    id: "forge",
    name: "Forge",
    tagline: "A IA mais avançada da FORGE e o maior alcance, para construir e vender em escala.",
    price: { monthly: 399.9, first: 299.9, note: "Desconto de lançamento só no 1º pagamento, enquanto durarem as últimas vagas.", currency: "BRL" },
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
      "Editor visual de sites com IA: 3 sites por dia, 6 imagens de IA por site",
      "Agente FORGE: 120 mensagens por dia, com raciocínio profundo",
      "2 sites no ar inclusos na hospedagem da FORGE",
      "Busca por tipo de estabelecimento com alcance ampliado",
      "Limites de uso maiores nas IAs",
      "Acesso antecipado a novos recursos",
    ],
    highlight: true,
  },
];

/**
 * Hospedagem de sites, contratada à parte dos planos (o Forge já inclui 2 sites no ar).
 * Não gera comissão de afiliado. Sem limite fixo de visitas: uso justo (Termos de compra).
 */
export const hostingPackages = [
  { id: "essencial", name: "Essencial", sites: 1, price: 19, tagline: "Para o primeiro cliente no ar." },
  { id: "crescimento", name: "Crescimento", sites: 3, price: 39, tagline: "Para quem já atende alguns clientes.", highlight: true },
  { id: "negocios", name: "Negócios", sites: 10, price: 99, tagline: "Para uma carteira de clientes." },
] as const;

export const hostingIncludes = [
  "Endereço forgebuild.com.br/sites/seu-site",
  "HTTPS e segurança inclusos",
  "Fotos em cache e proteção contra robôs",
  "Atualização com um clique no editor",
  "Sem limite de visitas (uso justo)",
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
