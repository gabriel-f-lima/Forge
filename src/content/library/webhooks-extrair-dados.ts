import type { LibraryDoc } from "@/types/library";
import { samplePayload } from "../samples";



const testCall = `curl -X POST "https://SEU-N8N/webhook-test/pagamentos" \\
  -H "content-type: application/json" \\
  -d @evento.json`;

const n8nOutput = `{
  "headers": { "content-type": "application/json", "...": "..." },
  "params": {},
  "query": {},
  "body": {
    "id": "evt_9f2c41",
    "type": "payment.approved",
    "data": { "...": "..." }
  }
}`;

const hmac = `import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Confere se o webhook veio mesmo do serviço de origem.
 * rawBody: o corpo EXATO recebido (string ou Buffer), antes de qualquer JSON.parse.
 */
export function assinaturaValida(rawBody, assinaturaRecebida, segredo) {
  const esperada = createHmac("sha256", segredo).update(rawBody).digest("hex");
  const a = Buffer.from(esperada);
  const b = Buffer.from(assinaturaRecebida ?? "");
  return a.length === b.length && timingSafeEqual(a, b);
}`;

export const webhooksExtrairDados: LibraryDoc = {
  slug: "webhooks-extrair-dados",
  title: "Receber um webhook e extrair os dados certos",
  description:
    "Configure uma URL que recebe eventos de outro sistema, entenda a estrutura do payload e extraia exatamente os campos que sua automação precisa — com segurança e sem processar nada duas vezes.",
  format: "guia",
  status: "publicado",
  level: "intermediario",
  minutes: 30,
  complexity: 3,
  category: "automacao",
  technologies: ["webhooks", "json", "http"],
  tools: ["n8n", "terminal"],
  objectives: ["automation", "business", "saas"],
  popularity: 81,
  publishedAt: "2026-11-22",
  updatedAt: "2026-11-27",
  keywords: ["n8n", "payload", "evento", "integração", "json path", "expressão", "hmac", "assinatura"],
  hasPlayground: true,
  learn: [
    "O que é um webhook e quando ele é melhor do que consultar uma API periodicamente",
    "Ler um payload JSON e escrever o caminho até qualquer campo",
    "Receber eventos no n8n, testar e publicar a URL de produção",
    "Validar a origem do evento e evitar processar o mesmo evento duas vezes",
  ],
  prerequisites: [
    "Uma instância do [n8n](https://docs.n8n.io) (na nuvem ou própria) com acesso pela internet",
    "Noções de JSON — o guia explica o necessário",
    "curl para enviar eventos de teste",
  ],
  sections: [
    {
      id: "conceito",
      title: "O que é um webhook",
      phase: "entender",
      kind: "conceito",
      blocks: [
        {
          type: "paragraph",
          text: "Um webhook é uma notificação: quando algo acontece em um sistema (um pagamento aprovado, um formulário enviado), ele faz uma requisição HTTP para uma URL que você informou, levando os detalhes do evento no corpo. Em vez de você perguntar \"aconteceu algo?\" a cada minuto, o sistema avisa na hora.",
        },
        {
          type: "flow",
          nodes: [
            { id: "evento", label: "Evento", sublabel: "pagamento aprovado", detail: "Algo acontece no sistema de origem.", why: "Webhooks são orientados a eventos: nada é enviado enquanto nada acontece." },
            { id: "origem", label: "Serviço de origem", sublabel: "monta o payload", detail: "O serviço serializa os dados do evento em JSON e assina a mensagem (quando oferece assinatura).", why: "A assinatura permite que você confirme que o evento não foi forjado." },
            { id: "post", label: "POST HTTP", sublabel: "para sua URL", detail: "O evento viaja como uma requisição POST para a URL cadastrada.", why: "Se sua URL demorar ou falhar, muitos serviços tentam de novo — por isso o mesmo evento pode chegar mais de uma vez." },
            { id: "url", label: "Sua URL", sublabel: "nó Webhook", detail: "Recebe a requisição e responde rapidamente com um status 2xx.", why: "Responder rápido evita que o serviço considere a entrega uma falha." },
            { id: "automacao", label: "Automação", sublabel: "usa os campos", detail: "Os próximos passos leem os campos necessários e executam a ação: registrar, notificar, chamar uma IA.", why: "Extrair só o que precisa deixa a automação mais simples de manter quando o payload ganhar campos novos." },
          ],
        },
        {
          type: "table",
          columns: ["", "Consulta periódica (polling)", "Webhook"],
          highlightColumn: 2,
          rows: [
            ["Quando você fica sabendo", "No próximo ciclo de consulta", "Segundos depois do evento"],
            ["Requisições desperdiçadas", "Muitas — a maioria volta vazia", "Nenhuma"],
            ["O que você precisa ter", "Só um script agendado", "Uma URL pública que fica escutando"],
            ["Risco principal", "Atraso e limite de requisições", "Eventos duplicados ou forjados"],
          ],
        },
        { type: "heading", text: "Anatomia do payload" },
        {
          type: "code",
          language: "json",
          filename: "evento.json",
          code: samplePayload,
          annotations: [
            { lines: [2, 2], label: "Id do evento", text: "Único por evento. É a chave para detectar duplicatas." },
            { lines: [3, 3], label: "Tipo", text: "Qual evento aconteceu. Uma mesma URL pode receber vários tipos — filtre por ele." },
            { lines: [5, 16], label: "Dados", text: "Os detalhes do evento. Objetos aninhados se acessam com ponto: `data.customer.email`." },
            { lines: [13, 15], label: "Lista", text: "Colchetes indicam uma lista. O primeiro item é a posição 0: `data.items[0].name`." },
          ],
        },
        {
          type: "table",
          columns: ["Caminho", "Valor"],
          rows: [
            ["`type`", "`payment.approved`"],
            ["`data.amount`", "`197.9`"],
            ["`data.customer.email`", "`marina@exemplo.com`"],
            ["`data.items[0].name`", "`Plano Builder`"],
          ],
          caption: "Ponto entra em um objeto; colchetes com número escolhem um item da lista.",
        },
      ],
    },
    {
      id: "pratique-caminhos",
      title: "Pratique os caminhos",
      phase: "experimentar",
      kind: "pratica",
      blocks: [
        {
          type: "playground",
          playground: "json-extract",
          title: "Extrator de campos",
          intro: "Cole qualquer payload e escreva caminhos como `data.customer.email`. O resultado é calculado de verdade, no seu navegador, junto com a expressão equivalente no n8n e em JavaScript.",
        },
      ],
    },
    {
      id: "passo-a-passo",
      title: "Passo a passo no n8n",
      phase: "aplicar",
      kind: "passo-a-passo",
      blocks: [
        {
          type: "steps",
          steps: [
            {
              title: "Crie o workflow e adicione o nó Webhook",
              blocks: [
                {
                  type: "paragraph",
                  text: "Em um workflow novo, adicione o gatilho **Webhook**. Ele cria duas URLs: uma de teste, que só funciona enquanto você está escutando no editor, e uma de produção, que funciona quando o workflow está ativo.",
                },
                {
                  type: "interface",
                  app: "n8n",
                  url: "seu-n8n/workflow/novo",
                  title: "Webhook",
                  elements: [
                    { kind: "tabs", items: ["Test URL", "Production URL"], active: 0, marker: 1 },
                    { kind: "secret", label: "URL", value: "https://seu-n8n/webhook-test/pagamentos", marker: 1 },
                    { kind: "row", items: [{ kind: "select", label: "HTTP Method", value: "POST", marker: 2 }, { kind: "input", label: "Path", value: "pagamentos", marker: 3 }] },
                    { kind: "select", label: "Respond", value: "Immediately", marker: 4 },
                    { kind: "button", label: "Listen for test event", primary: true, marker: 5 },
                  ],
                  markers: [
                    { n: 1, text: "Duas URLs: a de **teste** (`/webhook-test/…`) e a de **produção** (`/webhook/…`). Comece pela de teste." },
                    { n: 2, text: "Use **POST**: é o método que praticamente todos os serviços usam para enviar eventos." },
                    { n: 3, text: "Um caminho legível, que diga o que chega ali." },
                    { n: 4, text: "Responder imediatamente devolve um 2xx na hora, antes de rodar o resto do workflow." },
                    { n: 5, text: "Coloca a URL de teste em modo de escuta para capturar um evento de exemplo." },
                  ],
                  caption: "Representação simplificada do painel do nó. Os rótulos podem variar entre versões do n8n.",
                },
              ],
            },
            {
              title: "Envie um evento de teste",
              blocks: [
                {
                  type: "paragraph",
                  text: "Salve o payload de exemplo como `evento.json`, clique em **Listen for test event** e, em seguida, envie o arquivo:",
                },
                { type: "code", language: "bash", code: testCall },
                {
                  type: "callout",
                  tone: "info",
                  text: "Se o serviço de origem tiver um botão \"enviar evento de teste\", use-o: você recebe o payload real, com todos os campos que ele de fato envia.",
                },
              ],
            },
            {
              title: "Entenda onde o payload aparece",
              blocks: [
                {
                  type: "paragraph",
                  text: "O nó Webhook não entrega só o corpo: ele separa a requisição em partes. O payload que o serviço enviou fica dentro de **`body`**.",
                },
                {
                  type: "code",
                  language: "json",
                  code: n8nOutput,
                  annotations: [
                    { lines: [2, 4], label: "Metadados", text: "Cabeçalhos, parâmetros da rota e da query string. A assinatura do evento costuma vir nos cabeçalhos." },
                    { lines: [5, 9], label: "Payload", text: "O JSON enviado pelo serviço. Todo caminho que você escreveu no playground começa com `body.` dentro do n8n." },
                  ],
                },
              ],
            },
            {
              title: "Extraia os campos com expressões",
              blocks: [
                {
                  type: "paragraph",
                  text: "No próximo nó (por exemplo, **Edit Fields**), crie um campo para cada dado que a automação vai usar e preencha com uma expressão:",
                },
                {
                  type: "table",
                  columns: ["Campo", "Expressão no n8n"],
                  rows: [
                    ["evento", "`{{ $json.body.type }}`"],
                    ["pedido", "`{{ $json.body.data.order_id }}`"],
                    ["email", "`{{ $json.body.data.customer.email }}`"],
                    ["produto", "`{{ $json.body.data.items[0].name }}`"],
                  ],
                  caption: "Os passos seguintes passam a usar esses nomes curtos — se o payload mudar, você ajusta em um só lugar.",
                },
              ],
            },
            {
              title: "Filtre pelo tipo de evento",
              blocks: [
                {
                  type: "paragraph",
                  text: "Adicione um nó **If** que só deixa passar `evento` igual a `payment.approved`. Assim, quando o serviço começar a mandar outros tipos para a mesma URL, nada inesperado é executado.",
                },
              ],
            },
            {
              title: "Ative e troque para a URL de produção",
              blocks: [
                {
                  type: "paragraph",
                  text: "Ative (ou publique) o workflow e cadastre no serviço de origem a **Production URL** — a que contém `/webhook/` em vez de `/webhook-test/`.",
                },
                {
                  type: "callout",
                  tone: "warning",
                  title: "O erro mais comum",
                  text: "Cadastrar a URL de teste no serviço de origem. Ela só responde enquanto o editor está escutando — em produção, os eventos se perdem.",
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: "seguranca",
      title: "Segurança e confiabilidade",
      phase: "aplicar",
      kind: "referencia",
      blocks: [
        { type: "heading", text: "Valide a assinatura" },
        {
          type: "paragraph",
          text: "Sua URL é pública: qualquer pessoa pode enviar um POST para ela. Serviços sérios assinam cada evento com um segredo compartilhado. A verificação mais comum é um HMAC-SHA256 do corpo bruto — mas o nome do cabeçalho e o formato mudam de serviço para serviço, então siga a documentação da origem.",
        },
        { type: "code", language: "javascript", filename: "assinatura.mjs", code: hmac },
        {
          type: "playground",
          playground: "webhook-signature",
          title: "Veja a verificação acontecer",
          intro: "Gere uma assinatura e verifique-a como o seu servidor faria. Altere o payload, o segredo ou o horário e observe qual verificação falha. O cálculo é real, no seu navegador.",
        },
        { type: "heading", text: "Processe cada evento uma vez" },
        {
          type: "paragraph",
          text: "Como os serviços repetem entregas que acham que falharam, guarde o `id` de cada evento processado (em uma planilha, banco ou tabela do próprio n8n) e ignore ids repetidos. Isso se chama **idempotência**.",
        },
      ],
    },
  ],
  mistakes: [
    {
      title: "Eventos param de chegar depois de fechar o editor",
      cause: "A URL de teste (`/webhook-test/`) foi cadastrada no serviço de origem.",
      solution: [{ type: "paragraph", text: "Ative o workflow e cadastre a Production URL (`/webhook/`)." }],
    },
    {
      title: "Expressão retorna vazio",
      symptom: "`{{ $json.data.customer.email }}` não traz nada.",
      cause: "No nó Webhook, o payload fica dentro de `body`.",
      solution: [{ type: "paragraph", text: "Use `{{ $json.body.data.customer.email }}`. Na dúvida, teste o caminho no extrator acima com a saída completa do nó." }],
    },
    {
      title: "Lista acessada como objeto",
      cause: "Escrever `data.items.name` quando `items` é uma lista.",
      solution: [{ type: "paragraph", text: "Escolha a posição: `data.items[0].name`. Para processar todos os itens, use o nó de dividir listas do n8n." }],
    },
    {
      title: "O serviço reenvia o mesmo evento",
      cause: "A resposta demorou ou falhou, e o serviço tentou de novo.",
      solution: [{ type: "paragraph", text: "Responda imediatamente e guarde os ids já processados para ignorar repetições." }],
    },
    {
      title: "Qualquer um consegue disparar a automação",
      cause: "A URL é pública e nenhuma verificação de origem foi feita.",
      solution: [{ type: "paragraph", text: "Valide a assinatura do evento ou, no mínimo, ative a autenticação por cabeçalho do nó Webhook com um segredo combinado com a origem." }],
    },
  ],
  bestPractices: [
    "Capture um payload real antes de construir o resto do workflow.",
    "Extraia os campos para nomes curtos logo no início; o resto da automação não deve conhecer a estrutura do payload.",
    "Filtre por tipo de evento mesmo que hoje só chegue um tipo.",
    "Responda rápido e processe depois.",
    "Valide a origem e registre o id de cada evento processado.",
  ],
  checklist: [
    "Capturei um evento real com a URL de teste",
    "Sei escrever o caminho até qualquer campo do payload",
    "Os campos usados foram extraídos para nomes curtos",
    "Há um filtro pelo tipo de evento",
    "O workflow está ativo e o serviço usa a Production URL",
    "A origem do evento é verificada e duplicatas são ignoradas",
  ],
  next: [
    { slug: "triagem-atendimento-ia", text: "Envie os dados extraídos para uma IA classificar e responder." },
    { slug: "n8n-make-ou-codigo", text: "Entenda quando vale trocar a ferramenta de automação por código próprio." },
  ],
  resources: [
    { label: "Documentação do n8n", url: "https://docs.n8n.io" },
    { label: "Nó Webhook do n8n", url: "https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/" },
  ],
};
