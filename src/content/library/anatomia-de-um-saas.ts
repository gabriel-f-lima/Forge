import type { LibraryDoc } from "@/types/library";

const routeHandler = `import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic(); // a chave fica no servidor, em variável de ambiente

export async function POST(request: Request) {
  const { texto } = await request.json();
  if (typeof texto !== "string" || !texto.trim()) {
    return Response.json({ erro: "Envie um texto." }, { status: 400 });
  }

  // 1. Autenticação: quem está pedindo? (ex.: sessão do provedor de login)
  // 2. Autorização: este usuário pode usar este recurso? Ainda tem cota?

  const response = await client.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    system: "Resuma textos em até 3 tópicos curtos, em português.",
    messages: [{ role: "user", content: \`<texto>\\n\${texto}\\n</texto>\` }],
  });

  const resumo = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\\n");

  // 3. Persistência: salve o resultado e o consumo (response.usage) no banco.
  return Response.json({ resumo });
}`;

export const anatomiaDeUmSaas: LibraryDoc = {
  slug: "anatomia-de-um-saas",
  title: "Anatomia de um SaaS: do frontend ao deploy",
  description:
    "Um mapa visual das camadas de um software por assinatura: o que cada uma faz, onde roda, por que existe e quais erros de arquitetura custam caro depois.",
  format: "conceito",
  status: "publicado",
  level: "iniciante",
  minutes: 20,
  complexity: 2,
  category: "arquitetura",
  technologies: ["nextjs", "typescript", "sql", "http", "llm-api"],
  tools: ["supabase", "asaas", "stripe", "cloudflare", "vercel"],
  objectives: ["saas", "app", "tool", "business"],
  popularity: 84,
  publishedAt: "2026-11-23",
  updatedAt: "2026-11-27",
  keywords: ["arquitetura", "frontend", "backend", "banco de dados", "deploy", "stack", "camadas", "mvp"],
  learn: [
    "As seis camadas de um produto digital e a responsabilidade de cada uma",
    "O caminho completo de um clique até a resposta — passando por IA e banco de dados",
    "Onde cada segredo e cada regra de negócio devem ficar",
    "Como escolher uma stack enxuta para o MVP",
  ],
  prerequisites: ["Nenhum. Este conteúdo é conceitual e serve de mapa para os guias práticos."],
  sections: [
    {
      id: "camadas",
      title: "As camadas, uma a uma",
      phase: "entender",
      kind: "conceito",
      blocks: [
        {
          type: "paragraph",
          text: "Todo SaaS — do mais simples ao mais complexo — é composto pelas mesmas camadas. O que muda é quanto de cada uma você constrói e quanto você contrata pronto. Clique em cada etapa para ver o que ela faz e, principalmente, **por que** ela existe.",
        },
        {
          type: "flow",
          nodes: [
            {
              id: "ideia",
              label: "Ideia",
              sublabel: "problema + escopo",
              detail: "O problema que o produto resolve, para quem, e o menor conjunto de funcionalidades que entrega esse valor (o MVP).",
              why: "Arquitetura é consequência do escopo. Um escopo indefinido gera arquitetura superdimensionada — e meses de trabalho que ninguém usa.",
            },
            {
              id: "frontend",
              label: "Frontend",
              sublabel: "o que o usuário vê",
              detail: "Telas, formulários e interações, executados no navegador ou no app. Ex.: Next.js, React Native.",
              why: "Tudo que roda no navegador é visível para o usuário. Por isso o frontend nunca guarda segredos nem decide sozinho regras importantes, como preço ou permissão.",
            },
            {
              id: "backend",
              label: "Backend",
              sublabel: "regras e segredos",
              detail: "Código que roda no servidor: autentica o usuário, aplica regras de negócio, guarda as chaves de API e conversa com banco e serviços externos. Ex.: rotas de API do Next.js, funções serverless.",
              why: "É o único lugar confiável. Se uma regra só existe no frontend, qualquer pessoa com as ferramentas do navegador consegue contorná-la.",
            },
            {
              id: "database",
              label: "Database",
              sublabel: "estado do produto",
              detail: "Onde vivem usuários, assinaturas, dados criados e histórico. Normalmente um banco relacional (Postgres) com regras de acesso por linha.",
              why: "O banco é a memória do produto. Um modelo de dados bem pensado no início evita migrações dolorosas quando você tiver clientes.",
            },
            {
              id: "api",
              label: "APIs externas",
              sublabel: "IA, pagamentos, e-mail",
              detail: "Serviços especializados que você chama do backend: modelos de IA, cobrança recorrente, envio de e-mails, armazenamento de arquivos.",
              why: "Construir pagamentos ou um modelo de linguagem do zero não diferencia seu produto. Integrar bem, sim.",
            },
            {
              id: "deploy",
              label: "Deploy",
              sublabel: "no ar e observável",
              detail: "Publicar cada camada em uma infraestrutura que escala, com variáveis de ambiente, domínio, logs e monitoramento. Ex.: Vercel para o app, provedor gerenciado para o banco.",
              why: "Produto que ninguém consegue acessar não é produto. E produto sem logs é produto que você não consegue consertar.",
            },
          ],
        },
        {
          type: "table",
          columns: ["Camada", "Responsabilidade", "Exemplos", "Nunca faça"],
          rows: [
            ["Frontend", "Interface e experiência", "Next.js, React Native, Expo", "Guardar chaves de API ou calcular preço final"],
            ["Backend", "Regras, autenticação, integrações", "Rotas de API, funções serverless", "Confiar em dados vindos do navegador sem validar"],
            ["Database", "Estado persistente", "Postgres (Supabase), SQLite", "Deixar tabelas sem regras de acesso"],
            ["APIs externas", "Capacidades especializadas", "API do Claude, Asaas ou Stripe, serviços de e-mail", "Chamar direto do navegador"],
            ["Deploy", "Disponibilidade e observabilidade", "Cloudflare, Vercel, provedores gerenciados", "Publicar sem logs nem variáveis de ambiente separadas"],
          ],
        },
      ],
    },
    {
      id: "ciclo-de-uma-requisicao",
      title: "O caminho de um clique",
      phase: "entender",
      kind: "conceito",
      blocks: [
        {
          type: "paragraph",
          text: "Veja o que acontece quando um usuário clica em \"Gerar resumo\" em um SaaS com IA. Cada seta é uma fronteira — e cada fronteira é um lugar onde algo pode falhar ou vazar.",
        },
        {
          type: "flow",
          nodes: [
            { id: "clique", label: "Clique", sublabel: "navegador", detail: "O frontend envia o texto para a rota do seu backend, nunca para a API de IA.", why: "Assim a chave de API não sai do servidor." },
            { id: "rota", label: "Rota de API", sublabel: "/api/resumo", detail: "Valida a entrada e identifica o usuário pela sessão.", why: "Entrada inválida é recusada antes de gastar tokens." },
            { id: "regras", label: "Regras", sublabel: "plano e cota", detail: "Confere no banco se o plano do usuário inclui o recurso e se ainda há cota no mês.", why: "É aqui que a assinatura vira limite real, não só um texto na página de preços." },
            { id: "ia", label: "API de IA", sublabel: "messages.create", detail: "Chama o modelo com o prompt do produto e o texto do usuário.", why: "O prompt fica no servidor: você pode melhorá-lo sem publicar uma nova versão do app." },
            { id: "salvar", label: "Banco", sublabel: "resultado + consumo", detail: "Salva o resumo e os tokens consumidos.", why: "Sem registrar consumo, você não sabe quanto cada cliente custa." },
            { id: "resposta", label: "Resposta", sublabel: "de volta à tela", detail: "O backend devolve só o que o frontend precisa exibir.", why: "Menos dados expostos, menos superfície de ataque." },
          ],
        },
        {
          type: "code",
          language: "typescript",
          filename: "app/api/resumo/route.ts",
          code: routeHandler,
          caption: "Uma rota de API do Next.js com os pontos de controle marcados nos comentários.",
          annotations: [
            { lines: [3, 3], label: "Segredo no servidor", text: "O cliente do SDK é criado no backend, lendo `ANTHROPIC_API_KEY` do ambiente de deploy." },
            { lines: [6, 9], label: "Validação", text: "Nunca confie no que vem do navegador. Valide tipo e conteúdo antes de qualquer custo." },
            { lines: [11, 12], label: "Controle de acesso", text: "Autenticação (quem é) e autorização (o que pode) — o coração de um SaaS." },
            { lines: [14, 19], label: "Chamada à IA", text: "O prompt do produto (`system`) mora aqui, versionado com o código." },
            { lines: [26, 27], label: "Persistência", text: "Resultado e consumo vão para o banco: histórico para o usuário, custo para você." },
          ],
        },
      ],
    },
    {
      id: "escolhendo-a-stack",
      title: "Escolhendo a stack do MVP",
      phase: "aplicar",
      kind: "referencia",
      blocks: [
        {
          type: "paragraph",
          text: "Para um primeiro produto, a melhor stack é a que tem menos peças para você manter. Uma combinação comum e enxuta:",
        },
        {
          type: "table",
          columns: ["Necessidade", "Opção enxuta", "Por quê"],
          rows: [
            ["Frontend + backend", "Next.js (rotas de API no mesmo projeto)", "Um repositório, um deploy, uma linguagem"],
            ["Banco + login", "Supabase (Postgres + Auth)", "Banco relacional e autenticação prontos, com regras de acesso por linha"],
            ["Cobrança", "Asaas (Brasil) ou Stripe (internacional)", "Assinaturas e páginas de pagamento prontas; o Asaas soma Pix e boleto no mesmo fluxo"],
            ["IA", "API do Claude", "Chamada do backend, com prompts versionados no código"],
            ["Deploy", "Cloudflare (Workers) ou Vercel", "Deploy a cada push, segredos por ambiente e domínio com HTTPS"],
          ],
          caption: "Não é a única boa escolha — é um ponto de partida com poucas peças móveis. Monte a sua no Stack Builder.",
        },
        {
          type: "table",
          columns: ["", "Plataforma integrada", "Serviços separados / backend próprio"],
          highlightColumn: 1,
          rows: [
            ["Velocidade para o MVP", "Alta", "Média"],
            ["Peças para manter", "Poucas", "Muitas"],
            ["Flexibilidade", "Limitada ao que a plataforma oferece", "Total"],
            ["Quando escolher", "Validar a ideia e conseguir os primeiros clientes", "Requisitos específicos que a plataforma não atende"],
          ],
        },
        {
          type: "callout",
          tone: "tip",
          title: "Regra prática",
          text: "Comece integrado e separe uma peça só quando ela virar um problema real e mensurável — não um problema imaginado.",
        },
      ],
    },
    {
      id: "custo-da-ia",
      title: "Quanto custa a camada de IA",
      phase: "experimentar",
      kind: "pratica",
      blocks: [
        {
          type: "paragraph",
          text: "Diferente da hospedagem, o custo da IA cresce com o uso: cada chamada é cobrada pelos tokens de entrada e de saída. Estime antes de definir o preço dos planos — e registre o consumo real por usuário desde o primeiro dia.",
        },
        {
          type: "playground",
          playground: "ai-cost",
          title: "Estime o custo mensal da IA no seu produto",
          intro: "Ajuste o tamanho médio das chamadas e o uso esperado. Compare com quanto cada usuário paga por mês.",
        },
      ],
    },
  ],
  mistakes: [
    {
      title: "Chamar a API de IA direto do navegador",
      cause: "Parece mais simples, mas expõe a chave para qualquer visitante.",
      solution: [{ type: "paragraph", text: "Toda chamada a serviços pagos passa por uma rota do seu backend. Revise [Sua primeira chamada a uma API de IA](/biblioteca/primeira-chamada-api-ia)." }],
    },
    {
      title: "Tabelas sem regras de acesso",
      cause: "Com bancos acessíveis pelo frontend (como no Supabase), uma tabela sem política de acesso pode ser lida por qualquer usuário autenticado — ou anônimo.",
      solution: [{ type: "paragraph", text: "Ative regras de acesso por linha (RLS) em todas as tabelas e escreva políticas do tipo \"cada usuário só lê os próprios registros\"." }],
    },
    {
      title: "Plano decidido no frontend",
      cause: "Esconder um botão para quem não paga não impede que a funcionalidade seja chamada.",
      solution: [{ type: "paragraph", text: "O backend confere o plano no banco a cada requisição. O frontend só reflete essa decisão." }],
    },
    {
      title: "Arquitetura de empresa grande no primeiro mês",
      cause: "Microsserviços, filas e múltiplos bancos antes de ter usuários.",
      solution: [{ type: "paragraph", text: "Um monólito bem organizado leva muito longe. Separe quando houver um motivo medido." }],
    },
  ],
  bestPractices: [
    "Defina o escopo do MVP antes de escolher tecnologias.",
    "Segredos e regras de negócio vivem só no backend.",
    "Ative regras de acesso no banco desde a primeira tabela.",
    "Registre consumo de IA por usuário desde o início.",
    "Separe variáveis de ambiente de desenvolvimento e produção.",
  ],
  checklist: [
    "Sei explicar o que cada uma das seis camadas faz no meu projeto",
    "Nenhuma chave de API é usada no frontend",
    "Regras de plano e permissão são verificadas no backend",
    "O banco tem regras de acesso em todas as tabelas",
    "Escolhi uma stack com o menor número de peças possível",
  ],
  next: [
    { slug: "primeira-chamada-api-ia", text: "Faça a camada de IA funcionar, do terminal ao SDK." },
    { slug: "login-com-supabase", text: "Adicione autenticação e regras de acesso por usuário." },
    { href: "/stack-builder", label: "Stack Builder", text: "Monte a arquitetura do seu projeto." },
  ],
  resources: [
    { label: "Next.js — arquivo route (Route Handlers)", url: "https://nextjs.org/docs/app/api-reference/file-conventions/route" },
    { label: "Supabase — Row Level Security", url: "https://supabase.com/docs/guides/database/postgres/row-level-security" },
    { label: "Stripe — Assinaturas", url: "https://docs.stripe.com/billing/subscriptions/overview" },
  ],
};
