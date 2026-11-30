/**
 * Stack Builder: perguntas, ferramentas e preços de referência.
 * Preços públicos consultados em nov/2026 (podem mudar): sempre com link para a página
 * oficial de preços. Valores em dólar convertidos por USD_BRL.
 */

export const USD_BRL = 5.5;
export const PRICES_CHECKED = "nov/2026";

// ── perguntas ────────────────────────────────────────────────────────────

export const OBJECTIVES = [
  { id: "saas", label: "SaaS", hint: "Software por assinatura" },
  { id: "app", label: "Aplicativo", hint: "iPhone e Android" },
  { id: "site", label: "Site", hint: "Institucional ou página de vendas" },
  { id: "automation", label: "Automação", hint: "Processo que roda sozinho" },
  { id: "agent", label: "Agente de IA", hint: "IA que conversa e age" },
  { id: "tool", label: "Ferramenta interna", hint: "Painel ou sistema da empresa" },
  { id: "business", label: "Negócio digital", hint: "Vender produto ou serviço online" },
] as const;
export type Objective = (typeof OBJECTIVES)[number]["id"];

export const FEATURES = [
  { id: "auth", label: "Login de usuários" },
  { id: "payments", label: "Pagamentos e assinaturas" },
  { id: "ai", label: "Inteligência artificial" },
  { id: "files", label: "Upload de arquivos e imagens" },
  { id: "email", label: "E-mails automáticos" },
  { id: "admin", label: "Painel administrativo" },
  { id: "realtime", label: "Atualização em tempo real" },
  { id: "search", label: "Busca no conteúdo" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "scheduling", label: "Tarefas agendadas" },
] as const;
export type Feature = (typeof FEATURES)[number]["id"];

/** Recursos que costumam vir junto de cada objetivo (a pessoa pode tirar ou pôr). */
export const DEFAULT_FEATURES: Record<Objective, Feature[]> = {
  saas: ["auth", "payments", "email", "admin"],
  app: ["auth", "files"],
  site: [],
  automation: ["scheduling"],
  agent: ["ai"],
  tool: ["auth", "admin"],
  business: ["payments", "email"],
};

export const SCALES = [
  { id: "mvp", label: "Começando", hint: "até 100 usuários" },
  { id: "growing", label: "Crescendo", hint: "até 10 mil usuários" },
  { id: "scale", label: "Escala", hint: "mais de 10 mil" },
] as const;
export type Scale = (typeof SCALES)[number]["id"];

export const SKILLS = [
  { id: "nocode", label: "Sem programar", hint: "Prefiro ferramentas visuais" },
  { id: "beginner", label: "Iniciante", hint: "Programo com ajuda da IA" },
  { id: "dev", label: "Desenvolvedor", hint: "Programo no dia a dia" },
] as const;
export type Skill = (typeof SKILLS)[number]["id"];

export const BUDGETS = [
  { id: "zero", label: "R$ 0", hint: "Só planos grátis", max: 0 },
  { id: "low", label: "Até R$ 150", hint: "por mês", max: 150 },
  { id: "medium", label: "Até R$ 600", hint: "por mês", max: 600 },
  { id: "high", label: "Sem teto", hint: "o que for preciso", max: Infinity },
] as const;
export type Budget = (typeof BUDGETS)[number]["id"];

export const MARKETS = [
  { id: "br", label: "Brasil", hint: "Pix, boleto e cartão" },
  { id: "global", label: "Exterior", hint: "Cartão internacional" },
] as const;
export type Market = (typeof MARKETS)[number]["id"];

// ── ferramentas ──────────────────────────────────────────────────────────

/** Custo mensal [mínimo, máximo] por escala, na moeda indicada. */
type Range = readonly [number, number];
export interface Tool {
  name: string;
  docs?: string;
  pricing?: string;
  currency: "USD" | "BRL";
  monthly: Record<Scale, Range>;
  /** como cobra: aparece ao lado do valor */
  costNote: string;
}

