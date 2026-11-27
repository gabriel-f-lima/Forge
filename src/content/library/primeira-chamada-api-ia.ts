import type { LibraryDoc } from "@/types/library";

const curl = `curl https://api.anthropic.com/v1/messages \\
  -H "content-type: application/json" \\
  -H "x-api-key: $ANTHROPIC_API_KEY" \\
  -H "anthropic-version: 2026-10-21" \\
  -d '{
    "model": "claude-opus-5-5",
    "max_tokens": 16000,
    "messages": [
      {"role": "user", "content": "Explique em uma frase o que é uma API."}
    ]
  }'`;

const response = `{
  "id": "msg_01XFDUDYJgAACzvnptvVoYEL",
  "type": "message",
  "role": "assistant",
  "model": "claude-opus-5-5",
  "content": [
    {
      "type": "thinking",
      "thinking": "",
      "signature": "EqQBCgIYAhIM1gbcDa9GJwZA2b3h..."
    },
    {
      "type": "text",
      "text": "Uma API é um contrato que permite a um programa pedir algo a outro de forma padronizada."
    }
  ],
  "stop_reason": "end_turn",
  "stop_sequence": null,
  "stop_details": null,
  "usage": {
    "input_tokens": 21,
    "output_tokens": 96
  }
}`;

const node = `import Anthropic from "@anthropic-ai/sdk";

// Sem argumentos, o cliente lê ANTHROPIC_API_KEY do ambiente.
const client = new Anthropic();

const response = await client.messages.create({
  model: "claude-opus-5-5",
  max_tokens: 16000,
  messages: [{ role: "user", content: "Explique em uma frase o que é uma API." }],
});

// content é uma lista de blocos: imprima só os de texto.
for (const block of response.content) {
  if (block.type === "text") console.log(block.text);
}

console.log("tokens:", response.usage.input_tokens, "→", response.usage.output_tokens);`;

const python = `import anthropic

# Sem argumentos, o cliente lê ANTHROPIC_API_KEY do ambiente.
client = anthropic.Anthropic()

response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=16000,
    messages=[{"role": "user", "content": "Explique em uma frase o que é uma API."}],
)

# content é uma lista de blocos: imprima só os de texto.
for block in response.content:
    if block.type == "text":
        print(block.text)

print("tokens:", response.usage.input_tokens, "->", response.usage.output_tokens)`;

const summarize = `import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

export async function resumir(texto) {
  const response = await client.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    system: "Você resume textos para executivos. Responda em até 3 tópicos curtos, em português.",
    messages: [{ role: "user", content: \`<texto>\\n\${texto}\\n</texto>\\n\\nResuma o texto acima.\` }],
  });

  return response.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("\\n");
}`;

const errors = `import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic(); // por padrão, já repete 2x em erros 429 e 5xx

try {
  const response = await client.messages.create({ /* ... */ });
} catch (error) {
  if (error instanceof Anthropic.AuthenticationError) {
    console.error("Chave inválida ou ausente (401).");
  } else if (error instanceof Anthropic.RateLimitError) {
    console.error("Limite de requisições atingido (429). Tente mais tarde.");
  } else if (error instanceof Anthropic.BadRequestError) {
    console.error("Requisição inválida (400):", error.message);
  } else if (error instanceof Anthropic.APIError) {
    console.error(\`Erro da API (\${error.status}):\`, error.message);
  } else {
    throw error;
  }
}`;

