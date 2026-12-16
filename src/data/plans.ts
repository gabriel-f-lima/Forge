import type { PlanDefinition } from "@/types/forge";

/**
 * Três planos, as mesmas três ferramentas: muda a IA por trás delas, o alcance
 * da prospecção e os limites. Preço `null` exibe "Em breve".
 * Desconto só no 1º pagamento: `price.first` (valor de entrada) e `price.note` (a condição);
 * o checkout cobra `first` uma vez e depois o mensal. Hoje nenhum plano tem desconto.
 */
export const plans: PlanDefinition[] = [
  {
    id: "explorer",
    name: "Explorer",
    kicker: "Para começar",
    tagline: "Para começar: um site por dia com IA, prospecção e as áreas de estudo.",
    price: { monthly: 89, currency: "BRL" },
    access: "explorer",
    ai: "Forge 4.5",
    tools: [
      { name: "IA de prompt", detail: "Forge 4.5" },
      { name: "IA construtora de sites", detail: "Forge 4.5" },
      { name: "Prospecção", detail: "3 km do centro" },
    ],
    features: [
      "30 requisições de prospecção por mês",
      "Editor visual de sites com IA: 1 site por dia, gerado uma vez cada, e 3 fotos de IA por dia",
      "Sites no ar com um pacote de hospedagem (ou exporte para a Vercel ou a Cloudflare)",
      "Agente FORGE: cerca de 50 mensagens por mês, respostas rápidas",
      "Laboratórios: 45 chamadas por mês",
      "Funil de clientes e Cobranças pelo seu Asaas",
      "Biblioteca completa, Stack Builder e catálogo de ferramentas",
    ],
  },
  {
    id: "builder",
    name: "Builder",
    kicker: "Para crescer",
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
      "Editor visual de sites com IA: 2 sites por dia, gerados uma vez cada, e 10 fotos de IA por dia",
      "Animações nos sites: conteúdo que aparece ao rolar, zoom nas fotos e abertura com movimento",
      "Sites no ar com um pacote de hospedagem (ou exporte para a Vercel ou a Cloudflare)",
      "Busca por tipo de estabelecimento, com telefone e site quando disponíveis",
      "Agente FORGE: cerca de 120 mensagens por mês, respostas rápidas",
      "Laboratórios: 120 chamadas por mês",
      "Biblioteca completa: guias, conceitos e playgrounds",
      "Stack Builder e catálogo de ferramentas",
    ],
  },
  {
    id: "forge",
    name: "Forge",
    kicker: "O mais completo",
    tagline: "A IA mais avançada da FORGE e o maior alcance, para construir e vender em escala.",
    price: { monthly: 399.9, currency: "BRL" },
    access: "pro",
    ai: "Forge 5.0 Ultra",
    tools: [
      { name: "IA de prompt", detail: "Forge 5.0 Ultra" },
      { name: "IA construtora de sites", detail: "Forge 5.0 Ultra" },
      { name: "Prospecção", detail: "15 km · área no mapa" },
    ],
    features: [
      "Tudo do Builder",
      "200 requisições de prospecção por mês",
      "Editor visual de sites com IA: 3 sites por dia, gerados uma vez cada, e 10 fotos de IA por dia",
      "Agente FORGE: cerca de 200 mensagens por mês, com raciocínio profundo",
      "Laboratórios: 360 chamadas por mês",
      "2 sites no ar inclusos na hospedagem da FORGE",
      "Busca por tipo de estabelecimento com alcance ampliado",
      "Limites de uso maiores nas IAs",
      "Acesso antecipado a novos recursos",
    ],
    highlight: true,
  },
];

/**
 * Planos só de prospecção: abrem a Prospecção (com o botão de WhatsApp de cada empresa) e nada
 * que use IA. Sem sites, fotos, Agente, Laboratórios, Funil e Cobranças — o banco confere tudo
 * (as cotas listam os planos um a um e estes não estão nelas). Para criar o site do cliente, sobe
 * para o Explorer, o Builder ou o Forge.
 */
export const prospectPlans: PlanDefinition[] = [
  {
    id: "prospect_basic",
    name: "Prospecção Básico",
    kicker: "Só prospecção",
    tagline: "Para achar clientes perto de você e chamar no WhatsApp, sem pagar pela IA.",
    price: { monthly: 39.9, currency: "BRL" },
    access: "prospect",
    ai: "Só prospecção",
    prospectOnly: true,
    tools: [
      { name: "Prospecção", detail: "3 km do centro" },
      { name: "WhatsApp", detail: "mensagem pronta" },
    ],
    features: [
      "50 requisições de prospecção por mês",
      "Busca por nicho, com telefone e site quando disponíveis, e quem ainda não tem site",
      "Botão de WhatsApp com a mensagem pronta para cada empresa",
      "Buscas salvas para repetir depois",
      "Sem IA: para criar o site do cliente, suba para o Explorer, o Builder ou o Forge",
    ],
  },
  {
    id: "prospect_pro",
    name: "Prospecção Avançado",
    kicker: "Só prospecção",
    tagline: "Mais buscas, raio maior e área no mapa, para prospectar a cidade inteira.",
    price: { monthly: 69.9, currency: "BRL" },
    access: "prospect",
    ai: "Só prospecção",
    prospectOnly: true,
    tools: [
      { name: "Prospecção", detail: "10 km · área no mapa" },
      { name: "WhatsApp", detail: "mensagem pronta" },
    ],
    features: [
      "100 requisições de prospecção por mês",
      "Raio de 10 km e escolha da área tocando no mapa",
      "Botão de WhatsApp com a mensagem pronta para cada empresa",
      "Buscas salvas para repetir depois",
      "Sem IA: para criar o site do cliente, suba para o Explorer, o Builder ou o Forge",
    ],
  },
];

/** Todos os planos que se assinam (os três completos e os dois só de prospecção). */
export const allPlans: PlanDefinition[] = [...plans, ...prospectPlans];

/** Plano pelo id (inclui os de prospecção). */
export const findPlan = (id: string | null | undefined) => allPlans.find((p) => p.id === id);

/** Plano só de prospecção (sem IA, sem sites)? */
export const isProspectOnly = (id: string | null | undefined) => Boolean(findPlan(id)?.prospectOnly);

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
  // desligado: o texto fala da condição de lançamento, que acabou (o Forge voltou para R$ 399,90)
  enabled: false,
  badge: "Últimas vagas",
  title: "Últimas vagas com a condição de lançamento",
  text: "As vagas desta turma estão acabando. Garanta a sua antes que o valor de lançamento feche.",
};