export const TOOLS = {
  nextjs: { name: "Next.js", docs: "https://nextjs.org/docs", currency: "USD", monthly: { mvp: [0, 0], growing: [0, 0], scale: [0, 0] }, costNote: "código aberto, grátis" },
  astro: { name: "Astro", docs: "https://docs.astro.build", currency: "USD", monthly: { mvp: [0, 0], growing: [0, 0], scale: [0, 0] }, costNote: "código aberto, grátis" },
  expo: { name: "React Native + Expo", docs: "https://docs.expo.dev", pricing: "https://expo.dev/pricing", currency: "USD", monthly: { mvp: [0, 0], growing: [0, 0], scale: [0, 0] }, costNote: "grátis para começar; builds extras são pagos" },
  "forge-sites": { name: "Criador de sites da FORGE", currency: "BRL", monthly: { mvp: [0, 0], growing: [0, 0], scale: [0, 0] }, costNote: "incluso no seu plano" },
  "forge-hosting": { name: "Hospedagem FORGE", currency: "BRL", monthly: { mvp: [0, 19], growing: [19, 39], scale: [39, 99] }, costNote: "o plano Forge inclui 2 sites; pacotes de 1, 3 ou 10 sites" },
  cloudflare: { name: "Cloudflare Workers", docs: "https://developers.cloudflare.com/workers/", pricing: "https://developers.cloudflare.com/workers/platform/pricing/", currency: "USD", monthly: { mvp: [0, 0], growing: [5, 5], scale: [5, 30] }, costNote: "grátis até 100 mil acessos/dia; pago a partir de US$ 5" },
  vercel: { name: "Vercel", docs: "https://vercel.com/docs", pricing: "https://vercel.com/pricing", currency: "USD", monthly: { mvp: [20, 20], growing: [20, 40], scale: [40, 150] }, costNote: "o plano grátis não permite uso comercial; Pro a partir de US$ 20" },
  supabase: { name: "Supabase", docs: "https://supabase.com/docs", pricing: "https://supabase.com/pricing", currency: "USD", monthly: { mvp: [0, 25], growing: [25, 25], scale: [25, 100] }, costNote: "grátis para testar (pausa sem uso); Pro US$ 25 para produção" },
  "supabase-edge": { name: "Supabase Edge Functions", docs: "https://supabase.com/docs/guides/functions", currency: "USD", monthly: { mvp: [0, 0], growing: [0, 0], scale: [0, 0] }, costNote: "incluso no Supabase" },
  asaas: { name: "Asaas", docs: "https://docs.asaas.com", currency: "BRL", monthly: { mvp: [0, 0], growing: [0, 0], scale: [0, 0] }, costNote: "sem mensalidade; taxa por venda" },
  stripe: { name: "Stripe", docs: "https://docs.stripe.com", pricing: "https://stripe.com/pricing", currency: "USD", monthly: { mvp: [0, 0], growing: [0, 0], scale: [0, 0] }, costNote: "sem mensalidade; taxa por venda" },
  "claude-api": { name: "API do Claude (Anthropic)", docs: "https://platform.claude.com/docs", pricing: "https://www.anthropic.com/pricing", currency: "USD", monthly: { mvp: [1, 10], growing: [10, 100], scale: [100, 500] }, costNote: "pago por uso (tokens)" },
  resend: { name: "Resend", docs: "https://resend.com/docs", pricing: "https://resend.com/pricing", currency: "USD", monthly: { mvp: [0, 0], growing: [20, 20], scale: [20, 90] }, costNote: "grátis até 3 mil e-mails/mês; Pro US$ 20" },
  "supabase-storage": { name: "Supabase Storage", docs: "https://supabase.com/docs/guides/storage", currency: "USD", monthly: { mvp: [0, 0], growing: [0, 0], scale: [0, 0] }, costNote: "incluso no Supabase (cobra excedente)" },
  r2: { name: "Cloudflare R2", docs: "https://developers.cloudflare.com/r2/", pricing: "https://developers.cloudflare.com/r2/pricing/", currency: "USD", monthly: { mvp: [0, 0], growing: [0, 5], scale: [5, 30] }, costNote: "grátis até 10 GB; sem taxa de saída" },
  make: { name: "Make", docs: "https://www.make.com/en/help", pricing: "https://www.make.com/en/pricing", currency: "USD", monthly: { mvp: [0, 0], growing: [11, 11], scale: [11, 35] }, costNote: "grátis com limite; Core a partir de ~US$ 11" },
  n8n: { name: "n8n", docs: "https://docs.n8n.io", pricing: "https://n8n.io/pricing/", currency: "USD", monthly: { mvp: [26, 26], growing: [26, 66], scale: [66, 66] }, costNote: "nuvem a partir de ~€ 24; ou instale no seu servidor" },
  cron: { name: "Tarefas agendadas (Cron Triggers / pg_cron)", docs: "https://developers.cloudflare.com/workers/configuration/cron-triggers/", currency: "USD", monthly: { mvp: [0, 0], growing: [0, 0], scale: [0, 0] }, costNote: "incluso na hospedagem / banco" },
  whatsapp: { name: "WhatsApp Cloud API (Meta)", docs: "https://developers.facebook.com/docs/whatsapp/cloud-api", pricing: "https://developers.facebook.com/docs/whatsapp/pricing", currency: "USD", monthly: { mvp: [0, 10], growing: [10, 80], scale: [80, 400] }, costNote: "pago por mensagem (tabela da Meta)" },
  sentry: { name: "Sentry", docs: "https://docs.sentry.io", pricing: "https://sentry.io/pricing/", currency: "USD", monthly: { mvp: [0, 0], growing: [0, 26], scale: [26, 80] }, costNote: "grátis para 1 pessoa; Team ~US$ 26" },
  analytics: { name: "Cloudflare Web Analytics", docs: "https://developers.cloudflare.com/web-analytics/", currency: "USD", monthly: { mvp: [0, 0], growing: [0, 0], scale: [0, 0] }, costNote: "grátis, sem cookies" },
} as const satisfies Record<string, Tool>;
export type ToolId = keyof typeof TOOLS;

