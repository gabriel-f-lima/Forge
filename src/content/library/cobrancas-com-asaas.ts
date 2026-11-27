import type { LibraryDoc } from "@/types/library";

const client = `/**
 * Cliente mínimo da API do Asaas (v3), sem dependências.
 * Funciona em Node.js, rotas do Next.js e Cloudflare Workers.
 */
export class AsaasError extends Error {
  constructor(
    public status: number,
    public errors: { code: string; description: string }[],
  ) {
    super(errors.map((e) => e.description).join("; ") || \`Erro \${status} no Asaas\`);
  }
}

export async function asaas<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const response = await fetch(\`\${process.env.ASAAS_API_URL}\${path}\`, {
    method: init.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "meu-app",
      access_token: process.env.ASAAS_API_KEY!,
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new AsaasError(response.status, data.errors ?? []);
  return data as T;
}

/** Data de hoje no fuso de Brasília, no formato AAAA-MM-DD exigido pela API. */
export function hoje() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}`;

const customer = `import { asaas } from "@/lib/asaas";

export async function garantirClienteAsaas(usuario: { id: string; nome: string; email: string; cpfCnpj: string }) {
  const existente = await buscarClienteAsaasDoUsuario(usuario.id); // do seu banco
  if (existente) return existente;

  const cliente = await asaas<{ id: string }>("/customers", {
    method: "POST",
    body: {
      name: usuario.nome,
      cpfCnpj: usuario.cpfCnpj,
      email: usuario.email,
      externalReference: usuario.id,
    },
  });

  await salvarClienteAsaas(usuario.id, cliente.id); // guarde o "cus_…" no seu banco
  return cliente.id;
}`;

const subscription = `import { asaas, hoje } from "@/lib/asaas";
import { garantirClienteAsaas } from "@/lib/clientes";
import { usuarioAtual } from "@/lib/auth";

export async function POST() {
  const usuario = await usuarioAtual();
  if (!usuario) return new Response("Não autenticado", { status: 401 });

  const customerId = await garantirClienteAsaas(usuario);

  const assinatura = await asaas<{ id: string }>("/subscriptions", {
    method: "POST",
    body: {
      customer: customerId,
      billingType: "UNDEFINED", // o cliente escolhe Pix, boleto ou cartão na fatura
      value: 49.0,
      nextDueDate: hoje(),
      cycle: "MONTHLY",
      description: "Plano Builder — mensal",
      externalReference: usuario.id,
    },
  });
  await salvarAssinatura(usuario.id, assinatura.id, "pendente");

  // A assinatura gera as cobranças. Mande o usuário para a fatura da primeira.
  const cobrancas = await asaas<{ data: { id: string; invoiceUrl: string }[] }>(
    \`/subscriptions/\${assinatura.id}/payments\`,
  );
  return Response.json({ url: cobrancas.data[0]?.invoiceUrl });
}`;

const pix = `import { asaas, hoje } from "@/lib/asaas";

export async function criarCobrancaPix(customerId: string, pedidoId: string, valor: number) {
  const cobranca = await asaas<{ id: string }>("/payments", {
    method: "POST",
    body: {
      customer: customerId,
      billingType: "PIX",
      value: valor,
      dueDate: hoje(),
      description: \`Pedido \${pedidoId}\`,
      externalReference: pedidoId,
    },
  });

  const qr = await asaas<{ encodedImage: string; payload: string; expirationDate: string }>(
    \`/payments/\${cobranca.id}/pixQrCode\`,
  );

  return {
    cobrancaId: cobranca.id,
    imagem: \`data:image/png;base64,\${qr.encodedImage}\`, // use num <img src={…} />
    copiaECola: qr.payload,
    expiraEm: qr.expirationDate,
  };
}`;