export const primeiraChamadaApiIa: LibraryDoc = {
  slug: "primeira-chamada-api-ia",
  title: "Sua primeira chamada a uma API de IA",
  description:
    "Crie uma chave, faça a primeira requisição com curl, entenda cada campo da resposta e repita com Node.js e Python — sabendo exatamente o que cada linha faz.",
  format: "guia",
  status: "publicado",
  level: "iniciante",
  minutes: 25,
  complexity: 2,
  category: "ia-aplicada",
  technologies: ["llm-api", "claude", "http", "json", "nodejs", "python"],
  tools: ["claude-console", "terminal", "editor-codigo"],
  objectives: ["saas", "agent", "automation", "tool"],
  popularity: 96,
  publishedAt: "2026-11-20",
  updatedAt: "2026-11-27",
  keywords: ["api key", "chave", "anthropic", "messages", "curl", "sdk", "tokens", "requisição"],
  hasPlayground: true,
  hasVideo: true,
  learn: [
    "O que acontece entre o seu código e o modelo quando você faz uma requisição",
    "Criar e guardar uma chave de API sem expô-la",
    "Fazer uma requisição com curl, Node.js e Python",
    "Ler a resposta campo a campo — inclusive o consumo de tokens",
    "Reconhecer e resolver os erros 400, 401 e 429",
  ],
  prerequisites: [
    "Um terminal (Terminal no macOS/Linux, PowerShell no Windows)",
    "[Node.js 20+](https://nodejs.org) ou [Python 3.9+](https://www.python.org) instalado — só para a parte com SDK",
    "Uma conta no [Claude Console](https://platform.claude.com) com créditos ou faturamento configurado",
  ],
  video: { title: "Resumo visual", duration: "2 min", src: null },
  sections: [
    {
      id: "como-funciona",
      title: "Como uma API de IA funciona",
      phase: "entender",
      kind: "conceito",
      blocks: [
        {
          type: "paragraph",
          text: "Uma API de IA é um endereço na internet que recebe um pedido em texto estruturado (JSON) e devolve a resposta do modelo, também em JSON. Não há mágica: é uma requisição HTTP como qualquer outra. Entender esse caminho ajuda a diagnosticar quase todos os problemas que você vai encontrar.",
        },
        {
          type: "flow",
          caption: "Clique em cada etapa para ver o que acontece e por quê.",
          nodes: [
            {
              id: "codigo",
              label: "Seu código",
              sublabel: "curl, Node, Python",
              detail: "Monta o pedido: qual modelo usar, as mensagens da conversa e o limite de tokens da resposta.",
              why: "É a única parte que você controla diretamente — todo o resto é consequência do que você envia aqui.",
            },
            {
              id: "http",
              label: "Requisição HTTP",
              sublabel: "POST /v1/messages",
              detail: "O pedido viaja como um POST com três cabeçalhos essenciais: a chave (`x-api-key`), a versão da API (`anthropic-version`) e o tipo do conteúdo (`content-type`).",
              why: "Sem a chave, a API não sabe quem está pedindo (erro 401). Sem a versão, não sabe qual formato de requisição você espera.",
            },
            {
              id: "api",
              label: "API",
              sublabel: "valida e cobra",
              detail: "Confere a chave, valida o formato do JSON e verifica seus limites de uso antes de chamar o modelo.",
              why: "É aqui que nascem os erros 400 (pedido mal formado), 401 (chave) e 429 (limite). Nenhum deles é culpa do modelo.",
            },
            {
              id: "modelo",
              label: "Modelo",
              sublabel: "gera a resposta",
              detail: "Lê as mensagens, raciocina quando necessário e escreve a resposta, token por token, até terminar ou atingir `max_tokens`.",
              why: "Tokens são a unidade de cobrança: você paga pelos tokens que envia (entrada) e pelos que o modelo gera (saída).",
            },
            {
              id: "resposta",
              label: "Resposta JSON",
              sublabel: "content + usage",
              detail: "Volta um objeto com os blocos de conteúdo, o motivo da parada e quantos tokens foram usados.",
              why: "Ler `stop_reason` e `usage` em toda resposta é o que separa um protótipo de um produto que você consegue operar.",
            },
          ],
        },
        {
          type: "definitions",
          items: [
            { term: "Chave de API", text: "Senha que identifica sua conta. Quem tem a chave gasta seus créditos — trate como senha de banco." },
            { term: "Modelo", text: "Qual versão do Claude responde. Neste guia usamos `claude-opus-5-5`. Os ids válidos estão na [lista oficial de modelos](https://platform.claude.com/docs/en/about-claude/models/overview)." },
            { term: "Mensagens", text: "A conversa enviada a cada pedido, como uma lista de turnos `user` e `assistant`. A API não guarda histórico: para continuar uma conversa, você reenvia as mensagens anteriores." },
            { term: "Tokens", text: "Pedaços de texto (em média, partes de palavras). Medem tamanho e custo de cada requisição." },
            { term: "max_tokens", text: "O **teto** de tokens que o modelo pode gerar na resposta. É um limite de segurança, não uma meta: você paga apenas o que for gerado." },
          ],
        },
        {
          type: "callout",
          tone: "info",
          title: "A API não tem memória",
          text: "Cada requisição é independente. Se o seu app parece \"lembrar\" de algo, é porque o seu código reenviou o histórico. Isso explica por que conversas longas ficam mais caras: a entrada cresce a cada turno.",
        },
        {
          type: "quiz",
          questions: [
            {
              prompt: "Seu app de chat parece \"lembrar\" da conversa anterior. Por quê?",
              options: [
                { text: "A API guarda o histórico de cada chave", explain: "A Messages API não guarda conversas entre requisições." },
                { text: "O seu código reenvia as mensagens anteriores a cada chamada", correct: true, explain: "É por isso que conversas longas ficam mais caras: a entrada cresce a cada turno." },
                { text: "O modelo aprende com cada conversa", explain: "O modelo não é atualizado pelas suas requisições." },
              ],
            },
            {
              prompt: "A resposta veio cortada no meio e `stop_reason` é `max_tokens`. O que fazer?",
              options: [
                { text: "Aumentar `max_tokens`", correct: true, explain: "O teto foi atingido — e lembre que o raciocínio do modelo também consome esse limite." },
                { text: "Trocar a chave de API", explain: "A chave não tem relação com o tamanho da resposta." },
                { text: "Adicionar `temperature`", explain: "Além de não resolver, `temperature` não é aceito na versão 2026-10-21 da API." },
              ],
            },
          ],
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
              title: "Crie uma chave de API",
              blocks: [
                {
                  type: "paragraph",
                  text: "No Claude Console, abra a página de chaves (caminho direto: [platform.claude.com/settings/keys](https://platform.claude.com/settings/keys)) e crie uma chave nova com um nome que diga onde ela será usada.",
                },
                {
                  type: "interface",
                  app: "Claude Console",
                  url: "platform.claude.com/settings/keys",
                  nav: [
                    { label: "Dashboard" },
                    { label: "Workbench" },
                    { label: "Usage" },
                    { label: "Billing" },
                    { label: "API keys", active: true, marker: 1 },
                  ],
                  title: "API keys",
                  elements: [
                    { kind: "row", items: [{ kind: "text", text: "Chaves da organização", muted: true }, { kind: "button", label: "+ Create key", primary: true, marker: 2 }] },
                    { kind: "input", label: "Nome da chave", value: "forge-dev-local", marker: 3 },
                    { kind: "secret", label: "Sua nova chave", value: "sk-ant-api03-••••••••••••••••••••", marker: 4 },
                    {
                      kind: "table",
                      columns: ["Nome", "Workspace", "Criada em"],
                      rows: [
                        ["forge-dev-local", "Default", "hoje"],
                        ["producao-app", "Default", "12/11"],
                      ],
                    },
                  ],
                  markers: [
                    { n: 1, text: "Abra a seção de chaves de API nas configurações." },
                    { n: 2, text: "Clique para criar uma chave nova." },
                    { n: 3, text: "Dê um nome que diga onde ela será usada, por exemplo `forge-dev-local`. Uma chave por ambiente facilita revogar sem derrubar tudo." },
                    { n: 4, text: "Copie a chave **agora**: ela começa com `sk-ant-` e não será exibida de novo." },
                  ],
                  caption: "Representação simplificada da interface. Nomes de menus podem mudar; o endereço direto acima continua válido.",
                },
                {
                  type: "callout",
                  tone: "warning",
                  title: "A chave aparece uma única vez",
                  text: "Se perder, não há como recuperar — crie outra e apague a antiga. Nunca cole a chave em código, prints, issues ou mensagens.",
                },
              ],
            },
            {
              title: "Guarde a chave em uma variável de ambiente",
              blocks: [
                {
                  type: "paragraph",
                  text: "Variáveis de ambiente mantêm a chave fora do código. Os SDKs procuram automaticamente por `ANTHROPIC_API_KEY` — por isso usamos exatamente esse nome.",
                },
                {
                  type: "codeTabs",
                  tabs: [
                    { label: "macOS / Linux", language: "bash", code: `export ANTHROPIC_API_KEY="sk-ant-api03-sua-chave"\n\n# confira (deve mostrar só o começo da chave)\necho "\${ANTHROPIC_API_KEY:0:12}"` },
                    { label: "Windows (PowerShell)", language: "powershell", code: `$env:ANTHROPIC_API_KEY = "sk-ant-api03-sua-chave"\n\n# confira (deve mostrar só o começo da chave)\n$env:ANTHROPIC_API_KEY.Substring(0, 12)` },
                  ],
                  caption: "O valor vale apenas para o terminal atual. Ao abrir outro terminal, defina de novo — ou use um arquivo `.env`.",
                },
                {
                  type: "config",
                  title: "Arquivo .env do projeto",
                  filename: ".env",
                  entries: [
                    { key: "ANTHROPIC_API_KEY", value: "sk-ant-api03-sua-chave", secret: true, description: "Lida automaticamente pelos SDKs. No Node 20.6+, carregue com `node --env-file=.env arquivo.mjs`." },
                  ],
                },
                {
                  type: "code",
                  language: "bash",
                  filename: ".gitignore",
                  code: `# nunca versione segredos\n.env\n.env.*`,
                  caption: "Adicione **antes** do primeiro commit. Uma chave que chegou ao GitHub deve ser considerada vazada e revogada.",
                },
              ],
            },
            {
              title: "Faça a primeira requisição com curl",
              blocks: [
                {
                  type: "paragraph",
                  text: "Começamos com curl porque ele mostra a requisição crua, sem nenhuma camada escondendo detalhes. Passe o cursor (ou toque) nas anotações para ver o que cada parte faz.",
                },
                {
                  type: "code",
                  language: "bash",
                  code: curl,
                  annotations: [
                    { lines: [1, 1], label: "Endpoint", text: "O endereço da Messages API. Todo pedido de texto passa por ele, com o método POST." },
                    { lines: [2, 2], label: "Tipo do corpo", text: "Avisa que o corpo da requisição é JSON." },
                    { lines: [3, 3], label: "Chave", text: "Lida da variável de ambiente — por isso o `$`. Se a variável estiver vazia, o resultado é um erro 401." },
                    { lines: [4, 4], label: "Versão da API", text: "Fixa o formato da API que seu código espera. Mudanças incompatíveis só chegam quando você troca essa data. Veja [versionamento](https://platform.claude.com/docs/en/api/versioning)." },
                    { lines: [6, 7], label: "Modelo e teto", text: "Qual modelo responde e o máximo de tokens que ele pode gerar. O raciocínio do modelo também conta para esse teto." },
                    { lines: [8, 10], label: "Mensagens", text: "A conversa. Aqui, um único turno do usuário. A primeira mensagem sempre é `user`." },
                  ],
                },
              ],
            },
            {
              title: "Leia a resposta campo a campo",
              blocks: [
                {
                  type: "paragraph",
                  text: "Se deu certo, o terminal mostra um JSON parecido com este. Os valores mudam a cada chamada; a estrutura, não.",
                },
                {
                  type: "code",
                  language: "json",
                  code: response,
                  annotations: [
                    { lines: [2, 5], label: "Identificação", text: "Id único da mensagem (guarde em logs para investigar problemas), o papel `assistant` e o modelo que respondeu." },
                    { lines: [6, 16], label: "Blocos de conteúdo", text: "`content` é uma **lista**. Pode vir um bloco `thinking` (o raciocínio do modelo, com o texto omitido por padrão) antes do bloco `text`. Por isso o código nunca deve ler `content[0]` às cegas: filtre por `type`." },
                    { lines: [17, 19], label: "Por que parou", text: "`end_turn` significa que o modelo terminou. `max_tokens` significa que a resposta foi cortada pelo teto — aumente o limite. `stop_details` só é preenchido quando o modelo recusa um pedido." },
                    { lines: [20, 23], label: "Consumo", text: "Tokens de entrada e de saída desta chamada — a base do custo. Outros campos (como os de cache) podem aparecer aqui." },
                  ],
                },
                {
                  type: "callout",
                  tone: "tip",
                  text: "Com o [jq](https://jqlang.org) instalado, adicione `| jq -r '.content[] | select(.type == \"text\") | .text'` ao final do comando curl para ver só o texto.",
                },
              ],
            },
            {
              title: "Repita com um SDK",
              blocks: [
                {
                  type: "paragraph",
                  text: "Em um projeto real, use o SDK oficial: ele monta os cabeçalhos, tipa a resposta, repete automaticamente em falhas temporárias e transforma erros em exceções específicas.",
                },
                {
                  type: "codeTabs",
                  tabs: [
                    { label: "Node.js", language: "javascript", filename: "primeira-chamada.mjs", code: node },
                    { label: "Python", language: "python", filename: "primeira_chamada.py", code: python },
                  ],
                },
                {
                  type: "codeTabs",
                  tabs: [
                    { label: "Node.js", language: "bash", code: "npm install @anthropic-ai/sdk\nnode primeira-chamada.mjs" },
                    { label: "Python", language: "bash", code: "pip install anthropic\npython primeira_chamada.py" },
                  ],
                  caption: "Instale o pacote e rode o arquivo no mesmo terminal em que a variável `ANTHROPIC_API_KEY` foi definida.",
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: "experimente",
      title: "Experimente agora",
      phase: "experimentar",
      kind: "pratica",
      blocks: [
        {
          type: "playground",
          playground: "ai-request",
          title: "Monte uma requisição e veja a resposta",
          intro: "Altere o modelo, o system prompt e a mensagem: o código ao lado se atualiza na hora, em curl, Node.js e Python. Use os botões de simulação para ver como cada erro realmente chega.",
        },
      ],
    },
    {
      id: "exemplos",
      title: "Exemplos práticos",
      phase: "aplicar",
      kind: "exemplos",
      blocks: [
        { type: "heading", text: "Uma função reutilizável de resumo" },
        {
          type: "paragraph",
          text: "O `system` define o comportamento fixo; a mensagem do usuário traz o dado variável, delimitado por tags. Essa separação deixa o resultado mais previsível e mais fácil de testar.",
        },
        { type: "code", language: "javascript", filename: "resumir.mjs", code: summarize },
        { type: "heading", text: "Tratando erros do jeito certo" },
        {
          type: "paragraph",
          text: "Use as classes de erro do SDK em vez de comparar mensagens de texto. Verifique da mais específica para a mais genérica.",
        },
        { type: "code", language: "javascript", filename: "erros.mjs", code: errors },
      ],
    },
  ],
  mistakes: [
    {
      title: "401 — authentication_error",
      symptom: "A resposta traz `\"type\": \"authentication_error\"`.",
      cause: "A chave não chegou à API: variável vazia, definida em outro terminal, digitada errada ou revogada.",
      solution: [
        { type: "paragraph", text: "Confira se a variável existe no terminal atual e se começa com `sk-ant-`. Se tiver dúvida, crie uma chave nova." },
        { type: "code", language: "bash", code: `echo "\${ANTHROPIC_API_KEY:0:7}"   # deve imprimir sk-ant-` },
      ],
    },
    {
      title: "400 — temperature (ou top_p/top_k) não aceito",
      symptom: "Um exemplo antigo da internet falha com `invalid_request_error` mencionando `temperature`.",
      cause: "Na versão `2026-10-21` da API, os parâmetros `temperature`, `top_p` e `top_k` não são mais aceitos na Messages API — nem com o valor padrão.",
      solution: [
        { type: "paragraph", text: "Remova esses campos da requisição. Para controlar o quanto o modelo se aprofunda, use `output_config.effort` (`low`, `medium`, `high`…). Detalhes no [guia de migração](https://platform.claude.com/docs/en/api/migration-2026-10-21)." },
      ],
    },
    {
      title: "400 — campo obrigatório ausente",
      cause: "Faltou `model`, `max_tokens` ou `messages`, a lista de mensagens está vazia ou o JSON está mal formado (aspas, vírgulas).",
      solution: [
        { type: "paragraph", text: "Leia a mensagem do erro: ela aponta o campo. No curl, um JSON quebrado costuma ser aspas simples dentro do corpo — prefira montar o corpo em um arquivo e enviar com `-d @corpo.json`." },
      ],
    },
    {
      title: "404 — modelo não encontrado",
      cause: "Id de modelo digitado errado, com sufixo de data inventado, ou indisponível para sua organização.",
      solution: [
        { type: "paragraph", text: "Copie o id exatamente da [lista de modelos](https://platform.claude.com/docs/en/about-claude/models/overview), por exemplo `claude-opus-5-5`, sem acrescentar datas." },
      ],
    },
    {
      title: "429 — rate_limit_error",
      cause: "Muitas requisições ou tokens em pouco tempo para o seu nível de uso.",
      solution: [
        { type: "paragraph", text: "Espere o tempo indicado no cabeçalho `retry-after` e tente de novo. Os SDKs já repetem automaticamente duas vezes. Se acontecer sempre, reveja seus [limites de uso](https://platform.claude.com/docs/en/api/rate-limits)." },
      ],
    },
    {
      title: "Resposta cortada no meio",
      symptom: "O texto termina abruptamente e `stop_reason` é `max_tokens`.",
      cause: "O teto de `max_tokens` foi atingido — lembre que o raciocínio do modelo também conta.",
      solution: [{ type: "paragraph", text: "Aumente `max_tokens` e trate `stop_reason === \"max_tokens\"` no código, em vez de assumir que a resposta está completa." }],
    },
    {
      title: "Chave exposta no navegador",
      cause: "A chamada foi feita direto do front-end (React, HTML), e a chave ficou visível para qualquer visitante.",
      solution: [
        { type: "paragraph", text: "Chamadas à API de IA sempre saem do **servidor**: uma rota de API, função serverless ou backend. O navegador conversa com o seu servidor, nunca direto com a API. Veja [Anatomia de um SaaS](/biblioteca/anatomia-de-um-saas)." },
      ],
    },
  ],
  bestPractices: [
    "Uma chave por ambiente (desenvolvimento, produção) e por projeto — revogar uma não derruba as outras.",
    "Chame a API apenas do servidor; o navegador nunca vê a chave.",
    "Filtre `content` por `type` em vez de ler `content[0]`.",
    "Registre `id`, `stop_reason` e `usage` de cada chamada: é o que permite investigar erros e controlar custos.",
    "Deixe o comportamento fixo no `system` e o dado variável na mensagem, delimitado por tags.",
    "Use as classes de erro do SDK e deixe a repetição automática cuidar de falhas temporárias.",
  ],
  checklist: [
    "Criei uma chave com nome descritivo e guardei fora do código",
    "`.env` está no `.gitignore` antes do primeiro commit",
    "A requisição com curl retornou uma resposta com `stop_reason: end_turn`",
    "Sei extrair o texto filtrando os blocos por `type`",
    "Rodei o mesmo pedido com o SDK em Node.js ou Python",
    "Sei o que fazer diante de um erro 400, 401 ou 429",
  ],
  next: [
    { slug: "prompts-com-variaveis", text: "Transforme pedidos soltos em prompts reutilizáveis, com variáveis e formato de saída." },
    { slug: "anatomia-de-um-saas", text: "Veja onde a chamada à API se encaixa na arquitetura de um produto real." },
    { slug: "agente-com-ferramentas", text: "Dê ferramentas ao modelo e construa seu primeiro agente." },
  ],
  resources: [
    { label: "Referência da Messages API", url: "https://platform.claude.com/docs/en/api/messages/create" },
    { label: "Erros da API", url: "https://platform.claude.com/docs/en/api/errors" },
    { label: "Limites de uso", url: "https://platform.claude.com/docs/en/api/rate-limits" },
    { label: "Visão geral dos modelos", url: "https://platform.claude.com/docs/en/about-claude/models/overview" },
  ],
};
