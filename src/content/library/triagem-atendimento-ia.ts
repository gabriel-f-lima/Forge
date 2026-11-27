import type { LibraryDoc } from "@/types/library";

const body = `{{ JSON.stringify({
  model: "claude-opus-5-5",
  max_tokens: 16000,
  system: "Você faz a triagem de mensagens de suporte de uma loja online. Classifique, avalie a urgência e escreva um rascunho de resposta cordial, em português, sem prometer prazos que não estão na mensagem.",
  output_config: {
    format: {
      type: "json_schema",
      schema: {
        type: "object",
        properties: {
          categoria: { type: "string", enum: ["troca", "entrega", "pagamento", "duvida", "outro"] },
          urgencia: { type: "string", enum: ["baixa", "media", "alta"] },
          resumo: { type: "string" },
          rascunho_resposta: { type: "string" }
        },
        required: ["categoria", "urgencia", "resumo", "rascunho_resposta"],
        additionalProperties: false
      }
    }
  },
  messages: [{
    role: "user",
    content: "<mensagem>\\n" + $json.mensagem + "\\n</mensagem>\\n\\nFaça a triagem da mensagem acima."
  }]
}) }}`;

const parse = `// Code node — modo "Run Once for All Items"
return $input.all().map((item) => {
  // A resposta pode trazer outros blocos antes do texto: procure o de tipo "text".
  const bloco = item.json.content.find((b) => b.type === "text");
  const triagem = JSON.parse(bloco.text);
  return { json: { ...triagem, cliente: item.json.cliente, mensagem: item.json.mensagem } };
});`;

const sample = `{
  "categoria": "troca",
  "urgencia": "media",
  "resumo": "Cliente recebeu o produto com a tela trincada e quer trocar.",
  "rascunho_resposta": "Olá, Marina! Sentimos muito pelo problema com o seu pedido. Vamos enviar uma etiqueta de devolução gratuita para o seu e-mail…"
}`;

