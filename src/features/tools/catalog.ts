/**
 * Ferramentas: catálogo curado para quem constrói com IA (e vende sites para negócios locais).
 * Quem também aparece no Stack Builder usa o mesmo preço de referência de lá (`stack`), para o
 * site nunca mostrar dois valores diferentes. Os demais trazem só como cobram: preço muda, o
 * link "Preços" leva sempre à página oficial.
 */
import { type Objective, PRICES_CHECKED, TOOLS, type ToolId } from "../stack/catalog.ts";

export const CATEGORIES = {
  ia: { label: "Modelos de IA", hint: "APIs para pôr IA no seu produto" },
  codigo: { label: "Programar com IA", hint: "Editores, assistentes e repositório" },
  "sem-codigo": { label: "Criar sem programar", hint: "Sites e apps a partir de texto" },
  frameworks: { label: "Frameworks", hint: "A base do site ou do app" },
  dados: { label: "Banco e login", hint: "Dados, usuários e arquivos" },
  hospedagem: { label: "Hospedagem e domínio", hint: "Onde o projeto fica no ar" },
  pagamentos: { label: "Pagamentos", hint: "Pix, cartão, boleto e assinaturas" },
  automacao: { label: "Automação", hint: "Processos que rodam sozinhos" },
  comunicacao: { label: "E-mail e WhatsApp", hint: "Mensagens para seus clientes" },
  divulgacao: { label: "Divulgação e design", hint: "Aparecer no Google e criar peças" },
  monitoramento: { label: "Monitoramento", hint: "Erros e métricas de acesso" },
} as const;
export type Category = keyof typeof CATEGORIES;

export const COSTS = {
  incluso: { label: "Incluso no plano" },
  gratis: { label: "Grátis" },
  freemium: { label: "Plano grátis" },
  pago: { label: "Pago" },
  uso: { label: "Por uso" },
  venda: { label: "Taxa por venda" },
} as const;
export type Cost = keyof typeof COSTS;

export const LEVELS = {
  iniciante: { label: "Iniciante" },
  intermediario: { label: "Intermediário" },
  avancado: { label: "Avançado" },
} as const;
export type Level = keyof typeof LEVELS;

export interface CatalogTool {
  id: string;
  name: string;
  category: Category;
  /** O que é, em uma frase. */
  summary: string;
  bestFor: string;
  /** Ponto de atenção (limite, custo escondido, curva de aprendizado). */
  watch: string;
  cost: Cost;
  level: Level;
  objectives: Objective[];
  /** Atende bem quem vende no Brasil (Pix, português, suporte local ou dados no país). */
  br?: boolean;
  /** Mesmo item do Stack Builder (preço de referência e links de documentação e preços). */
  stack?: ToolId;
  /** Como cobra, para quem não está no Stack Builder. */
  priceNote?: string;
  site: string;
  docs?: string;
  pricing?: string;
  /** Guias da Biblioteca (slugs). */
  guides?: string[];
}

