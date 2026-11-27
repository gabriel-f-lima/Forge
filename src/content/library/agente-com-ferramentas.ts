import type { LibraryDoc } from "@/types/library";

const toolDef = `export const tools = [
  {
    name: "consultar_pedido",
    description:
      "Consulta o status de entrega de um pedido da loja pelo código. " +
      "Use quando o cliente perguntar sobre envio, entrega ou rastreio de um pedido específico.",
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        pedido_id: { type: "string", description: "Código do pedido, no formato PED-0000" },
      },
      required: ["pedido_id"],
      additionalProperties: false,
    },
  },
];`;

const toolImpl = `// Simula um banco de pedidos. No seu projeto, aqui entra uma consulta real.
const PEDIDOS = new Map([
  ["PED-2041", { status: "enviado", transportadora: "Correios", previsao_entrega: "28/11" }],
  ["PED-2042", { status: "separando", transportadora: null, previsao_entrega: "02/12" }],
]);

export async function consultarPedido(pedidoId) {
  // Nunca confie cegamente na entrada gerada pelo modelo: valide.
  if (!/^PED-\\d{4}$/.test(pedidoId)) throw new Error("Código inválido. Use o formato PED-0000.");
  const pedido = PEDIDOS.get(pedidoId);
  if (!pedido) throw new Error("Pedido não encontrado no sistema.");
  return pedido;
}`;

const loop = `import Anthropic from "@anthropic-ai/sdk";
import { tools } from "./ferramentas.mjs";
import { consultarPedido } from "./pedidos.mjs";

const client = new Anthropic();

async function executar(nome, entrada) {
  if (nome === "consultar_pedido") return JSON.stringify(await consultarPedido(entrada.pedido_id));
  throw new Error(\`Ferramenta desconhecida: \${nome}\`);
}

export async function perguntar(pergunta) {
  const messages = [{ role: "user", content: pergunta }];

  for (let volta = 0; volta < 10; volta++) {
    const response = await client.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      tools,
      messages,
    });

    // Sem pedido de ferramenta: é a resposta final.
    if (response.stop_reason !== "tool_use") {
      return response.content
        .filter((b) => b.type === "text")
        .map((b) => b.text)
        .join("\\n");
    }

    // 1. Guarde a resposta do modelo (com os blocos tool_use) no histórico.
    messages.push({ role: "assistant", content: response.content });

    // 2. Execute cada ferramenta pedida e junte TODOS os resultados numa só mensagem.
    const resultados = [];
    for (const bloco of response.content) {
      if (bloco.type !== "tool_use") continue;
      try {
        const saida = await executar(bloco.name, bloco.input);
        resultados.push({ type: "tool_result", tool_use_id: bloco.id, content: saida });
      } catch (erro) {
        resultados.push({ type: "tool_result", tool_use_id: bloco.id, content: String(erro.message ?? erro), is_error: true });
      }
    }
    messages.push({ role: "user", content: resultados });
  }

  throw new Error("O agente excedeu o limite de voltas.");
}

if (process.argv[2]) console.log(await perguntar(process.argv[2]));`;

const runner = `import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { consultarPedido } from "./pedidos.mjs";

const client = new Anthropic();

const consultar = betaZodTool({
  name: "consultar_pedido",
  description: "Consulta o status de entrega de um pedido da loja pelo código.",
  inputSchema: z.object({ pedido_id: z.string().describe("Código do pedido, no formato PED-0000") }),
  run: async ({ pedido_id }) => JSON.stringify(await consultarPedido(pedido_id)),
});

// O SDK executa o ciclo: chama o modelo, roda as ferramentas e repete até o fim.
const final = await client.beta.messages.toolRunner({
  model: "claude-opus-5-5",
  max_tokens: 16000,
  tools: [consultar],
  messages: [{ role: "user", content: "Meu pedido PED-2041 já foi enviado?" }],
});

for (const block of final.content) if (block.type === "text") console.log(block.text);`;