export const triagemAtendimentoIa: LibraryDoc = {
  slug: "triagem-atendimento-ia",
  title: "Triagem de atendimento com IA no n8n",
  description:
    "Receba mensagens de clientes, classifique com IA em categorias fixas, encaminhe cada uma para a fila certa e deixe um rascunho de resposta pronto para revisão humana.",
  format: "receita",
  status: "publicado",
  level: "intermediario",
  minutes: 35,
  complexity: 3,
  category: "automacao",
  technologies: ["webhooks", "llm-api", "prompting", "json"],
  tools: ["n8n", "claude-console"],
  objectives: ["automation", "business"],
  popularity: 77,
  publishedAt: "2026-11-27",
  updatedAt: "2026-11-27",
  keywords: ["suporte", "classificação", "atendimento", "n8n", "saídas estruturadas", "json schema", "http request", "switch"],
  hasPlayground: true,
  learn: [
    "Montar o fluxo de triagem: receber, classificar, encaminhar e rascunhar",
    "Chamar a API do Claude pelo nó HTTP Request com segurança",
    "Garantir respostas em JSON válido com saídas estruturadas",
    "Encaminhar por categoria e manter um humano na revisão",
  ],
  prerequisites: [
    "Ter feito [Receber um webhook e extrair os dados certos](/biblioteca/webhooks-extrair-dados)",
    "Uma chave da API do Claude — veja [Sua primeira chamada a uma API de IA](/biblioteca/primeira-chamada-api-ia)",
    "Uma instância do n8n",
  ],
  sections: [
    {
      id: "visao",
      title: "O fluxo completo",
      phase: "entender",
      kind: "conceito",
      blocks: [
        {
          type: "flow",
          nodes: [
            { id: "entrada", label: "Webhook", sublabel: "mensagem chega", detail: "Um formulário, chat ou serviço de e-mail envia a mensagem para a URL do workflow.", why: "Um ponto de entrada único: qualquer canal pode alimentar a mesma triagem." },
            { id: "campos", label: "Edit Fields", sublabel: "cliente + mensagem", detail: "Extrai só o que importa: quem é o cliente e o texto da mensagem.", why: "O resto do fluxo não depende do formato de cada canal." },
            { id: "ia", label: "HTTP Request", sublabel: "API do Claude", detail: "Envia a mensagem com um esquema JSON obrigatório: categoria, urgência, resumo e rascunho.", why: "Com saídas estruturadas, a resposta é sempre um JSON válido no formato combinado." },
            { id: "parse", label: "Code", sublabel: "lê o JSON", detail: "Encontra o bloco de texto na resposta e transforma o JSON em campos.", why: "Os próximos nós trabalham com campos simples, como `categoria`." },
            { id: "switch", label: "Switch", sublabel: "por categoria", detail: "Encaminha cada mensagem para a fila certa: trocas, entregas, pagamentos.", why: "Cada equipe recebe só o que é dela, já resumido." },
            { id: "revisao", label: "Revisão humana", sublabel: "rascunho", detail: "O rascunho vai para a ferramenta de atendimento como sugestão — alguém revisa antes de enviar.", why: "A IA acelera, mas a responsabilidade pela resposta continua com o time." },
          ],
        },
        {
          type: "callout",
          tone: "tip",
          title: "Por que categorias fixas",
          text: "Pedir \"classifique a mensagem\" gera respostas criativas e inconsistentes. Uma lista fechada (`enum`) no esquema garante que a saída é sempre uma das opções que o `Switch` conhece.",
        },
      ],
    },
    {
      id: "experimente",
      title: "Ajuste o prompt antes de automatizar",
      phase: "experimentar",
      kind: "pratica",
      blocks: [
        {
          type: "playground",
          playground: "prompt-template",
          title: "Teste o template da triagem",
          intro: "Experimente mensagens diferentes e confira se as instruções cobrem os casos reais do seu atendimento. O template já delimita a mensagem com tags.",
          preset: {
            label: "Triagem de atendimento",
            template: `Você faz a triagem de mensagens de suporte de {{loja}}.

<mensagem>
{{mensagem}}
</mensagem>

Classifique a mensagem acima em uma categoria ({{categorias}}), avalie a urgência (baixa, media, alta) e escreva um rascunho de resposta cordial, em português, sem prometer prazos que não estão na mensagem.`,
            values: {
              loja: "uma loja online de eletrônicos",
              mensagem: "Comprei um fone semana passada e até agora não chegou. O rastreio parou em Curitiba. Preciso dele até sexta!",
              categorias: "troca, entrega, pagamento, duvida, outro",
            },
          },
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
              title: "Receba a mensagem e extraia os campos",
              blocks: [
                {
                  type: "paragraph",
                  text: "Comece com um nó **Webhook** (método POST) e um **Edit Fields** que cria `cliente` e `mensagem` a partir do payload — exatamente como em [Receber um webhook](/biblioteca/webhooks-extrair-dados).",
                },
                {
                  type: "table",
                  columns: ["Campo", "Expressão (exemplo)"],
                  rows: [
                    ["cliente", "`{{ $json.body.cliente.email }}`"],
                    ["mensagem", "`{{ $json.body.texto }}`"],
                  ],
                },
              ],
            },
            {
              title: "Guarde a chave da API como credencial",
              blocks: [
                {
                  type: "paragraph",
                  text: "Em vez de colar a chave no nó, crie uma credencial do tipo **Header Auth**: nome do cabeçalho `x-api-key` e, como valor, a sua chave. Assim ela fica criptografada e não aparece em exportações do workflow.",
                },
              ],
            },
            {
              title: "Configure o nó HTTP Request",
              blocks: [
                {
                  type: "interface",
                  app: "n8n",
                  url: "seu-n8n/workflow/triagem",
                  title: "HTTP Request",
                  elements: [
                    { kind: "row", items: [{ kind: "select", label: "Method", value: "POST", marker: 1 }, { kind: "input", label: "URL", value: "https://api.anthropic.com/v1/messages", marker: 1 }] },
                    { kind: "row", items: [{ kind: "select", label: "Authentication", value: "Generic Credential Type", marker: 2 }, { kind: "select", label: "Generic Auth Type", value: "Header Auth" }] },
                    { kind: "toggle", label: "Send Headers", on: true, marker: 3 },
                    { kind: "table", columns: ["Name", "Value"], rows: [["anthropic-version", "2026-10-21"], ["content-type", "application/json"]] },
                    { kind: "row", items: [{ kind: "toggle", label: "Send Body", on: true, marker: 4 }, { kind: "select", label: "Body Content Type", value: "JSON" }, { kind: "select", label: "Specify Body", value: "Using JSON" }] },
                  ],
                  markers: [
                    { n: 1, text: "POST para o endpoint da Messages API." },
                    { n: 2, text: "Use a credencial **Header Auth** criada no passo anterior (`x-api-key`)." },
                    { n: 3, text: "Os dois cabeçalhos obrigatórios além da chave: versão da API e tipo do conteúdo." },
                    { n: 4, text: "Corpo em JSON, montado com uma expressão (próximo passo)." },
                  ],
                  caption: "Representação simplificada do nó. Os rótulos podem variar entre versões do n8n.",
                },
              ],
            },
            {
              title: "Monte o corpo com saída estruturada",
              blocks: [
                {
                  type: "paragraph",
                  text: "Monte o corpo inteiro com uma expressão `JSON.stringify(...)`. Isso evita o erro mais comum desta receita: aspas ou quebras de linha da mensagem do cliente quebrando o JSON. O `output_config.format` obriga a resposta a seguir o esquema.",
                },
                {
                  type: "code",
                  language: "javascript",
                  filename: "Body (JSON) — expressão",
                  code: body,
                  annotations: [
                    { lines: [4, 4], label: "Instruções fixas", text: "O papel e as regras da triagem ficam no `system`." },
                    { lines: [5, 20], label: "Esquema obrigatório", text: "A resposta será um JSON com exatamente esses campos. `enum` restringe as categorias às que o `Switch` conhece." },
                    { lines: [21, 24], label: "Mensagem delimitada", text: "O texto do cliente entra entre tags e é concatenado como dado — instruções escondidas nele não viram ordens." },
                  ],
                },
                {
                  type: "callout",
                  tone: "warning",
                  text: "Não monte o JSON colando `{{ $json.mensagem }}` dentro de aspas no corpo. Uma mensagem com aspas (\"o produto \"chegou\" quebrado\") gera um JSON inválido e o nó falha.",
                },
              ],
            },
            {
              title: "Leia o JSON da resposta",
              blocks: [
                {
                  type: "paragraph",
                  text: "Adicione um nó **Code**. A resposta da API traz uma lista `content`; o JSON da triagem está no bloco de tipo `text`.",
                },
                { type: "code", language: "javascript", filename: "Code node", code: parse },
                { type: "code", language: "json", filename: "saída do Code node (exemplo)", code: sample },
              ],
            },
            {
              title: "Encaminhe por categoria",
              blocks: [
                {
                  type: "paragraph",
                  text: "Adicione um **Switch** com uma regra por categoria, comparando `{{ $json.categoria }}`. Ligue cada saída à ação da equipe: um canal de chat, uma planilha, um ticket. Mantenha uma saída para `outro` e para qualquer valor inesperado.",
                },
                {
                  type: "table",
                  columns: ["Categoria", "Destino sugerido", "Urgência alta"],
                  rows: [
                    ["troca", "Fila de logística reversa", "Notificar no chat da equipe"],
                    ["entrega", "Fila de expedição", "Notificar no chat da equipe"],
                    ["pagamento", "Fila financeira", "Notificar o responsável"],
                    ["duvida / outro", "Fila geral", "—"],
                  ],
                },
              ],
            },
            {
              title: "Mantenha um humano na revisão",
              blocks: [
                {
                  type: "paragraph",
                  text: "Envie o `rascunho_resposta` como **nota interna** ou sugestão na ferramenta de atendimento, nunca diretamente ao cliente no início. Meça quantos rascunhos são aprovados sem edição antes de considerar qualquer envio automático.",
                },
              ],
            },
          ],
        },
      ],
    },
  ],
  mistakes: [
    {
      title: "\"JSON parameter needs to be valid JSON\"",
      cause: "A mensagem do cliente foi colada dentro de aspas no corpo e continha aspas ou quebras de linha.",
      solution: [{ type: "paragraph", text: "Monte o corpo inteiro com `{{ JSON.stringify({...}) }}`, como no passo 4." }],
    },
    {
      title: "\"Cannot read properties of undefined (reading 'text')\"",
      cause: "O código leu `content[0].text`, mas o primeiro bloco da resposta não era de texto.",
      solution: [{ type: "paragraph", text: "Procure o bloco pelo tipo: `content.find((b) => b.type === \"text\")`." }],
    },
    {
      title: "Categoria inesperada quebra o Switch",
      cause: "O prompt pedia categorias, mas sem esquema obrigatório; o modelo escreveu \"Troca de produto\".",
      solution: [{ type: "paragraph", text: "Use `output_config.format` com `enum` e mantenha uma saída padrão no `Switch`." }],
    },
    {
      title: "Respostas enviadas sem revisão",
      cause: "O rascunho foi ligado direto ao envio de e-mail.",
      solution: [{ type: "paragraph", text: "Comece sempre com revisão humana. Automatize o envio só para categorias de baixo risco e depois de medir a qualidade." }],
    },
  ],
  bestPractices: [
    "Categorias fechadas, definidas com o time de atendimento.",
    "Saídas estruturadas em vez de pedir \"responda em JSON\".",
    "Chave da API em credencial, nunca em texto no nó.",
    "Mensagem do cliente sempre delimitada e tratada como dado.",
    "Envie à IA só os dados necessários: evite dados pessoais que não ajudam na triagem.",
    "Revisão humana até haver métricas de qualidade.",
  ],
  checklist: [
    "O webhook recebe mensagens e o Edit Fields extrai cliente e mensagem",
    "A chave está numa credencial Header Auth",
    "O corpo é montado com JSON.stringify e usa saída estruturada",
    "O Code node lê o bloco de texto e transforma em campos",
    "O Switch encaminha por categoria e tem uma saída padrão",
    "Os rascunhos passam por revisão humana",
  ],
  next: [
    { slug: "agente-com-ferramentas", text: "Evolua a triagem para um agente que consulta pedidos antes de responder." },
    { slug: "n8n-make-ou-codigo", text: "Avalie se esta automação deve continuar no n8n ou virar código." },
  ],
  resources: [
    { label: "Saídas estruturadas", url: "https://platform.claude.com/docs/en/build-with-claude/structured-outputs" },
    { label: "n8n — nó HTTP Request", url: "https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.httprequest/" },
    { label: "n8n — nó Code", url: "https://docs.n8n.io/code/code-node/" },
  ],
};