export const CATALOG: CatalogTool[] = [
  // ── modelos de IA ──
  {
    id: "claude-api", name: "API do Claude", category: "ia", stack: "claude-api", cost: "uso", level: "intermediario",
    summary: "Modelos da Anthropic para texto, código, análise de documentos e agentes com ferramentas.",
    bestFor: "Assistentes, atendimento, resumos e agentes que consultam seus dados (é o que a FORGE usa).",
    watch: "Cobra por token: limite o uso por pessoa e registre o consumo desde o primeiro dia.",
    objectives: ["saas", "agent", "automation", "tool"], site: "https://www.anthropic.com/api",
    guides: ["primeira-chamada-api-ia", "prompts-com-variaveis", "agente-com-ferramentas", "perguntas-sobre-documentos"],
  },
  {
    id: "openai-api", name: "API da OpenAI", category: "ia", cost: "uso", level: "intermediario",
    summary: "Modelos GPT para texto e modelos de geração de imagens (a FORGE usa para as fotos dos sites).",
    bestFor: "Gerar imagens e completar textos quando você já usa o ecossistema da OpenAI.",
    watch: "Preço por token e por imagem muda com o modelo: confira a tabela antes de escolher.",
    priceNote: "pago por uso (tokens e imagens)",
    objectives: ["saas", "agent", "automation", "tool"], site: "https://openai.com/api/", docs: "https://platform.openai.com/docs", pricing: "https://openai.com/api/pricing/",
    guides: ["primeira-chamada-api-ia"],
  },
  // ── programar com IA ──
  {
    id: "claude-code", name: "Claude Code", category: "codigo", cost: "pago", level: "intermediario",
    summary: "Agente de programação da Anthropic: lê o projeto, edita arquivos, roda testes e comandos.",
    bestFor: "Construir e manter um projeto inteiro com IA, do primeiro arquivo ao deploy.",
    watch: "Revise o que ele muda e nunca dê a ele chaves de produção; use um repositório com histórico.",
    priceNote: "incluso nas assinaturas pagas do Claude ou pago por uso da API",
    objectives: ["saas", "app", "agent", "tool", "automation"], site: "https://code.claude.com/docs",
  },
  {
    id: "cursor", name: "Cursor", category: "codigo", cost: "freemium", level: "iniciante",
    summary: "Editor de código com IA embutida: conversa sobre o projeto e aplica mudanças nos arquivos.",
    bestFor: "Quem está começando a programar e quer um editor visual com IA ao lado.",
    watch: "O plano grátis tem limite de uso da IA; projetos grandes pedem o plano pago.",
    priceNote: "plano grátis com limite; planos pagos mensais",
    objectives: ["saas", "app", "tool", "agent"], site: "https://cursor.com", docs: "https://docs.cursor.com", pricing: "https://cursor.com/pricing",
  },
  {
    id: "copilot", name: "GitHub Copilot", category: "codigo", cost: "freemium", level: "iniciante",
    summary: "Assistente de código do GitHub dentro do VS Code e de outros editores.",
    bestFor: "Sugestões enquanto você digita e conversa sobre o código, sem trocar de editor.",
    watch: "Funciona melhor como ajudante: para mudanças grandes, um agente costuma render mais.",
    priceNote: "plano grátis com limite; planos pagos mensais",
    objectives: ["saas", "app", "tool"], site: "https://github.com/features/copilot", docs: "https://docs.github.com/copilot", pricing: "https://github.com/features/copilot/plans",
  },
  {
    id: "github", name: "GitHub", category: "codigo", cost: "freemium", level: "iniciante",
    summary: "Guarda o código com histórico de cada mudança e publica automaticamente na hospedagem.",
    bestFor: "Qualquer projeto com código: backup, voltar versões e deploy a cada push.",
    watch: "Nunca suba arquivos .env ou chaves; deixe o repositório privado se o código for seu produto.",
    priceNote: "grátis para repositórios públicos e privados; planos pagos para equipes",
    objectives: ["saas", "app", "site", "tool", "agent", "automation"], site: "https://github.com", docs: "https://docs.github.com", pricing: "https://github.com/pricing",
  },
  // ── criar sem programar ──
  {
    id: "forge-sites", name: "Criador de sites da FORGE", category: "sem-codigo", stack: "forge-sites", cost: "incluso", level: "iniciante", br: true,
    summary: "Site de negócio local pronto em cerca de 1 minuto, com IA, editado clicando na página.",
    bestFor: "Vender sites para negócios da sua cidade (prospecção, proposta e publicação no mesmo lugar).",
    watch: "Confirme telefone, endereço e horário com o dono antes de publicar.",
    objectives: ["site", "business"], site: "/projetos",
    guides: ["lista-de-prospeccao-qualificada"],
  },
  {
    id: "lovable", name: "Lovable", category: "sem-codigo", cost: "freemium", level: "iniciante",
    summary: "Cria aplicações web a partir de uma descrição em texto, com banco e login.",
    bestFor: "Protótipos e primeiras versões de SaaS para validar uma ideia rápido.",
    watch: "Créditos acabam rápido em projetos grandes; revise segurança e regras do banco antes de lançar.",
    priceNote: "créditos grátis por mês; planos pagos com mais créditos",
    objectives: ["saas", "tool", "business"], site: "https://lovable.dev", docs: "https://docs.lovable.dev", pricing: "https://lovable.dev/pricing",
    guides: ["validar-ideia-antes-de-construir"],
  },
  {
    id: "v0", name: "v0", category: "sem-codigo", cost: "freemium", level: "iniciante",
    summary: "Gera telas e apps em React/Next.js a partir de texto, da Vercel.",
    bestFor: "Desenhar a interface com IA e depois continuar o código no seu editor.",
    watch: "O código gerado é um ponto de partida: lógica, dados e segurança ficam com você.",
    priceNote: "créditos grátis; planos pagos com mais créditos",
    objectives: ["saas", "site", "tool"], site: "https://v0.app", pricing: "https://v0.app/pricing",
  },
  // ── frameworks ──
  {
    id: "nextjs", name: "Next.js", category: "frameworks", stack: "nextjs", cost: "gratis", level: "intermediario",
    summary: "Framework React com telas e servidor no mesmo projeto. A base da FORGE.",
    bestFor: "SaaS, painéis e sites com área logada.",
    watch: "Na Cloudflare, use o adaptador OpenNext; recursos pagos da Vercel não vêm junto.",
    objectives: ["saas", "tool", "site", "agent", "business"], site: "https://nextjs.org",
    guides: ["anatomia-de-um-saas", "deploy-nextjs-cloudflare", "deploy-nextjs-vercel"],
  },
  {
    id: "astro", name: "Astro", category: "frameworks", stack: "astro", cost: "gratis", level: "intermediario",
    summary: "Sites de conteúdo muito rápidos, sem JavaScript desnecessário.",
    bestFor: "Blogs, páginas de vendas e sites institucionais que precisam de SEO.",
    watch: "Para área logada e muita interação, o Next.js costuma ser mais simples.",
    objectives: ["site", "business"], site: "https://astro.build",
  },
  {
    id: "expo", name: "React Native + Expo", category: "frameworks", stack: "expo", cost: "freemium", level: "intermediario",
    summary: "Um código só para iPhone e Android, com publicação nas lojas facilitada.",
    bestFor: "Aplicativos que precisam estar na App Store e no Google Play.",
    watch: "As lojas cobram conta de desenvolvedor (Apple anual; Google uma vez).",
    objectives: ["app"], site: "https://expo.dev",
    guides: ["publicar-app-com-expo"],
  },
  // ── banco e login ──
  {
    id: "supabase", name: "Supabase", category: "dados", stack: "supabase", cost: "freemium", level: "intermediario",
    summary: "Banco Postgres, login, arquivos e funções num só serviço. A FORGE usa.",
    bestFor: "Qualquer projeto com usuários e dados: SaaS, apps e ferramentas internas.",
    watch: "Ative as regras por usuário (RLS) em todas as tabelas; o plano grátis pausa sem uso.",
    objectives: ["saas", "app", "tool", "agent"], site: "https://supabase.com",
    guides: ["login-com-supabase", "anatomia-de-um-saas"],
  },
  // ── hospedagem e domínio ──
  {
    id: "forge-hosting", name: "Hospedagem FORGE", category: "hospedagem", stack: "forge-hosting", cost: "pago", level: "iniciante", br: true,
    summary: "Põe no ar os sites feitos na FORGE, com endereço próprio e cache na Cloudflare.",
    bestFor: "Sites de clientes criados no criador da FORGE.",
    watch: "Só para sites da FORGE; projetos com código próprio vão para Cloudflare ou Vercel.",
    objectives: ["site", "business"], site: "/planos#hospedagem",
  },
  {
    id: "cloudflare", name: "Cloudflare Workers", category: "hospedagem", stack: "cloudflare", cost: "freemium", level: "intermediario",
    summary: "Hospedagem na borda, rápida no Brasil, com plano grátis generoso. A FORGE roda aqui.",
    bestFor: "Next.js e APIs que precisam de uso comercial barato desde o início.",
    watch: "Alguns pacotes do Node não funcionam no Worker; teste o build antes de migrar.",
    objectives: ["saas", "tool", "site", "agent", "automation"], site: "https://workers.cloudflare.com",
    guides: ["deploy-nextjs-cloudflare"],
  },
  {
    id: "vercel", name: "Vercel", category: "hospedagem", stack: "vercel", cost: "pago", level: "iniciante",
    summary: "Hospedagem criada pelos autores do Next.js: deploy a cada push, muito simples.",
    bestFor: "Quem quer o caminho mais curto para pôr um Next.js no ar.",
    watch: "O plano grátis não permite uso comercial: projeto que vende precisa do Pro.",
    objectives: ["saas", "tool", "site"], site: "https://vercel.com",
    guides: ["deploy-nextjs-vercel"],
  },
  {
    id: "r2", name: "Cloudflare R2", category: "hospedagem", stack: "r2", cost: "freemium", level: "intermediario",
    summary: "Armazenamento de arquivos sem taxa de saída (download).",
    bestFor: "Muitas imagens, vídeos ou downloads que ficariam caros em outros serviços.",
    watch: "Arquivos públicos precisam de domínio ou URL assinada; planeje quem pode ler o quê.",
    objectives: ["saas", "app", "tool"], site: "https://www.cloudflare.com/developer-platform/products/r2/",
  },
  {
    id: "registro-br", name: "Registro.br", category: "hospedagem", cost: "pago", level: "iniciante", br: true,
    summary: "Onde se registra o domínio .com.br.",
    bestFor: "Todo site de negócio brasileiro: endereço próprio passa confiança.",
    watch: "Registre no CPF ou CNPJ do dono do negócio, não no seu; renove todo ano.",
    priceNote: "cerca de R$ 40 por ano (.com.br)",
    objectives: ["site", "business", "saas"], site: "https://registro.br",
  },
  // ── pagamentos ──
  {
    id: "asaas", name: "Asaas", category: "pagamentos", stack: "asaas", cost: "venda", level: "intermediario", br: true,
    summary: "Pix, boleto, cartão e assinaturas com nota fiscal, para quem vende no Brasil. A FORGE usa.",
    bestFor: "Cobranças recorrentes de clientes brasileiros (SaaS, mensalidade de site, serviços).",
    watch: "Libere o acesso só quando o webhook confirmar o pagamento e trate avisos repetidos.",
    objectives: ["saas", "business", "app"], site: "https://www.asaas.com",
    guides: ["cobrancas-com-asaas", "stripe-ou-asaas"],
  },
  {
    id: "stripe", name: "Stripe", category: "pagamentos", stack: "stripe", cost: "venda", level: "intermediario",
    summary: "Pagamentos e assinaturas com cartão internacional e ótima documentação.",
    bestFor: "Vender para o exterior ou em várias moedas.",
    watch: "No Brasil, Pix e boleto têm regras próprias; compare as taxas com o Asaas.",
    objectives: ["saas", "business", "app"], site: "https://stripe.com",
    guides: ["assinaturas-com-stripe", "stripe-ou-asaas"],
  },
  {
    id: "mercado-pago", name: "Mercado Pago", category: "pagamentos", cost: "venda", level: "iniciante", br: true,
    summary: "Pix, cartão e boleto com marca conhecida pelo consumidor brasileiro.",
    bestFor: "Lojas e negócios locais que querem um checkout familiar para o cliente.",
    watch: "Taxa e prazo de recebimento mudam conforme a forma de pagamento: simule antes.",
    priceNote: "sem mensalidade; taxa por venda",
    objectives: ["business", "site", "saas"], site: "https://www.mercadopago.com.br", docs: "https://www.mercadopago.com.br/developers/pt",
  },
  // ── automação ──
  {
    id: "n8n", name: "n8n", category: "automacao", stack: "n8n", cost: "pago", level: "intermediario",
    summary: "Fluxos de automação visuais, com IA, que você pode instalar no seu servidor.",
    bestFor: "Automações complexas com muitas etapas e controle total dos dados.",
    watch: "Instalar você mesmo é barato, mas atualização e backup ficam por sua conta.",
    objectives: ["automation", "agent", "business"], site: "https://n8n.io",
    guides: ["n8n-make-ou-codigo", "webhooks-extrair-dados", "triagem-atendimento-ia"],
  },
  {
    id: "make", name: "Make", category: "automacao", stack: "make", cost: "freemium", level: "iniciante",
    summary: "Automação visual com centenas de integrações prontas.",
    bestFor: "Ligar apps do dia a dia (planilhas, formulários, e-mail, CRM) sem programar.",
    watch: "Cobra por operação: fluxos que rodam muito ficam caros; acompanhe o consumo.",
    objectives: ["automation", "business"], site: "https://www.make.com",
    guides: ["n8n-make-ou-codigo", "webhooks-extrair-dados"],
  },
  {
    id: "zapier", name: "Zapier", category: "automacao", cost: "freemium", level: "iniciante",
    summary: "A automação mais simples de começar, com milhares de apps conectados.",
    bestFor: "Tarefas curtas entre dois ou três apps, montadas em minutos.",
    watch: "Fica caro com volume; para fluxos grandes, Make ou n8n costumam sair mais em conta.",
    priceNote: "plano grátis com limite; planos pagos por volume de tarefas",
    objectives: ["automation", "business"], site: "https://zapier.com", docs: "https://help.zapier.com", pricing: "https://zapier.com/pricing",
    guides: ["n8n-make-ou-codigo"],
  },
  // ── e-mail e WhatsApp ──
  {
    id: "resend", name: "Resend", category: "comunicacao", stack: "resend", cost: "freemium", level: "intermediario",
    summary: "Envio de e-mails pelo seu sistema (códigos, avisos, recibos). A FORGE usa.",
    bestFor: "E-mails automáticos de SaaS e apps, com boa entrega.",
    watch: "Configure SPF e DKIM do seu domínio, senão os e-mails caem no spam.",
    objectives: ["saas", "app", "tool", "business"], site: "https://resend.com",
  },
  {
    id: "whatsapp", name: "WhatsApp Cloud API", category: "comunicacao", stack: "whatsapp", cost: "uso", level: "avancado",
    summary: "API oficial da Meta para enviar e receber mensagens pelo WhatsApp do negócio.",
    bestFor: "Atendimento automatizado, lembretes e confirmações no canal que o brasileiro mais usa.",
    watch: "Mensagens iniciadas pela empresa usam modelos aprovados e são cobradas pela Meta.",
    objectives: ["automation", "agent", "business"], site: "https://business.whatsapp.com",
    guides: ["triagem-atendimento-ia"],
  },
  // ── divulgação e design ──
  {
    id: "google-perfil", name: "Perfil da Empresa no Google", category: "divulgacao", cost: "gratis", level: "iniciante", br: true,
    summary: "A ficha do negócio no Google Maps e na busca: horário, fotos, avaliações e link do site.",
    bestFor: "Todo negócio local. Ligue o site da FORGE ao perfil para aparecer melhor nas buscas.",
    watch: "Quem verifica e administra é o dono do negócio; mantenha horário e telefone iguais aos do site.",
    priceNote: "grátis",
    objectives: ["site", "business"], site: "https://www.google.com/intl/pt-BR/business/", docs: "https://support.google.com/business",
  },
  {
    id: "search-console", name: "Google Search Console", category: "divulgacao", cost: "gratis", level: "iniciante",
    summary: "Mostra como o site aparece no Google: buscas, cliques e erros de indexação.",
    bestFor: "Acompanhar se os sites dos seus clientes estão sendo encontrados.",
    watch: "Precisa confirmar que você controla o domínio (registro DNS ou arquivo).",
    priceNote: "grátis",
    objectives: ["site", "business", "saas"], site: "https://search.google.com/search-console", docs: "https://support.google.com/webmasters",
  },
  {
    id: "canva", name: "Canva", category: "divulgacao", cost: "freemium", level: "iniciante",
    summary: "Design fácil para logos, posts, cardápios e apresentações.",
    bestFor: "Criar as peças de divulgação do cliente junto com o site (pacote mais completo).",
    watch: "Alguns modelos e elementos são só do plano pago; confira a licença antes de usar.",
    priceNote: "plano grátis; Pro pago",
    objectives: ["site", "business"], site: "https://www.canva.com", pricing: "https://www.canva.com/pricing/",
  },
  {
    id: "figma", name: "Figma", category: "divulgacao", cost: "freemium", level: "intermediario",
    summary: "Desenho de telas e protótipos clicáveis, em equipe.",
    bestFor: "Planejar as telas de um SaaS ou app antes de programar.",
    watch: "Para peças rápidas de divulgação, o Canva costuma ser mais prático.",
    priceNote: "plano grátis; planos pagos por pessoa",
    objectives: ["saas", "app", "tool"], site: "https://www.figma.com", docs: "https://help.figma.com", pricing: "https://www.figma.com/pricing/",
  },
  // ── monitoramento ──
  {
    id: "sentry", name: "Sentry", category: "monitoramento", stack: "sentry", cost: "freemium", level: "intermediario",
    summary: "Avisa quando algo quebra no site ou no app, com o erro e onde aconteceu.",
    bestFor: "Projetos em produção: você descobre o erro antes do cliente reclamar.",
    watch: "Não envie dados pessoais nos erros; configure o que é registrado.",
    objectives: ["saas", "app", "tool"], site: "https://sentry.io",
  },
  {
    id: "web-analytics", name: "Cloudflare Web Analytics", category: "monitoramento", stack: "analytics", cost: "gratis", level: "iniciante",
    summary: "Visitas e páginas mais vistas, sem cookies e sem banner de consentimento.",
    bestFor: "Mostrar ao cliente quantas pessoas visitam o site.",
    watch: "É simples de propósito: para funis e eventos detalhados, use outra ferramenta.",
    objectives: ["site", "saas", "business"], site: "https://www.cloudflare.com/web-analytics/",
  },
];

