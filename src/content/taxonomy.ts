import type { GlyphId } from "@/lib/matrix/glyphs";

/**
 * Taxonomia da Biblioteca — o vocabulário controlado que organiza todo o conteúdo.
 * Documentos referenciam estes ids; o TypeScript impede ids inexistentes.
 * Adicionar uma tecnologia/ferramenta/categoria = adicionar uma entrada aqui.
 */

export const categories = {
  "ia-aplicada": { label: "IA aplicada", glyph: "spark", description: "Modelos, APIs e prompts usados em produtos reais." },
  automacao: { label: "Automação", glyph: "automation", description: "Processos que rodam sozinhos, com integrações e IA." },
  desenvolvimento: { label: "Desenvolvimento", glyph: "site", description: "Código, interfaces e lógica de aplicação." },
  arquitetura: { label: "Arquitetura", glyph: "stack", description: "Como as peças de um produto se conectam." },
  deploy: { label: "Deploy e infraestrutura", glyph: "build", description: "Publicar, monitorar e manter no ar." },
  produto: { label: "Produto e validação", glyph: "prospect", description: "Do problema validado ao escopo certo." },
  negocios: { label: "Negócios e prospecção", glyph: "business", description: "Clientes, vendas e operação." },
} as const satisfies Record<string, { label: string; glyph: GlyphId; description: string }>;

export const technologies = {
  "llm-api": { label: "APIs de LLM" },
  claude: { label: "Claude" },
  prompting: { label: "Prompting" },
  http: { label: "HTTP e REST" },
  json: { label: "JSON" },
  webhooks: { label: "Webhooks" },
  nodejs: { label: "Node.js" },
  typescript: { label: "TypeScript" },
  python: { label: "Python" },
  nextjs: { label: "Next.js" },
  sql: { label: "SQL e bancos de dados" },
  "react-native": { label: "React Native" },
  rag: { label: "RAG" },
  pagamentos: { label: "Pagamentos" },
} as const satisfies Record<string, { label: string }>;

/** Ferramentas: produtos que o usuário abre e usa. `docs` alimenta o botão "Abrir documentação". */
export const tools = {
  "claude-console": { label: "Claude Console", docs: "https://platform.claude.com/docs/en/api/messages/create" },
  terminal: { label: "Terminal" },
  "editor-codigo": { label: "Editor de código", docs: "https://code.visualstudio.com/docs" },
  n8n: { label: "n8n", docs: "https://docs.n8n.io" },
  vercel: { label: "Vercel", docs: "https://vercel.com/docs" },
  supabase: { label: "Supabase", docs: "https://supabase.com/docs" },
  stripe: { label: "Stripe", docs: "https://docs.stripe.com" },
  asaas: { label: "Asaas", docs: "https://docs.asaas.com" },
  cloudflare: { label: "Cloudflare", docs: "https://developers.cloudflare.com/workers/" },
  expo: { label: "Expo", docs: "https://docs.expo.dev" },
  github: { label: "GitHub", docs: "https://docs.github.com" },
} as const satisfies Record<string, { label: string; docs?: string }>;

/** Objetivos espelham os tipos de projeto da Home ("O que você quer construir?"). */
export const objectives = {
  saas: { label: "Criar um SaaS" },
  app: { label: "Criar um aplicativo" },
  site: { label: "Criar um site" },
  automation: { label: "Automatizar processos" },
  agent: { label: "Criar um agente de IA" },
  tool: { label: "Criar uma ferramenta" },
  business: { label: "Montar um negócio digital" },
} as const satisfies Record<string, { label: string }>;

export const levels = {
  iniciante: { label: "Iniciante", rank: 1 },
  intermediario: { label: "Intermediário", rank: 2 },
  avancado: { label: "Avançado", rank: 3 },
} as const;

export const formats = {
  guia: { label: "Guia", glyph: "learn", description: "Passo a passo para concluir uma tarefa." },
  conceito: { label: "Conceito", glyph: "explore", description: "Explicação visual de como algo funciona." },
  receita: { label: "Receita", glyph: "tool", description: "Solução curta e direta para um caso específico." },
  comparativo: { label: "Comparativo", glyph: "plans", description: "Opções lado a lado, com critério de escolha." },
} as const satisfies Record<string, { label: string; glyph: GlyphId; description: string }>;

export const timeBuckets = {
  rapido: { label: "Até 15 min", min: 0, max: 15 },
  medio: { label: "15 a 45 min", min: 16, max: 45 },
  longo: { label: "Mais de 45 min", min: 46, max: Infinity },
} as const;

/** A filosofia da Biblioteca: Ler → Entender → Experimentar → Aplicar. */
export const phases = {
  ler: { label: "Ler", index: 1 },
  entender: { label: "Entender", index: 2 },
  experimentar: { label: "Experimentar", index: 3 },
  aplicar: { label: "Aplicar", index: 4 },
} as const;

export type CategoryId = keyof typeof categories;
export type TechnologyId = keyof typeof technologies;
export type ToolId = keyof typeof tools;
export type ObjectiveId = keyof typeof objectives;
export type LevelId = keyof typeof levels;
export type FormatId = keyof typeof formats;
export type TimeBucketId = keyof typeof timeBuckets;
export type PhaseId = keyof typeof phases;

export function timeBucketOf(minutes: number): TimeBucketId {
  const hit = (Object.keys(timeBuckets) as TimeBucketId[]).find(
    (id) => minutes >= timeBuckets[id].min && minutes <= timeBuckets[id].max,
  );
  return hit ?? "longo";
}
