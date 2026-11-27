import type { LibraryDoc } from "@/types/library";

const chunker = `/**
 * Divide um texto em trechos de ~N palavras, com sobreposição,
 * respeitando parágrafos sempre que possível.
 */
export function dividir(texto, { tamanho = 180, sobreposicao = 30 } = {}) {
  const palavras = texto.split(/\\s+/).filter(Boolean);
  const passo = Math.max(1, tamanho - sobreposicao);
  const trechos = [];
  for (let inicio = 0; inicio < palavras.length; inicio += passo) {
    const fim = Math.min(palavras.length, inicio + tamanho);
    trechos.push({ indice: trechos.length + 1, conteudo: palavras.slice(inicio, fim).join(" ") });
    if (fim === palavras.length) break;
  }
  return trechos;
}`;

const sqlSearch = `-- Tabela de trechos, com uma coluna de busca textual em português
create table trechos (
  id bigint generated always as identity primary key,
  documento text not null,
  indice int not null,
  conteudo text not null,
  busca tsvector generated always as (to_tsvector('portuguese', conteudo)) stored
);

create index trechos_busca_idx on trechos using gin (busca);

-- Os 4 trechos mais relevantes para a pergunta
select documento, indice, conteudo,
       ts_rank(busca, websearch_to_tsquery('portuguese', $1)) as relevancia
from trechos
where busca @@ websearch_to_tsquery('portuguese', $1)
order by relevancia desc
limit 4;`;

const citations = `import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

export async function responder(pergunta, trechos) {
  const response = await client.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    system: "Responda apenas com base nos documentos fornecidos. Se a resposta não estiver neles, diga que não encontrou.",
    messages: [
      {
        role: "user",
        content: [
          // Um bloco "document" por trecho recuperado, antes da pergunta.
          ...trechos.map((t) => ({
            type: "document",
            source: { type: "text", media_type: "text/plain", data: t.conteudo },
            title: \`\${t.documento} — trecho \${t.indice}\`,
            citations: { enabled: true },
          })),
          { type: "text", text: pergunta },
        ],
      },
    ],
  });

  // A resposta vem em vários blocos de texto; os que citam algo trazem "citations".
  for (const block of response.content) {
    if (block.type !== "text") continue;
    process.stdout.write(block.text);
    for (const c of block.citations ?? []) {
      process.stdout.write(\`\\n   ↳ "\${c.cited_text}" — \${c.document_title}\\n\`);
    }
  }
}`;