/** Kit inicial por tipo de projeto (ordem de importância). O Stack Builder monta a versão sob medida. */
export const KITS: Record<Objective, string[]> = {
  saas: ["nextjs", "supabase", "cloudflare", "asaas", "resend", "claude-code", "sentry"],
  app: ["expo", "supabase", "asaas", "claude-code", "sentry"],
  site: ["forge-sites", "forge-hosting", "registro-br", "google-perfil", "search-console", "canva"],
  automation: ["n8n", "make", "claude-api", "whatsapp"],
  agent: ["claude-api", "claude-code", "supabase", "cloudflare"],
  tool: ["nextjs", "supabase", "cloudflare", "claude-code"],
  business: ["forge-sites", "asaas", "mercado-pago", "google-perfil", "canva", "resend"],
};

/** Comparativos prontos (com o guia da Biblioteca quando existe). */
export const COMPARISONS: { id: string; title: string; tools: string[]; guide?: string }[] = [
  { id: "pagamentos", title: "Asaas, Stripe ou Mercado Pago", tools: ["asaas", "stripe", "mercado-pago"], guide: "stripe-ou-asaas" },
  { id: "automacao", title: "n8n, Make ou Zapier", tools: ["n8n", "make", "zapier"], guide: "n8n-make-ou-codigo" },
  { id: "hospedagem", title: "Cloudflare ou Vercel", tools: ["cloudflare", "vercel"], guide: "deploy-nextjs-cloudflare" },
  { id: "programar", title: "Claude Code, Cursor ou Copilot", tools: ["claude-code", "cursor", "copilot"] },
  { id: "sem-codigo", title: "Criador da FORGE, Lovable ou v0", tools: ["forge-sites", "lovable", "v0"] },
];

export { PRICES_CHECKED };

/** Como cobra: o mesmo texto do Stack Builder quando a ferramenta está lá. */
export const priceOf = (t: CatalogTool) => (t.stack ? TOOLS[t.stack].costNote : (t.priceNote ?? ""));

/** Links oficiais: site, documentação e preços (do Stack Builder quando houver). */
export function linksOf(t: CatalogTool): { label: string; href: string; external: boolean }[] {
  const s = t.stack ? (TOOLS[t.stack] as { docs?: string; pricing?: string }) : undefined;
  const docs = t.docs ?? s?.docs;
  const pricing = t.pricing ?? s?.pricing;
  return [
    { label: t.site.startsWith("/") ? "Abrir na FORGE" : "Site", href: t.site, external: !t.site.startsWith("/") },
    ...(docs ? [{ label: "Documentação", href: docs, external: true }] : []),
    ...(pricing ? [{ label: "Preços", href: pricing, external: true }] : []),
  ];
}