export const agenteComFerramentas: LibraryDoc = {
  slug: "agente-com-ferramentas",
  title: "Seu primeiro agente com ferramentas",
  description:
    "Dê ao modelo ferramentas que ele pode pedir para usar — consultar dados, criar registros — e entenda, passo a passo, o ciclo de decisão que transforma uma chamada de API em um agente.",
  format: "guia",
  status: "publicado",
  level: "intermediario",
  minutes: 45,
  complexity: 4,
  category: "ia-aplicada",
  technologies: ["llm-api", "claude", "nodejs", "json"],
  tools: ["claude-console", "editor-codigo", "terminal"],
  objectives: ["agent", "saas", "automation"],
  popularity: 92,
  publishedAt: "2026-11-27",
  updatedAt: "2026-11-27",
  keywords: ["tool use", "function calling", "agente", "ferramentas", "tool_use", "tool_result", "tool runner", "managed agents"],
  learn: [
    "Como o modelo decide pedir uma ferramenta — e por que ele nunca a executa sozinho",
    "Definir ferramentas com nome, descrição e esquema de entrada validado",
    "Escrever o ciclo completo: pedir, executar, devolver e repetir até a resposta final",
    "Tratar falhas de ferramenta sem derrubar o agente",
    "Quando usar o ciclo manual, o Tool Runner do SDK ou um agente gerenciado",
  ],
  prerequisites: [
    "Ter feito [Sua primeira chamada a uma API de IA](/biblioteca/primeira-chamada-api-ia)",
    "Node.js 20+ e a variável `ANTHROPIC_API_KEY` configurada",
    "Noções de JSON Schema ajudam, mas o guia explica o necessário",
  ],
  sections: [
    {
      id: "conceito",
      title: "O que muda quando o modelo usa ferramentas",
      phase: "entender",
      kind: "conceito",
      blocks: [
        {
          type: "paragraph",
          text: "Sozinho, um modelo só sabe o que estava nos dados de treinamento e no que você enviou. Com **ferramentas**, ele pode pedir informações e ações ao seu sistema: \"consulte o pedido PED-2041\", \"crie um chamado\". Um agente nada mais é do que esse ciclo — o modelo pede, o seu código executa, o resultado volta — repetido até a tarefa terminar.",
        },
        {
          type: "sequence",
          title: "Uma pergunta, uma ferramenta, uma resposta",
          participants: [
            { id: "usuario", label: "Usuário" },
            { id: "app", label: "Seu código", sublabel: "servidor" },
            { id: "api", label: "API do Claude" },
            { id: "tool", label: "Ferramenta", sublabel: "banco de pedidos" },
          ],
          messages: [
            { from: "usuario", to: "app", label: "\"Meu pedido já saiu?\"", detail: "A pergunta chega ao seu servidor — nunca direto à API, porque a chave mora no servidor.", kind: "request" },
            { from: "app", to: "api", label: "pergunta + ferramentas", detail: "A requisição leva a mensagem e a lista de ferramentas disponíveis, com descrição e esquema de entrada de cada uma.", kind: "request" },
            { from: "api", to: "app", label: "tool_use", detail: "O modelo conclui que precisa de dados e devolve `stop_reason: \"tool_use\"` com o nome da ferramenta e a entrada preenchida. **Ele não executa nada.**", kind: "response" },
            { from: "app", to: "tool", label: "consultar_pedido()", detail: "Seu código decide se executa, valida a entrada e chama a função real — aqui você aplica permissões, limites e confirmações.", kind: "request" },
            { from: "tool", to: "app", label: "resultado", detail: "A função devolve os dados (ou um erro).", kind: "response" },
            { from: "app", to: "api", label: "tool_result", detail: "Você reenvia o histórico com a resposta anterior do modelo e um bloco `tool_result` ligado ao mesmo id do pedido.", kind: "request" },
            { from: "api", to: "app", label: "texto final", detail: "Com o resultado, o modelo responde e devolve `stop_reason: \"end_turn\"`: hora de sair do ciclo.", kind: "response" },
            { from: "app", to: "usuario", label: "resposta", detail: "O texto final volta para a interface.", kind: "response" },
          ],
          caption: "Use as setas para percorrer cada mensagem.",
        },
        {
          type: "definitions",
          items: [
            { term: "Ferramenta (tool)", text: "Uma capacidade que você oferece ao modelo: nome, descrição em linguagem natural e o esquema da entrada." },
            { term: "input_schema", text: "JSON Schema da entrada. Com `strict: true`, a entrada gerada segue exatamente o esquema." },
            { term: "tool_use", text: "Bloco na resposta do modelo pedindo uma ferramenta: traz `id`, `name` e `input`." },
            { term: "tool_result", text: "Bloco que você devolve com o resultado, ligado ao pedido pelo `tool_use_id`. Use `is_error: true` quando falhar." },
            { term: "stop_reason", text: "`tool_use` = o modelo quer uma ferramenta; `end_turn` = terminou. É o que controla o ciclo." },
          ],
        },
        {
          type: "callout",
          tone: "warning",
          title: "O modelo propõe, o seu código decide",
          text: "Toda execução passa pelo seu código. Para ações com efeito real — pagar, apagar, enviar — valide a entrada, aplique permissões do usuário e peça confirmação humana quando o erro for caro.",
        },
        {
          type: "quiz",
          questions: [
            {
              prompt: "Quem executa a função `consultar_pedido` quando o modelo devolve um bloco `tool_use`?",
              options: [
                { text: "O próprio modelo, nos servidores da API", explain: "O modelo apenas descreve qual ferramenta quer e com qual entrada. Com ferramentas definidas por você, a execução é sempre sua." },
                { text: "O seu código, que decide se e como executar", correct: true, explain: "Exato: você recebe o pedido, valida, executa e devolve o resultado como `tool_result`." },
                { text: "O navegador do usuário", explain: "A chamada à API e a execução das ferramentas ficam no servidor, onde estão as chaves e as permissões." },
              ],
            },
            {
              prompt: "O modelo pediu duas ferramentas na mesma resposta. Como os resultados devem voltar?",
              options: [
                { text: "Em duas mensagens `user` separadas, uma por resultado", explain: "Separar os resultados em várias mensagens desestimula o modelo a fazer chamadas em paralelo." },
                { text: "Juntos, numa única mensagem `user` com os dois `tool_result`", correct: true, explain: "Todos os resultados de uma rodada voltam juntos, cada um com o seu `tool_use_id`." },
                { text: "Só o primeiro; o modelo pede o segundo de novo", explain: "Todo `tool_use` precisa de um `tool_result` correspondente na próxima mensagem." },
              ],
            },
            {
              prompt: "A consulta ao banco falhou. O que fazer?",
              options: [
                { text: "Lançar a exceção e encerrar o atendimento", explain: "O agente perde a chance de se recuperar — por exemplo, pedindo o código correto ao usuário." },
                { text: "Devolver um `tool_result` com `is_error: true` e a mensagem do erro", correct: true, explain: "O modelo entende a falha e decide o próximo passo: tentar outra abordagem ou pedir mais informações." },
                { text: "Fingir que o pedido foi enviado para não frustrar o usuário", explain: "Nunca invente resultados: o modelo responderia algo falso com toda a confiança." },
              ],
            },
          ],
        },
      ],
    },
    {
      id: "experimente",
      title: "Experimente o ciclo",
      phase: "experimentar",
      kind: "pratica",
      blocks: [
        {
          type: "playground",
          playground: "agent-loop",
          title: "Percorra o ciclo de um agente",
          intro: "Avance passo a passo e veja o JSON exato de cada etapa e o histórico crescendo. Ligue \"Simular falha da ferramenta\" para ver como um erro volta ao modelo.",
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
          type: "fileTree",
          title: "O que você vai criar",
          entries: [
            { path: "agente/", note: "Pasta do exemplo" },
            { path: "agente/ferramentas.mjs", status: "new", note: "Definição das ferramentas oferecidas ao modelo" },
            { path: "agente/pedidos.mjs", status: "new", note: "A função real que a ferramenta chama" },
            { path: "agente/agente.mjs", status: "new", note: "O ciclo do agente" },
            { path: "agente/.env", status: "new", note: "`ANTHROPIC_API_KEY` — fora do controle de versão" },
          ],
        },
        {
          type: "steps",
          steps: [
            {
              title: "Defina a ferramenta",
              blocks: [
                {
                  type: "paragraph",
                  text: "A **descrição** é o que o modelo lê para decidir quando usar a ferramenta: diga o que ela faz e em que situação usar. O esquema define a entrada; com `strict: true` (e `additionalProperties: false`), a entrada gerada segue o esquema à risca.",
                },
                {
                  type: "code",
                  language: "javascript",
                  filename: "ferramentas.mjs",
                  code: toolDef,
                  annotations: [
                    { lines: [3, 3], label: "Nome", text: "Curto e descritivo, em `snake_case`. É o que aparece em `tool_use.name`." },
                    { lines: [4, 6], label: "Descrição", text: "O fator que mais influencia o uso correto. Inclua quando usar — e, se ajudar, quando não usar." },
                    { lines: [7, 7], label: "Modo estrito", text: "Garante que `input` respeite o esquema. Exige `additionalProperties: false`." },
                    { lines: [8, 15], label: "Esquema", text: "JSON Schema da entrada. Descreva cada campo — o modelo usa essas descrições para preencher os valores." },
                  ],
                },
              ],
            },
            {
              title: "Implemente a função real",
              blocks: [
                {
                  type: "paragraph",
                  text: "A ferramenta é uma função comum do seu sistema. Trate a entrada como dado externo: valide formato, permissões e limites antes de executar.",
                },
                { type: "code", language: "javascript", filename: "pedidos.mjs", code: toolImpl },
              ],
            },
            {
              title: "Escreva o ciclo",
              blocks: [
                {
                  type: "paragraph",
                  text: "O ciclo repete enquanto o modelo pedir ferramentas. Repare nos três cuidados: guardar a resposta do modelo antes dos resultados, juntar todos os `tool_result` numa só mensagem e limitar o número de voltas.",
                },
                {
                  type: "code",
                  language: "javascript",
                  filename: "agente.mjs",
                  code: loop,
                  annotations: [
                    { lines: [15, 21], label: "Chamada com ferramentas", text: "A mesma Messages API de sempre, agora com `tools`. O histórico inteiro vai em cada volta." },
                    { lines: [23, 29], label: "Condição de saída", text: "Qualquer `stop_reason` diferente de `tool_use` encerra o ciclo. Em produção, trate `max_tokens` e `refusal` separadamente." },
                    { lines: [31, 32], label: "Histórico", text: "A resposta do modelo (com os `tool_use`) precisa estar no histórico antes dos resultados — senão a API rejeita a requisição." },
                    { lines: [34, 44], label: "Execução e erros", text: "Cada pedido vira um `tool_result` com o mesmo id. Falhas voltam com `is_error: true`, sem derrubar o agente." },
                    { lines: [45, 45], label: "Uma mensagem só", text: "Todos os resultados da rodada vão juntos." },
                    { lines: [48, 48], label: "Limite de voltas", text: "Protege contra ciclos infinitos e custos inesperados." },
                  ],
                },
              ],
            },
            {
              title: "Rode e observe",
              blocks: [
                {
                  type: "terminal",
                  steps: [
                    { command: "npm install @anthropic-ai/sdk" },
                    {
                      command: 'node --env-file=.env agente.mjs "Meu pedido PED-2041 já foi enviado?"',
                      output: "Sim! O pedido PED-2041 foi enviado pelos Correios e a previsão de entrega é 28/11.",
                      note: "O texto exato varia a cada execução; o conteúdo deve refletir os dados da ferramenta.",
                    },
                    {
                      command: 'node --env-file=.env agente.mjs "E o pedido PED-9999?"',
                      output: "Não encontrei o pedido PED-9999. Pode conferir o código no e-mail de confirmação?",
                      note: "Aqui a ferramenta falhou e o modelo se recuperou a partir do `is_error`.",
                    },
                  ],
                },
                {
                  type: "callout",
                  tone: "tip",
                  text: "Para depurar, imprima `response.stop_reason` e os blocos `tool_use` a cada volta. Você vê exatamente o que o modelo decidiu e com qual entrada.",
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: "abordagens",
      title: "Ciclo manual, Tool Runner ou agente gerenciado",
      phase: "aplicar",
      kind: "referencia",
      blocks: [
        {
          type: "paragraph",
          text: "Escrever o ciclo à mão é a melhor forma de entender o mecanismo. Em produção, você tem alternativas que fazem o mesmo trabalho com menos código:",
        },
        {
          type: "table",
          columns: ["Abordagem", "Você escreve", "Quem hospeda", "Quando usar"],
          rows: [
            ["**Ciclo manual**", "O ciclo inteiro", "Você", "Controle total de cada passo, transporte ou formato próprios"],
            ["**Tool Runner** (SDK, beta)", "Só as funções das ferramentas", "Você", "Você hospeda o agente e não quer manter o ciclo"],
            ["**Managed Agents** (beta)", "A configuração do agente", "Anthropic: o ciclo e um ambiente isolado para as ferramentas", "Agentes de longa duração, com arquivos e terminal, sem infraestrutura própria"],
          ],
          caption: "O Managed Agents cobra o tempo de sessão além dos tokens e guarda o histórico das sessões até você apagá-lo.",
        },
        { type: "heading", text: "O mesmo agente com o Tool Runner" },
        { type: "code", language: "javascript", filename: "agente-runner.mjs", code: runner, caption: "Requer `npm install @anthropic-ai/sdk zod`. O Tool Runner está em beta no SDK TypeScript." },
        {
          type: "decision",
          title: "Qual abordagem para o seu agente?",
          questions: [
            {
              prompt: "Onde o agente vai rodar?",
              options: [
                { label: "No meu servidor", scores: { manual: 1, runner: 2 } },
                { label: "Prefiro não manter infraestrutura", scores: { managed: 3 } },
              ],
            },
            {
              prompt: "Você precisa interferir em cada volta do ciclo?",
              options: [
                { label: "Sim, controle total", scores: { manual: 3 } },
                { label: "Só aprovar algumas ações", scores: { runner: 2, managed: 1 } },
                { label: "Não", scores: { runner: 2, managed: 2 } },
              ],
            },
            {
              prompt: "O agente trabalha com arquivos, terminal ou tarefas longas?",
              options: [
                { label: "Sim", scores: { managed: 3 } },
                { label: "Não, só chama minhas funções", scores: { runner: 2, manual: 1 } },
              ],
            },
          ],
          outcomes: [
            { id: "manual", label: "Ciclo manual", text: "Você mantém o código deste guia e tem controle total sobre cada requisição, inclusive streaming e formatos próprios." },
            { id: "runner", label: "Tool Runner do SDK", text: "Você define as ferramentas com seus esquemas e o SDK conduz o ciclo. Menos código, mesmo comportamento — e ganchos para aprovar ações." },
            { id: "managed", label: "Managed Agents", text: "A Anthropic hospeda o ciclo e um ambiente isolado onde as ferramentas rodam. Ideal para agentes longos com arquivos e terminal. Está em beta e cobra tempo de sessão além dos tokens." },
          ],
        },
      ],
    },
    {
      id: "custo",
      title: "Quanto custa um agente",
      phase: "aplicar",
      kind: "exemplos",
      blocks: [
        {
          type: "paragraph",
          text: "Cada volta do ciclo é uma chamada completa, e o histórico cresce a cada volta: uma tarefa com três ferramentas pode custar quatro chamadas com entrada cada vez maior. Estime antes de lançar.",
        },
        {
          type: "playground",
          playground: "ai-cost",
          title: "Estime o custo mensal",
          intro: "Ajuste os tokens por chamada e o uso esperado. Para um agente, multiplique as chamadas por usuário pelo número médio de voltas por tarefa.",
        },
      ],
    },
  ],
  mistakes: [
    {
      title: "400 — tool_use sem tool_result correspondente",
      cause: "Os resultados foram enviados sem incluir antes, no histórico, a resposta do modelo que continha os blocos `tool_use` — ou faltou um resultado para algum pedido.",
      solution: [{ type: "paragraph", text: "Sempre faça `messages.push({ role: \"assistant\", content: response.content })` antes da mensagem com os `tool_result`, e devolva um resultado para cada `tool_use.id`." }],
    },
    {
      title: "400 ao forçar o uso da ferramenta",
      symptom: "Uma requisição com `tool_choice: { type: \"any\" }` ou `{ type: \"tool\" }` é rejeitada.",
      cause: "No Claude Opus 5.5 e em outros modelos recentes, forçar a chamada de ferramenta não é aceito.",
      solution: [{ type: "paragraph", text: "Use o padrão (`auto`) e peça explicitamente no prompt (\"use a ferramenta consultar_pedido\"). Com `strict: true`, a entrada continua garantida pelo esquema. Confira se veio um `tool_use` e peça de novo se não vier." }],
    },
    {
      title: "O modelo não usa a ferramenta",
      cause: "Descrição vaga (\"busca dados\") ou que não deixa claro em que situação usar.",
      solution: [{ type: "paragraph", text: "Reescreva a descrição dizendo o que a ferramenta faz, quando usar e o formato esperado da entrada. Teste com perguntas reais dos usuários." }],
    },
    {
      title: "Ciclo infinito e conta alta",
      cause: "O código repete enquanto houver `tool_use`, sem limite — e uma ferramenta que sempre falha faz o modelo tentar de novo.",
      solution: [{ type: "paragraph", text: "Limite o número de voltas, registre cada uma e devolva erros claros para que o modelo pare de insistir." }],
    },
    {
      title: "Ação perigosa executada sem confirmação",
      cause: "Ferramentas com efeito real (estornar, apagar, enviar) executadas automaticamente a partir do pedido do modelo.",
      solution: [{ type: "paragraph", text: "Separe ferramentas de leitura e de escrita. Para escrita, confira as permissões do usuário no seu código e exija confirmação humana quando o custo de um erro for alto." }],
    },
  ],
  bestPractices: [
    "Comece com poucas ferramentas, bem descritas — cada uma com um propósito claro.",
    "Use `strict: true` com `additionalProperties: false` para entradas confiáveis.",
    "Valide toda entrada gerada pelo modelo como se viesse de um usuário.",
    "Devolva erros como `tool_result` com `is_error: true`, com mensagens úteis.",
    "Limite as voltas do ciclo e registre `stop_reason`, ferramentas e consumo de cada volta.",
    "Exija confirmação humana para ações irreversíveis.",
  ],
  checklist: [
    "Minha ferramenta tem nome, descrição clara e esquema com `strict: true`",
    "A função real valida a entrada antes de executar",
    "O ciclo guarda a resposta do modelo antes dos resultados",
    "Todos os resultados de uma rodada voltam numa única mensagem",
    "Falhas viram `tool_result` com `is_error: true`",
    "Há um limite de voltas e o consumo é registrado",
  ],
  next: [
    { slug: "perguntas-sobre-documentos", text: "Dê ao agente acesso aos seus documentos, com respostas citando a fonte." },
    { slug: "triagem-atendimento-ia", text: "Coloque um modelo para classificar e encaminhar atendimentos numa automação." },
    { href: "/agente", label: "Agente FORGE", text: "Veja o que está sendo construído no agente da plataforma." },
  ],
  resources: [
    { label: "Visão geral de tool use", url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview" },
    { label: "Referência da Messages API", url: "https://platform.claude.com/docs/en/api/messages/create" },
    { label: "Saídas estruturadas e modo estrito", url: "https://platform.claude.com/docs/en/build-with-claude/structured-outputs" },
  ],
};