/** Custos únicos ou anuais. */
export const ONE_TIME = {
  domain: { label: "Domínio .com.br (Registro.br)", brl: 40, period: "por ano", link: "https://registro.br" },
  apple: { label: "Conta de desenvolvedor Apple (App Store)", brl: 99 * USD_BRL, period: "por ano (US$ 99)", link: "https://developer.apple.com/support/enrollment/" },
  google: { label: "Conta de desenvolvedor Google Play", brl: 25 * USD_BRL, period: "uma vez (US$ 25)", link: "https://support.google.com/googleplay/android-developer/answer/6112435" },
} as const;

// ── camadas da arquitetura ───────────────────────────────────────────────

export const LAYERS = {
  interface: "Interface",
  backend: "Servidor e regras",
  data: "Banco e login",
  hosting: "Hospedagem",
  payments: "Pagamentos",
  ai: "Inteligência artificial",
  email: "E-mails",
  files: "Arquivos",
  automation: "Automação",
  messaging: "WhatsApp",
  monitoring: "Erros e monitoramento",
  analytics: "Métricas de acesso",
} as const;
export type LayerId = keyof typeof LAYERS;

// ── guias da Biblioteca e áreas da FORGE usados no roteiro ───────────────

export const GUIDES = {
  validate: { href: "/biblioteca/validar-ideia-antes-de-construir", title: "Validar a ideia antes de construir" },
  saasAnatomy: { href: "/biblioteca/anatomia-de-um-saas", title: "Anatomia de um SaaS" },
  login: { href: "/biblioteca/login-com-supabase", title: "Login com Supabase" },
  asaas: { href: "/biblioteca/cobrancas-com-asaas", title: "Cobranças com o Asaas" },
  stripeOrAsaas: { href: "/biblioteca/stripe-ou-asaas", title: "Stripe ou Asaas?" },
  stripe: { href: "/biblioteca/assinaturas-com-stripe", title: "Assinaturas com Stripe" },
  firstAi: { href: "/biblioteca/primeira-chamada-api-ia", title: "Primeira chamada à API de IA" },
  prompts: { href: "/biblioteca/prompts-com-variaveis", title: "Prompts com variáveis" },
  agent: { href: "/biblioteca/agente-com-ferramentas", title: "Agente com ferramentas" },
  rag: { href: "/biblioteca/perguntas-sobre-documentos", title: "Perguntas sobre documentos (RAG)" },
  automationChoice: { href: "/biblioteca/n8n-make-ou-codigo", title: "n8n, Make ou código?" },
  webhooks: { href: "/biblioteca/webhooks-extrair-dados", title: "Webhooks e extração de dados" },
  triage: { href: "/biblioteca/triagem-atendimento-ia", title: "Triagem de atendimento com IA" },
  deployCloudflare: { href: "/biblioteca/deploy-nextjs-cloudflare", title: "Publicar Next.js na Cloudflare" },
  deployVercel: { href: "/biblioteca/deploy-nextjs-vercel", title: "Publicar Next.js na Vercel" },
  expo: { href: "/biblioteca/publicar-app-com-expo", title: "Publicar app com Expo" },
  prospectList: { href: "/biblioteca/lista-de-prospeccao-qualificada", title: "Lista de prospecção qualificada" },
  prospectArea: { href: "/prospeccao", title: "Prospecção da FORGE" },
  sitesArea: { href: "/projetos", title: "Criar o site na FORGE" },
  agentArea: { href: "/agente", title: "Agente FORGE" },
} as const;