export const perguntasSobreDocumentos: LibraryDoc = {
  slug: "perguntas-sobre-documentos",
  title: "Perguntas sobre seus documentos (RAG)",
  description:
    "Faça a IA responder com base nos seus documentos — manuais, políticas, contratos — citando o trecho exato de onde veio cada afirmação. E saiba quando você nem precisa de RAG.",
  format: "guia",
  status: "publicado",
  level: "avancado",
  minutes: 60,
  complexity: 5,
  category: "ia-aplicada",
  technologies: ["rag", "llm-api", "claude", "sql", "nodejs"],
  tools: ["claude-console", "editor-codigo", "supabase"],
  objectives: ["saas", "agent", "tool"],
  popularity: 86,
  publishedAt: "2026-11-27",
  updatedAt: "2026-11-27",
  keywords: ["rag", "embeddings", "citações", "busca", "chunking", "trechos", "base de conhecimento", "pgvector", "full-text search"],
  hasPlayground: true,
  learn: [
    "Quando enviar o documento inteiro resolve — e quando RAG é necessário",
    "Dividir documentos em trechos que preservam o sentido",
    "Recuperar os trechos relevantes com busca textual, semântica ou híbrida",
    "Gerar respostas com citações verificáveis",
    "Evitar vazamento de documentos entre usuários",
  ],
  prerequisites: [
    "Ter feito [Sua primeira chamada a uma API de IA](/biblioteca/primeira-chamada-api-ia)",
    "Um banco Postgres (por exemplo, no Supabase) para a etapa de indexação",
    "Noções básicas de SQL",
  ],
  sections: [
    {
      id: "conceito",
      title: "Duas formas de dar conhecimento ao modelo",
      phase: "entender",
      kind: "conceito",
      blocks: [
        {
          type: "paragraph",
          text: "O modelo não conhece os seus documentos. Para que ele responda sobre eles, o conteúdo precisa estar na requisição. Há dois caminhos: enviar o documento inteiro, ou **buscar** só os trechos relevantes para cada pergunta e enviar apenas eles — isso é RAG (geração aumentada por recuperação).",
        },
        {
          type: "table",
          columns: ["", "Documento inteiro", "RAG (busca + trechos)"],
          rows: [
            ["Como funciona", "O texto completo vai em cada pergunta", "Uma busca escolhe os trechos; só eles vão na pergunta"],
            ["Complexidade", "Baixa: uma chamada", "Alta: divisão, índice, busca e montagem do prompt"],
            ["Quando cabe", "Acervo pequeno, que cabe com folga na janela de contexto", "Acervo grande, muitos documentos ou que muda com frequência"],
            ["Custo por pergunta", "Proporcional ao tamanho do documento", "Proporcional aos trechos recuperados"],
            ["Risco principal", "Custo e latência quando o volume de perguntas cresce", "Buscar o trecho errado — a resposta fica boa só se a busca for boa"],
          ],
        },
        {
          type: "callout",
          tone: "tip",
          title: "Comece pelo mais simples",
          text: "Os modelos atuais têm janelas de contexto de até 1 milhão de tokens. Se o seu manual tem algumas dezenas de páginas, envie-o inteiro (com cache de prompt para reduzir o custo) e só parta para RAG quando o acervo ou o volume crescer.",
        },
        {
          type: "decision",
          title: "Você precisa de RAG?",
          questions: [
            {
              prompt: "Qual o tamanho do acervo?",
              options: [
                { label: "Algumas dezenas de páginas", scores: { inteiro: 3 } },
                { label: "Centenas de páginas", scores: { inteiro: 1, rag: 1 } },
                { label: "Milhares de páginas ou mais", scores: { rag: 3 } },
              ],
            },
            {
              prompt: "Com que frequência os documentos mudam?",
              options: [
                { label: "Raramente", scores: { inteiro: 1 } },
                { label: "Toda semana ou todo dia", scores: { rag: 2 } },
              ],
            },
            {
              prompt: "Quantas perguntas por dia?",
              options: [
                { label: "Poucas", scores: { inteiro: 2 } },
                { label: "Milhares", scores: { rag: 2 } },
              ],
            },
            {
              prompt: "Cada usuário só pode ver os próprios documentos?",
              options: [
                { label: "Não, o acervo é comum", scores: { inteiro: 1 } },
                { label: "Sim", scores: { rag: 1 } },
              ],
            },
          ],
          outcomes: [
            { id: "inteiro", label: "Envie o documento inteiro", text: "Uma chamada com o documento como bloco `document` (com citações) resolve. Use cache de prompt se o mesmo documento for reutilizado em muitas perguntas." },
            { id: "rag", label: "Monte um pipeline de RAG", text: "Divida, indexe e recupere os trechos relevantes a cada pergunta — o passo a passo abaixo mostra como, com citações e isolamento por usuário." },
          ],
        },
        {
          type: "flow",
          caption: "O pipeline de RAG. Clique em cada etapa.",
          nodes: [
            { id: "docs", label: "Documentos", sublabel: "PDF, páginas, textos", detail: "Extraia o texto dos arquivos e guarde metadados: título, origem, dono, data.", why: "Sem metadados você não consegue citar a fonte nem filtrar por usuário." },
            { id: "trechos", label: "Trechos", sublabel: "chunking", detail: "Divida cada documento em pedaços de algumas centenas de palavras, com sobreposição.", why: "Trechos pequenos demais perdem o contexto; grandes demais trazem ruído e custam mais." },
            { id: "indice", label: "Índice", sublabel: "texto ou vetores", detail: "Guarde os trechos com um índice de busca: textual (palavras-chave), semântico (embeddings) ou os dois.", why: "É o índice que transforma \"qual o prazo de troca?\" nos trechos certos." },
            { id: "busca", label: "Busca", sublabel: "top-k trechos", detail: "A cada pergunta, recupere os trechos mais relevantes — filtrando antes pelo que o usuário pode ver.", why: "A qualidade da resposta é limitada pela qualidade da busca." },
            { id: "resposta", label: "Resposta", sublabel: "com citações", detail: "Envie os trechos como documentos com citações ativadas e a pergunta do usuário.", why: "Citações permitem conferir de onde veio cada afirmação." },
          ],
        },
      ],
    },
    {
      id: "experimente",
      title: "Experimente a recuperação",
      phase: "experimentar",
      kind: "pratica",
      blocks: [
        {
          type: "playground",
          playground: "rag-chunks",
          title: "Divida, busque e monte o prompt",
          intro: "Mude o tamanho dos trechos e a sobreposição e veja como isso afeta quais trechos a busca encontra. A busca aqui é por palavras-chave (BM25), calculada de verdade no seu navegador.",
        },
        {
          type: "callout",
          tone: "info",
          text: "Repare que perguntas com palavras diferentes das do documento (\"devolução do dinheiro\" em vez de \"reembolso\") não encontram nada na busca por palavras-chave. É por isso que sistemas maduros usam busca semântica ou híbrida.",
        },
      ],
    },
    {
      id: "passo-a-passo",
      title: "Passo a passo",
      phase: "aplicar",
      kind: "passo-a-passo",
      blocks: [
        {
          type: "steps",
          steps: [
            {
              title: "Divida os documentos em trechos",
              blocks: [
                {
                  type: "paragraph",
                  text: "Comece com trechos de 150 a 300 palavras e 10% a 20% de sobreposição. Ajuste olhando perguntas reais: se as respostas perdem contexto, aumente; se trazem informação irrelevante, diminua.",
                },
                { type: "code", language: "javascript", filename: "dividir.mjs", code: chunker },
              ],
            },
            {
              title: "Escolha como indexar",
              blocks: [
                {
                  type: "table",
                  columns: ["Tipo de busca", "Encontra", "Como implementar", "Limitação"],
                  highlightColumn: 1,
                  rows: [
                    ["Textual (palavras-chave)", "Termos exatos, códigos, nomes", "Busca textual do Postgres (`tsvector`)", "Não entende sinônimos"],
                    ["Semântica (embeddings)", "Significado parecido, mesmo com outras palavras", "Embeddings + banco vetorial (ex.: pgvector)", "Pode errar em códigos e nomes próprios"],
                    ["Híbrida", "Os dois", "Combine as listas das duas buscas", "Mais peças para manter"],
                  ],
                },
                {
                  type: "callout",
                  tone: "info",
                  text: "A API do Claude não gera embeddings. Para busca semântica, use um provedor de embeddings e guarde os vetores num banco vetorial. A busca textual abaixo não exige nenhum serviço extra.",
                },
              ],
            },
            {
              title: "Indexe e busque no Postgres",
              blocks: [
                {
                  type: "code",
                  language: "sql",
                  filename: "trechos.sql",
                  code: sqlSearch,
                  annotations: [
                    { lines: [7, 7], label: "Coluna de busca", text: "Um `tsvector` gerado automaticamente a partir do conteúdo, com regras do português (radicais, palavras irrelevantes)." },
                    { lines: [10, 10], label: "Índice GIN", text: "Deixa a busca rápida mesmo com milhões de trechos." },
                    { lines: [13, 18], label: "Consulta", text: "`websearch_to_tsquery` aceita a pergunta como o usuário escreveu. `ts_rank` ordena por relevância." },
                  ],
                },
                {
                  type: "callout",
                  tone: "danger",
                  title: "Filtre por usuário antes de buscar",
                  text: "Se cada cliente tem os próprios documentos, a consulta precisa filtrar pelo dono (ou usar regras de acesso por linha). Uma busca sem filtro pode entregar o contrato de um cliente na resposta de outro.",
                },
              ],
            },
            {
              title: "Peça a resposta com citações",
              blocks: [
                {
                  type: "paragraph",
                  text: "Envie cada trecho como um bloco `document` com `citations` ativado, antes da pergunta. A resposta volta dividida em blocos de texto; os que afirmam algo dos documentos trazem a lista de citações com o trecho exato.",
                },
                {
                  type: "code",
                  language: "javascript",
                  filename: "responder.mjs",
                  code: citations,
                  annotations: [
                    { lines: [9, 9], label: "Instrução de fidelidade", text: "Peça explicitamente para responder só com base nos documentos e admitir quando não encontrar." },
                    { lines: [14, 20], label: "Documentos", text: "Um bloco por trecho, com título descritivo — ele aparece em `document_title` nas citações." },
                    { lines: [28, 34], label: "Lendo as citações", text: "Cada citação de texto simples traz `cited_text` e a posição no documento (`char_location`)." },
                  ],
                },
                {
                  type: "callout",
                  tone: "warning",
                  text: "Citações não podem ser combinadas com saídas estruturadas (`output_config.format`) na mesma requisição — a API retorna erro 400.",
                },
              ],
            },
            {
              title: "Avalie com perguntas reais",
              blocks: [
                {
                  type: "list",
                  items: [
                    "Reúna 20 a 30 perguntas que usuários reais fariam, com a resposta esperada.",
                    "Para cada pergunta, confira se os trechos certos foram recuperados — antes de olhar a resposta.",
                    "Inclua perguntas cuja resposta **não** está nos documentos: o sistema deve dizer que não encontrou.",
                    "Repita a avaliação a cada mudança no tamanho dos trechos, no tipo de busca ou no prompt.",
                  ],
                },
              ],
            },
          ],
        },
        {
          type: "quiz",
          questions: [
            {
              prompt: "As respostas estão erradas, mas os trechos recuperados não têm a informação. Onde está o problema?",
              options: [
                { text: "No modelo, que precisa ser trocado por um maior", explain: "Nenhum modelo responde com fidelidade sobre um conteúdo que não recebeu." },
                { text: "Na recuperação: divisão dos trechos ou tipo de busca", correct: true, explain: "Se o trecho certo não chega ao prompt, a resposta não tem como ser boa. Ajuste a divisão ou combine busca textual e semântica." },
                { text: "No prompt, que precisa de mais exemplos", explain: "Exemplos ajudam no formato, mas não substituem a informação ausente." },
              ],
            },
            {
              prompt: "Por que filtrar os trechos pelo dono antes da busca, e não depois?",
              options: [
                { text: "Porque é mais rápido", explain: "Pode até ser, mas o motivo principal é outro." },
                { text: "Para que trechos de outros clientes nunca cheguem ao prompt", correct: true, explain: "Um filtro aplicado depois pode falhar; o filtro na consulta (ou regras de acesso no banco) garante o isolamento." },
                { text: "Porque o modelo não aceita documentos de vários donos", explain: "O modelo aceita qualquer texto — justamente por isso o isolamento precisa ser feito antes." },
              ],
            },
          ],
        },
      ],
    },
  ],
  mistakes: [
    {
      title: "Respostas inventadas quando a informação não existe",
      cause: "O prompt não instrui o modelo a admitir quando a resposta não está nos trechos.",
      solution: [{ type: "paragraph", text: "Inclua no `system`: \"responda apenas com base nos documentos; se não encontrar, diga que não encontrou\". Avalie com perguntas sem resposta no acervo." }],
    },
    {
      title: "Trechos cortando frases e tabelas ao meio",
      cause: "Divisão por tamanho fixo, sem sobreposição e sem respeitar a estrutura do documento.",
      solution: [{ type: "paragraph", text: "Use sobreposição de 10% a 20% e, quando possível, divida por seções e parágrafos antes de dividir por tamanho." }],
    },
    {
      title: "Documentos de um cliente aparecendo para outro",
      cause: "A busca roda sobre todo o acervo, sem filtro de dono.",
      solution: [{ type: "paragraph", text: "Guarde o dono em cada trecho e filtre na consulta — ou use regras de acesso por linha. Veja [Login e regras de acesso com Supabase](/biblioteca/login-com-supabase)." }],
    },
    {
      title: "Índice desatualizado",
      cause: "O documento mudou, mas os trechos antigos continuam no índice.",
      solution: [{ type: "paragraph", text: "Reprocesse o documento a cada alteração: apague os trechos antigos dele e insira os novos na mesma transação." }],
    },
  ],
  bestPractices: [
    "Antes de montar RAG, teste enviar o documento inteiro.",
    "Guarde metadados (título, dono, data) junto de cada trecho.",
    "Avalie a recuperação separadamente da resposta.",
    "Ative citações para que as respostas possam ser conferidas.",
    "Filtre por permissão antes da busca, nunca depois.",
  ],
  checklist: [
    "Decidi entre documento inteiro e RAG com base no tamanho e no volume",
    "Os trechos têm tamanho e sobreposição testados com perguntas reais",
    "A busca filtra pelo que o usuário pode ver",
    "As respostas trazem citações com o trecho de origem",
    "O sistema admite quando a resposta não está nos documentos",
    "Tenho um conjunto de perguntas para avaliar cada mudança",
  ],
  next: [
    { slug: "agente-com-ferramentas", text: "Transforme a busca em uma ferramenta que o agente decide quando usar." },
    { slug: "login-com-supabase", text: "Garanta, no banco, que cada usuário só acessa os próprios documentos." },
  ],
  resources: [
    { label: "Citações na API do Claude", url: "https://platform.claude.com/docs/en/build-with-claude/citations" },
    { label: "Janelas de contexto", url: "https://platform.claude.com/docs/en/build-with-claude/context-windows" },
    { label: "Busca textual no PostgreSQL", url: "https://www.postgresql.org/docs/current/textsearch.html" },
    { label: "pgvector", url: "https://github.com/pgvector/pgvector" },
  ],
};