const webhook = `import { buscarUsuarioPorAssinatura, jaProcessado, registrarEvento, atualizarAcesso } from "@/lib/assinaturas";

/** Comparação em tempo constante, sem depender de APIs do Node. */
function tokenValido(recebido: string | null, esperado: string) {
  if (!recebido || recebido.length !== esperado.length) return false;
  let diferenca = 0;
  for (let i = 0; i < esperado.length; i++) diferenca |= recebido.charCodeAt(i) ^ esperado.charCodeAt(i);
  return diferenca === 0;
}

export async function POST(request: Request) {
  // 1. Só aceite chamadas com o token que você cadastrou no webhook.
  if (!tokenValido(request.headers.get("asaas-access-token"), process.env.ASAAS_WEBHOOK_TOKEN!)) {
    return new Response("Não autorizado", { status: 401 });
  }

  const evento = await request.json();

  // 2. Processe cada evento uma única vez.
  const chave = evento.id ?? \`\${evento.event}:\${evento.payment?.id ?? evento.subscription?.id}\`;
  if (await jaProcessado(chave)) return new Response("ok");

  // 3. Descubra de quem é, pela assinatura salva no seu banco.
  const assinaturaId = evento.payment?.subscription ?? evento.subscription?.id;
  const usuario = assinaturaId ? await buscarUsuarioPorAssinatura(assinaturaId) : null;

  if (usuario) {
    switch (evento.event) {
      case "PAYMENT_CONFIRMED": // cartão aprovado (o saldo é liberado depois)
      case "PAYMENT_RECEIVED": // Pix ou boleto pago
        await atualizarAcesso(usuario.id, "ativo");
        break;
      case "PAYMENT_OVERDUE":
        await atualizarAcesso(usuario.id, "inadimplente");
        break;
      case "PAYMENT_REFUNDED":
      case "SUBSCRIPTION_INACTIVATED":
      case "SUBSCRIPTION_DELETED":
        await atualizarAcesso(usuario.id, "cancelado");
        break;
    }
  }

  await registrarEvento(chave);
  return new Response("ok");
}`;

const createWebhook = `curl -X POST "$ASAAS_API_URL/webhooks" \\
  -H "Content-Type: application/json" \\
  -H "User-Agent: meu-app" \\
  -H "access_token: $ASAAS_API_KEY" \\
  -d '{
    "name": "Meu app — pagamentos",
    "url": "https://seu-dominio.com.br/api/webhooks/asaas",
    "email": "dev@seu-dominio.com.br",
    "enabled": true,
    "interrupted": false,
    "apiVersion": 3,
    "authToken": "COLE_AQUI_O_TOKEN_GERADO",
    "sendType": "SEQUENTIALLY",
    "events": [
      "PAYMENT_CONFIRMED",
      "PAYMENT_RECEIVED",
      "PAYMENT_OVERDUE",
      "PAYMENT_REFUNDED",
      "SUBSCRIPTION_INACTIVATED",
      "SUBSCRIPTION_DELETED"
    ]
  }'`;

const samplePayload = `{
  "id": "evt_05b708f961d739ea7eba7e4db318f621",
  "event": "PAYMENT_RECEIVED",
  "dateCreated": "2026-11-27 10:15:02",
  "payment": {
    "object": "payment",
    "id": "pay_080225913252",
    "customer": "cus_G7Dvo4iphUNk",
    "subscription": "sub_VXJBYgP2u0eO",
    "value": 49.0,
    "netValue": 48.01,
    "description": "Plano Builder — mensal",
    "billingType": "PIX",
    "status": "RECEIVED",
    "dueDate": "2026-11-27",
    "paymentDate": "2026-11-27",
    "invoiceUrl": "https://www.asaas.com/i/080225913252",
    "externalReference": "user_7f3a"
  }
}`;

export const cobrancasComAsaas: LibraryDoc = {
  slug: "cobrancas-com-asaas",
  title: "Cobranças e assinaturas com Asaas",
  description:
    "Pix, boleto e cartão num só fluxo: crie clientes, cobranças avulsas com QR Code Pix e assinaturas recorrentes, e mantenha o acesso de cada usuário sincronizado pelos webhooks do Asaas.",
  format: "guia",
  status: "publicado",
  level: "intermediario",
  minutes: 50,
  complexity: 4,
  category: "desenvolvimento",
  technologies: ["pagamentos", "webhooks", "typescript", "nextjs", "http"],
  tools: ["asaas", "terminal", "editor-codigo", "cloudflare"],
  objectives: ["saas", "business", "app"],
  popularity: 89,
  publishedAt: "2026-11-27",
  updatedAt: "2026-11-27",
  keywords: ["asaas", "pix", "boleto", "cartão", "assinatura", "cobrança", "recorrência", "webhook", "qr code", "pagamento brasil"],
  hasPlayground: true,
  learn: [
    "Os objetos do Asaas — cliente, cobrança, assinatura — e como se relacionam",
    "Chamar a API com segurança, separando sandbox e produção",
    "Criar uma cobrança Pix com QR Code dentro do seu app",
    "Criar assinaturas em que o cliente escolhe Pix, boleto ou cartão",
    "Receber webhooks com validação de token e processamento único",
  ],
  prerequisites: [
    "Uma conta no sandbox do Asaas (ambiente de testes gratuito) e, para produção, uma conta aprovada",
    "Um app com login — veja [Login e regras de acesso com Supabase](/biblioteca/login-com-supabase)",
    "Ter entendido [como webhooks funcionam](/biblioteca/webhooks-extrair-dados)",
  ],
  sections: [
    {
      id: "conceito",
      title: "Como o Asaas organiza as cobranças",
      phase: "entender",
      kind: "conceito",
      blocks: [
        {
          type: "definitions",
          items: [
            { term: "Cliente (customer)", text: "Quem paga. Exige nome e CPF ou CNPJ. Guarde o id `cus_…` junto do usuário no seu banco." },
            { term: "Cobrança (payment)", text: "Um valor com vencimento e forma de pagamento: `PIX`, `BOLETO`, `CREDIT_CARD` ou `UNDEFINED` (o cliente escolhe na fatura)." },
            { term: "Assinatura (subscription)", text: "Uma recorrência com valor, ciclo (`MONTHLY`, `YEARLY`…) e próximo vencimento. Ela gera as cobranças automaticamente." },
            { term: "Fatura (invoiceUrl)", text: "A página de pagamento hospedada pelo Asaas para cada cobrança — com Pix, boleto e cartão." },
            { term: "Webhook", text: "Como o Asaas avisa o seu servidor sobre pagamentos, atrasos, estornos e cancelamentos." },
          ],
        },
        {
          type: "sequence",
          title: "Da assinatura ao acesso liberado",
          participants: [
            { id: "user", label: "Usuário" },
            { id: "app", label: "Seu app", sublabel: "servidor" },
            { id: "asaas", label: "Asaas" },
            { id: "db", label: "Seu banco" },
          ],
          messages: [
            { from: "user", to: "app", label: "clica em \"Assinar\"", detail: "O botão chama uma rota do seu servidor, que sabe quem é o usuário logado.", kind: "request" },
            { from: "app", to: "asaas", label: "cria cliente e assinatura", detail: "Seu servidor garante o cliente (`/customers`) e cria a assinatura (`/subscriptions`) com o valor e o ciclo.", kind: "request" },
            { from: "asaas", to: "app", label: "1ª cobrança + fatura", detail: "A assinatura gera a primeira cobrança; você busca a `invoiceUrl` dela.", kind: "response" },
            { from: "app", to: "user", label: "redireciona para a fatura", detail: "O usuário paga com Pix, boleto ou cartão numa página do Asaas.", kind: "response" },
            { from: "asaas", to: "app", label: "PAYMENT_RECEIVED", detail: "**É o webhook que confirma o pagamento.** Pix e boleto chegam como `PAYMENT_RECEIVED`; cartão aprovado, como `PAYMENT_CONFIRMED`.", kind: "event" },
            { from: "app", to: "db", label: "libera o acesso", detail: "Você atualiza o status do usuário no seu banco.", kind: "request" },
            { from: "asaas", to: "app", label: "eventos de cada mês", detail: "Novas cobranças, atrasos (`PAYMENT_OVERDUE`), estornos e cancelamentos chegam ao longo do tempo.", kind: "event" },
          ],
        },
        {
          type: "table",
          columns: ["Status da cobrança", "Significado", "Acesso"],
          rows: [
            ["`PENDING`", "Aguardando pagamento", "Não liberar"],
            ["`CONFIRMED`", "Pagamento confirmado — no cartão, o saldo ainda não foi liberado para você", "Liberar"],
            ["`RECEIVED`", "Pagamento recebido (Pix e boleto pagos)", "Liberar"],
            ["`OVERDUE`", "Vencida sem pagamento", "Avisar e, depois de uma tolerância, restringir"],
            ["`REFUNDED`", "Estornada", "Revogar"],
          ],
        },
        {
          type: "decision",
          title: "Qual forma de pagamento oferecer?",
          questions: [
            {
              prompt: "Para quem você vende?",
              options: [
                { label: "Consumidor final", scores: { pix: 2, cartao: 2, escolha: 1 } },
                { label: "Empresas", scores: { boleto: 2, pix: 1, escolha: 1 } },
              ],
            },
            {
              prompt: "A cobrança é recorrente?",
              options: [
                { label: "Não, é avulsa", scores: { pix: 2 } },
                { label: "Sim, todo mês", scores: { cartao: 2, escolha: 2 } },
              ],
            },
            {
              prompt: "Você precisa do dinheiro rápido?",
              options: [
                { label: "Sim", scores: { pix: 2 } },
                { label: "Posso esperar o repasse", scores: { cartao: 1, boleto: 1 } },
              ],
            },
          ],
          outcomes: [
            { id: "pix", label: "Pix", text: "Pagamento instantâneo, ótimo para cobranças avulsas e para mostrar o QR Code dentro do seu próprio app." },
            { id: "cartao", label: "Cartão de crédito", text: "O melhor para recorrência sem atrito: o cliente não precisa pagar manualmente todo mês." },
            { id: "boleto", label: "Boleto", text: "Comum em vendas para empresas. Conte com o prazo de compensação antes de liberar o acesso." },
            { id: "escolha", label: "Deixe o cliente escolher (UNDEFINED)", text: "Com `billingType: \"UNDEFINED\"`, a fatura oferece Pix, boleto e cartão. Bom ponto de partida quando você ainda não sabe a preferência do público." },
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
              title: "Gere a chave de API no sandbox",
              blocks: [
                {
                  type: "interface",
                  app: "Asaas (sandbox)",
                  url: "sandbox.asaas.com",
                  nav: [{ label: "Início" }, { label: "Cobranças" }, { label: "Clientes" }, { label: "Assinaturas" }, { label: "Integrações", active: true, marker: 1 }],
                  title: "Integrações",
                  elements: [
                    { kind: "tabs", items: ["Chaves de API", "Webhooks"], active: 0, marker: 2 },
                    { kind: "button", label: "Gerar chave de API", primary: true, marker: 3 },
                    { kind: "secret", label: "Chave gerada", value: "$aact_••••••••••••••••", marker: 4 },
                  ],
                  markers: [
                    { n: 1, text: "Na conta de **sandbox**, abra a área de integrações." },
                    { n: 2, text: "Chaves de API e webhooks ficam na mesma área." },
                    { n: 3, text: "Gere uma chave para o seu app." },
                    { n: 4, text: "Copie e guarde num gerenciador de segredos. Sandbox e produção têm chaves diferentes." },
                  ],
                  caption: "Representação simplificada. Os nomes dos menus podem mudar — procure por \"chave de API\" nas configurações da conta.",
                },
              ],
            },
            {
              title: "Configure as variáveis de ambiente",
              blocks: [
                {
                  type: "config",
                  title: "Variáveis",
                  filename: ".env.local / segredos do deploy",
                  entries: [
                    { key: "ASAAS_API_URL", value: "https://api-sandbox.asaas.com/v3", description: "Sandbox. Em produção: `https://api.asaas.com/v3`." },
                    { key: "ASAAS_API_KEY", value: "$aact_…", secret: true, description: "Enviada no cabeçalho `access_token`. Só no servidor." },
                    { key: "ASAAS_WEBHOOK_TOKEN", value: "64 caracteres aleatórios", secret: true, description: "O token que o Asaas envia em cada webhook, no cabeçalho `asaas-access-token`." },
                  ],
                },
                {
                  type: "terminal",
                  steps: [{ command: "openssl rand -hex 32", output: "9f3c1a…e47b (64 caracteres)", note: "Uma forma simples de gerar o token do webhook." }],
                },
              ],
            },
            {
              title: "Crie um cliente HTTP para a API",
              blocks: [
                {
                  type: "paragraph",
                  text: "A API é REST e usa JSON. Um pequeno cliente com `fetch` centraliza a URL, os cabeçalhos e o tratamento de erros — e funciona igual em Node.js, Next.js e Cloudflare Workers.",
                },
                {
                  type: "code",
                  language: "typescript",
                  filename: "lib/asaas.ts",
                  code: client,
                  annotations: [
                    { lines: [5, 12], label: "Erros", text: "Erros voltam como uma lista `errors` com `code` e `description`. Mostre a descrição nos logs para entender o problema." },
                    { lines: [17, 21], label: "Cabeçalhos", text: "A chave vai no cabeçalho `access_token`. Identifique o seu app no `User-Agent`." },
                    { lines: [30, 33], label: "Datas", text: "Vencimentos usam `AAAA-MM-DD`. Calcular no fuso de Brasília evita criar cobranças com a data do dia seguinte à noite." },
                  ],
                },
              ],
            },
            {
              title: "Garanta um cliente para cada usuário",
              blocks: [
                { type: "code", language: "typescript", filename: "lib/clientes.ts", code: customer },
                {
                  type: "callout",
                  tone: "info",
                  text: "O CPF ou CNPJ é obrigatório para cobrar. Peça no momento da assinatura — não no cadastro — e valide o formato antes de enviar.",
                },
              ],
            },
            {
              title: "Crie a assinatura e envie o usuário para a fatura",
              blocks: [
                {
                  type: "code",
                  language: "typescript",
                  filename: "app/api/assinatura/route.ts",
                  code: subscription,
                  annotations: [
                    { lines: [6, 7], label: "Usuário logado", text: "Só usuários autenticados assinam: é assim que o pagamento fica ligado à conta." },
                    { lines: [11, 22], label: "Assinatura", text: "Valor, ciclo e próximo vencimento. Com `UNDEFINED`, a fatura oferece Pix, boleto e cartão." },
                    { lines: [23, 23], label: "Guarde o id", text: "O id `sub_…` é como o webhook vai encontrar o usuário depois." },
                    { lines: [25, 29], label: "Primeira fatura", text: "A assinatura gera a cobrança; o link de pagamento é a `invoiceUrl`." },
                  ],
                },
              ],
            },
            {
              title: "(Opcional) Cobre com Pix dentro do seu app",
              blocks: [
                {
                  type: "paragraph",
                  text: "Para cobranças avulsas, você pode mostrar o QR Code Pix na sua própria página, sem redirecionar o usuário:",
                },
                { type: "code", language: "typescript", filename: "lib/pix.ts", code: pix },
              ],
            },
            {
              title: "Receba os webhooks",
              blocks: [
                {
                  type: "code",
                  language: "typescript",
                  filename: "app/api/webhooks/asaas/route.ts",
                  code: webhook,
                  annotations: [
                    { lines: [3, 9], label: "Comparação segura", text: "Comparar em tempo constante evita vazar o token por diferença de tempo de resposta." },
                    { lines: [12, 15], label: "Autenticação", text: "O Asaas envia o token cadastrado no cabeçalho `asaas-access-token`. Sem ele, recuse." },
                    { lines: [19, 21], label: "Processamento único", text: "Eventos podem ser reenviados: registre a chave de cada um e ignore repetições." },
                    { lines: [23, 25], label: "De quem é", text: "Pagamentos de assinatura trazem o id da assinatura; o seu banco diz de qual usuário ela é." },
                    { lines: [27, 42], label: "Eventos", text: "Cartão aprovado chega como `PAYMENT_CONFIRMED`; Pix e boleto, como `PAYMENT_RECEIVED`. Atrasos, estornos e cancelamentos mudam o acesso." },
                  ],
                },
                {
                  type: "callout",
                  tone: "warning",
                  title: "Responda rápido e com sucesso",
                  text: "Se o seu endpoint falhar repetidamente, o Asaas pode interromper a fila de envio daquele webhook até você corrigir e reativá-la no painel. Responda `200` assim que validar e registrar o evento; deixe tarefas demoradas para depois.",
                },
              ],
            },
            {
              title: "Cadastre o webhook",
              blocks: [
                {
                  type: "paragraph",
                  text: "Você pode cadastrar pelo painel (área de integrações) ou pela API. Pela API, o cadastro fica documentado e reproduzível:",
                },
                {
                  type: "code",
                  language: "bash",
                  code: createWebhook,
                  annotations: [
                    { lines: [6, 8], label: "Destino", text: "A URL pública da sua rota e um e-mail para avisos sobre falhas de entrega." },
                    { lines: [9, 10], label: "Estado da fila", text: "Ativo e não interrompido." },
                    { lines: [12, 12], label: "Token", text: "O mesmo valor de `ASAAS_WEBHOOK_TOKEN`." },
                    { lines: [13, 13], label: "Envio sequencial", text: "Os eventos chegam em ordem — útil quando um pagamento e um cancelamento acontecem próximos." },
                    { lines: [14, 21], label: "Eventos", text: "Assine só o que o seu app trata." },
                  ],
                },
              ],
            },
            {
              title: "Teste no sandbox, inclusive localmente",
              blocks: [
                {
                  type: "paragraph",
                  text: "O Asaas precisa de uma URL pública para entregar os webhooks. Durante o desenvolvimento, um túnel da Cloudflare expõe o seu `localhost` temporariamente:",
                },
                {
                  type: "terminal",
                  steps: [
                    { command: "npm run dev" },
                    {
                      command: "cloudflared tunnel --url http://localhost:3000",
                      output: "Your quick Tunnel has been created! Visit it at:\nhttps://palavras-aleatorias.trycloudflare.com",
                      note: "Use essa URL + `/api/webhooks/asaas` no webhook do sandbox. A URL muda a cada execução.",
                    },
                  ],
                },
                {
                  type: "list",
                  ordered: true,
                  items: [
                    "Assine pelo seu app e abra a fatura gerada.",
                    "No painel do sandbox, use as opções de confirmação de pagamento da cobrança para simular que ela foi paga.",
                    "Confira no terminal do app se o webhook chegou e se o acesso do usuário mudou para ativo.",
                    "Repita com uma cobrança vencida e com um cancelamento de assinatura.",
                  ],
                },
              ],
            },
            {
              title: "Vá para produção",
              blocks: [
                {
                  type: "list",
                  ordered: true,
                  items: [
                    "Gere uma chave de API na conta de **produção** (aprovada) e troque `ASAAS_API_URL` para `https://api.asaas.com/v3`.",
                    "Cadastre o webhook de produção com a URL definitiva e um **novo** token.",
                    "Faça uma assinatura real de valor baixo, confirme o fluxo completo e estorne.",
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
              prompt: "O cliente pagou com cartão. Chegou `PAYMENT_CONFIRMED`, mas ainda não `PAYMENT_RECEIVED`. O que fazer?",
              options: [
                { text: "Esperar o `PAYMENT_RECEIVED` para liberar o acesso", explain: "No cartão, o `RECEIVED` só vem quando o saldo é liberado para você — o cliente ficaria dias sem acesso." },
                { text: "Liberar o acesso: o pagamento foi confirmado", correct: true, explain: "`CONFIRMED` significa pagamento aprovado. O `RECEIVED` posterior diz respeito à disponibilidade do dinheiro na sua conta." },
                { text: "Cancelar e pedir para pagar com Pix", explain: "Não há problema nenhum com o pagamento." },
              ],
            },
            {
              prompt: "Como o seu servidor sabe que uma chamada no endpoint de webhook veio mesmo do Asaas?",
              options: [
                { text: "Pelo endereço IP de origem", explain: "IPs mudam e podem ser difíceis de manter atualizados; o mecanismo principal é outro." },
                { text: "Pelo token enviado no cabeçalho `asaas-access-token`", correct: true, explain: "É o token que você definiu ao cadastrar o webhook. Compare com o valor guardado nos segredos." },
                { text: "Pelo formato do JSON", explain: "Qualquer pessoa pode montar um JSON no mesmo formato." },
              ],
            },
          ],
        },
      ],
    },
    {
      id: "experimente",
      title: "Leia um webhook do Asaas",
      phase: "experimentar",
      kind: "pratica",
      blocks: [
        {
          type: "playground",
          playground: "json-extract",
          title: "Extraia os campos de um evento de pagamento",
          intro: "O payload abaixo segue o formato de um evento de pagamento recebido (exemplo ilustrativo). Escreva caminhos e veja os valores — e a expressão equivalente no n8n, caso você use o nó oficial do Asaas.",
          preset: {
            label: "Evento PAYMENT_RECEIVED",
            template: samplePayload,
            values: {
              evento: "event",
              cobranca: "payment.id",
              assinatura: "payment.subscription",
              status: "payment.status",
              valor: "payment.value",
              forma: "payment.billingType",
            },
          },
        },
      ],
    },
  ],
  mistakes: [
    {
      title: "401 — chave inválida",
      cause: "Chave do sandbox usada na URL de produção (ou o contrário), cabeçalho com nome errado ou chave revogada.",
      solution: [{ type: "paragraph", text: "Confira o par URL + chave do mesmo ambiente e o cabeçalho `access_token`." }],
    },
    {
      title: "Erro ao criar cobrança: cliente sem CPF/CNPJ",
      cause: "O cliente foi criado sem documento ou com documento inválido.",
      solution: [{ type: "paragraph", text: "Colete e valide o CPF ou CNPJ antes de criar o cliente, ou atualize o cliente existente com o documento." }],
    },
    {
      title: "Acesso liberado antes do pagamento",
      cause: "O app ativa o plano ao criar a assinatura ou quando o usuário volta da fatura.",
      solution: [{ type: "paragraph", text: "Ative somente nos eventos `PAYMENT_CONFIRMED` ou `PAYMENT_RECEIVED`." }],
    },
    {
      title: "Usuário inadimplente com acesso para sempre",
      cause: "Atrasos, estornos e cancelamentos não são tratados.",
      solution: [{ type: "paragraph", text: "Trate `PAYMENT_OVERDUE`, `PAYMENT_REFUNDED`, `SUBSCRIPTION_INACTIVATED` e `SUBSCRIPTION_DELETED`, e confira o status salvo antes de liberar recursos pagos." }],
    },
    {
      title: "Webhooks pararam de chegar",
      cause: "O endpoint falhou várias vezes seguidas e a fila de envio foi interrompida.",
      solution: [{ type: "paragraph", text: "Corrija o erro, reative a fila no painel e reprocesse os eventos pendentes. Configure o e-mail do webhook para ser avisado de falhas." }],
    },
  ],
  bestPractices: [
    "Sandbox e produção com chaves, URLs e tokens próprios.",
    "Guarde os ids `cus_…` e `sub_…` no seu banco, ligados ao usuário.",
    "O webhook é a fonte da verdade sobre pagamentos.",
    "Valide o token de todo webhook e processe cada evento uma vez.",
    "Peça CPF/CNPJ só no momento da cobrança e valide o formato.",
  ],
  checklist: [
    "A chave de API está só no servidor, com URL do mesmo ambiente",
    "Cada usuário pagante tem um cliente no Asaas salvo no banco",
    "A assinatura é criada e o usuário vai para a fatura",
    "O webhook valida o token e ignora eventos repetidos",
    "Pagamento, atraso, estorno e cancelamento atualizam o acesso",
    "Testei o fluxo no sandbox com o túnel local",
  ],
  next: [
    { slug: "stripe-ou-asaas", text: "Compare com a Stripe e decida qual faz mais sentido para o seu público." },
    { slug: "deploy-nextjs-cloudflare", text: "Publique o app na Cloudflare e cadastre o webhook com a URL definitiva." },
  ],
  resources: [
    { label: "Documentação da API do Asaas", url: "https://docs.asaas.com" },
    { label: "Asaas — autenticação", url: "https://docs.asaas.com/docs/autenticacao-1" },
    { label: "Nó oficial do Asaas para n8n", url: "https://github.com/asaasdev/n8n-plugin-asaas" },
  ],
};
