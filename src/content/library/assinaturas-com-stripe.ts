import type { LibraryDoc } from "@/types/library";

const checkoutRoute = `import Stripe from "stripe";
import { usuarioAtual } from "@/lib/auth"; // sua função de sessão (ex.: Supabase getClaims)

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(request: Request) {
  const usuario = await usuarioAtual();
  if (!usuario) return new Response("Não autenticado", { status: 401 });

  const { lookupKey } = await request.json();
  const prices = await stripe.prices.list({ lookup_keys: [lookupKey], active: true });
  const price = prices.data[0];
  if (!price) return new Response("Plano não encontrado", { status: 404 });

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: price.id, quantity: 1 }],
    client_reference_id: usuario.id,
    customer_email: usuario.email,
    success_url: \`\${process.env.NEXT_PUBLIC_APP_URL}/painel?assinatura=ok&session_id={CHECKOUT_SESSION_ID}\`,
    cancel_url: \`\${process.env.NEXT_PUBLIC_APP_URL}/planos\`,
  });

  return Response.json({ url: session.url });
}`;

const webhookRoute = `import Stripe from "stripe";
import { ativarAssinatura, jaProcessado, registrarEvento, sincronizarAssinatura } from "@/lib/assinaturas";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(request: Request) {
  // O corpo BRUTO é obrigatório: qualquer alteração invalida a assinatura.
  const body = await request.text();
  const signature = request.headers.get("stripe-signature") ?? "";

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return new Response("Assinatura inválida", { status: 400 });
  }

  // A Stripe pode reenviar o mesmo evento: processe cada id uma única vez.
  if (await jaProcessado(event.id)) return new Response("ok");

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      await ativarAssinatura({
        usuarioId: session.client_reference_id!,
        customerId: session.customer as string,
        subscriptionId: session.subscription as string,
      });
      break;
    }
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const subscription = event.data.object;
      await sincronizarAssinatura({ subscriptionId: subscription.id, status: subscription.status });
      break;
    }
    case "invoice.payment_failed": {
      // Avise o usuário e mostre um aviso no app para atualizar o cartão.
      break;
    }
  }

  await registrarEvento(event.id);
  return new Response("ok");
}`;

const portalRoute = `import Stripe from "stripe";
import { usuarioAtual } from "@/lib/auth";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST() {
  const usuario = await usuarioAtual();
  if (!usuario?.stripeCustomerId) return new Response("Sem assinatura", { status: 400 });

  const portal = await stripe.billingPortal.sessions.create({
    customer: usuario.stripeCustomerId,
    return_url: \`\${process.env.NEXT_PUBLIC_APP_URL}/painel\`,
  });

  return Response.json({ url: portal.url });
}`;

const subscriptionsSql = `create table assinaturas (
  usuario_id uuid primary key references auth.users (id) on delete cascade,
  stripe_customer_id text unique not null,
  stripe_subscription_id text unique not null,
  status text not null,            -- active, past_due, canceled…
  atualizado_em timestamptz not null default now()
);

create table eventos_stripe (
  id text primary key,             -- event.id: garante processamento único
  recebido_em timestamptz not null default now()
);`;

export const assinaturasComStripe: LibraryDoc = {
  slug: "assinaturas-com-stripe",
  title: "Assinaturas recorrentes com Stripe",
  description:
    "Planos, checkout hospedado, portal do cliente e webhooks que mantêm o plano de cada usuário sincronizado com o pagamento — inclusive quando o cartão falha ou a assinatura é cancelada.",
  format: "guia",
  status: "publicado",
  level: "avancado",
  minutes: 60,
  complexity: 4,
  category: "desenvolvimento",
  technologies: ["webhooks", "typescript", "nextjs", "sql"],
  tools: ["stripe", "terminal", "editor-codigo"],
  objectives: ["saas", "business"],
  popularity: 80,
  publishedAt: "2026-11-27",
  updatedAt: "2026-11-27",
  keywords: ["pagamento", "checkout", "cobrança", "assinatura", "plano", "webhook", "portal do cliente", "stripe cli", "recorrência"],
  hasPlayground: true,
  learn: [
    "Os objetos da Stripe envolvidos numa assinatura e como eles se relacionam",
    "Criar o checkout de um plano recorrente sem construir telas de pagamento",
    "Receber webhooks com verificação de assinatura e processamento único",
    "Manter o plano do usuário sincronizado em renovações, falhas e cancelamentos",
    "Testar tudo localmente com a Stripe CLI e cartões de teste",
  ],
  prerequisites: [
    "Uma conta na [Stripe](https://stripe.com) (o modo de teste é gratuito)",
    "Um app Next.js com login — veja [Login e regras de acesso com Supabase](/biblioteca/login-com-supabase)",
    "Ter entendido [como webhooks funcionam](/biblioteca/webhooks-extrair-dados)",
  ],
  sections: [
    {
      id: "conceito",
      title: "Como uma assinatura funciona",
      phase: "entender",
      kind: "conceito",
      blocks: [
        {
          type: "definitions",
          items: [
            { term: "Product", text: "O que você vende: \"Plano Builder\"." },
            { term: "Price", text: "Quanto e com que frequência: R$ 49 por mês. Um produto pode ter vários preços (mensal, anual)." },
            { term: "Customer", text: "O cliente na Stripe, com e-mail e meio de pagamento. Ligue-o ao usuário do seu app." },
            { term: "Checkout Session", text: "Uma página de pagamento hospedada pela Stripe, criada para uma compra específica." },
            { term: "Subscription", text: "A assinatura em si, com status (`active`, `past_due`, `canceled`…) e próxima cobrança." },
            { term: "Webhook", text: "Como a Stripe avisa o seu servidor sobre o que aconteceu: pagamento, renovação, falha, cancelamento." },
          ],
        },
        {
          type: "sequence",
          title: "Da escolha do plano ao acesso liberado",
          participants: [
            { id: "user", label: "Usuário" },
            { id: "app", label: "Seu app", sublabel: "servidor" },
            { id: "stripe", label: "Stripe" },
            { id: "db", label: "Seu banco" },
          ],
          messages: [
            { from: "user", to: "app", label: "clica em \"Assinar\"", detail: "O botão chama uma rota do seu servidor, que sabe quem é o usuário logado.", kind: "request" },
            { from: "app", to: "stripe", label: "cria Checkout Session", detail: "Seu servidor pede uma sessão de checkout no modo assinatura, com o preço escolhido e o id do usuário em `client_reference_id`.", kind: "request" },
            { from: "stripe", to: "app", label: "URL do checkout", detail: "A Stripe devolve a URL da página de pagamento.", kind: "response" },
            { from: "app", to: "user", label: "redireciona", detail: "O usuário paga numa página da Stripe — os dados do cartão nunca passam pelo seu servidor.", kind: "response" },
            { from: "stripe", to: "app", label: "checkout.session.completed", detail: "**É o webhook que confirma o pagamento**, não o retorno para a `success_url`.", kind: "event" },
            { from: "app", to: "db", label: "ativa o plano", detail: "Você grava o cliente, a assinatura e o status no seu banco.", kind: "request" },
            { from: "stripe", to: "app", label: "eventos futuros", detail: "Renovações, falhas de pagamento e cancelamentos chegam como novos webhooks ao longo do tempo.", kind: "event" },
          ],
        },
        {
          type: "callout",
          tone: "warning",
          title: "A página de sucesso não prova nada",
          text: "Qualquer pessoa pode abrir a `success_url` digitando o endereço. Libere o acesso apenas quando o webhook confirmar o pagamento.",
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
              title: "Crie o produto e o preço recorrente",
              blocks: [
                {
                  type: "interface",
                  app: "Stripe Dashboard",
                  url: "dashboard.stripe.com/test/products",
                  nav: [{ label: "Início" }, { label: "Pagamentos" }, { label: "Catálogo de produtos", active: true, marker: 1 }, { label: "Clientes" }, { label: "Desenvolvedores" }],
                  title: "Adicionar produto",
                  elements: [
                    { kind: "input", label: "Nome", value: "Plano Builder", marker: 2 },
                    { kind: "tabs", items: ["Recorrente", "Avulso"], active: 0, marker: 3 },
                    { kind: "row", items: [{ kind: "input", label: "Valor", value: "49,00" }, { kind: "select", label: "Moeda", value: "BRL" }, { kind: "select", label: "Período", value: "Mensal" }] },
                    { kind: "input", label: "Chave de pesquisa (lookup key)", value: "builder_mensal", marker: 4 },
                    { kind: "button", label: "Adicionar produto", primary: true },
                  ],
                  markers: [
                    { n: 1, text: "Com o **modo de teste** ativo, abra o catálogo de produtos." },
                    { n: 2, text: "O nome aparece no checkout e nas faturas." },
                    { n: 3, text: "Escolha **Recorrente** para assinaturas." },
                    { n: 4, text: "Uma chave legível para o código encontrar o preço — evita copiar ids `price_…` diferentes entre teste e produção." },
                  ],
                  caption: "Representação simplificada. A chave de pesquisa pode ficar em \"mais opções de preço\".",
                },
              ],
            },
            {
              title: "Configure as chaves",
              blocks: [
                { type: "terminal", steps: [{ command: "npm install stripe" }] },
                {
                  type: "config",
                  title: "Variáveis de ambiente",
                  filename: ".env.local",
                  entries: [
                    { key: "STRIPE_SECRET_KEY", value: "sk_test_…", secret: true, description: "Chave secreta do modo de teste (Desenvolvedores → Chaves de API). Só no servidor." },
                    { key: "STRIPE_WEBHOOK_SECRET", value: "whsec_…", secret: true, description: "Segredo de assinatura dos webhooks. Localmente, vem da Stripe CLI; em produção, do endpoint cadastrado no painel." },
                    { key: "NEXT_PUBLIC_APP_URL", value: "http://localhost:3000", description: "URL base para montar os endereços de retorno do checkout e do portal." },
                  ],
                },
              ],
            },
            {
              title: "Guarde o estado da assinatura no seu banco",
              blocks: [
                {
                  type: "paragraph",
                  text: "Seu app consulta o próprio banco para saber o plano do usuário — nunca a Stripe a cada página. A tabela de eventos garante que cada webhook seja processado uma única vez.",
                },
                { type: "code", language: "sql", filename: "assinaturas.sql", code: subscriptionsSql },
              ],
            },
            {
              title: "Crie a sessão de checkout",
              blocks: [
                {
                  type: "code",
                  language: "typescript",
                  filename: "app/api/assinatura/checkout/route.ts",
                  code: checkoutRoute,
                  annotations: [
                    { lines: [7, 8], label: "Usuário logado", text: "Só usuários autenticados assinam — é assim que você liga o pagamento à conta." },
                    { lines: [10, 13], label: "Preço por chave", text: "A busca por `lookup_keys` funciona igual em teste e produção." },
                    { lines: [16, 17], label: "Modo assinatura", text: "`mode: \"subscription\"` cria uma assinatura recorrente com o preço informado." },
                    { lines: [18, 18], label: "Ligação com o usuário", text: "`client_reference_id` volta no webhook: é como você sabe quem pagou." },
                    { lines: [20, 21], label: "Retornos", text: "A Stripe substitui `{CHECKOUT_SESSION_ID}` pelo id real. Lembre: o retorno não confirma o pagamento." },
                  ],
                },
                {
                  type: "paragraph",
                  text: "No botão \"Assinar\", chame essa rota com `fetch` e redirecione para a `url` devolvida (`window.location.href = url`).",
                },
              ],
            },
            {
              title: "Receba os webhooks",
              blocks: [
                {
                  type: "code",
                  language: "typescript",
                  filename: "app/api/webhooks/stripe/route.ts",
                  code: webhookRoute,
                  annotations: [
                    { lines: [7, 9], label: "Corpo bruto", text: "Use `request.text()`. Ler como JSON e serializar de novo altera o corpo e a verificação falha." },
                    { lines: [11, 16], label: "Verificação", text: "`constructEvent` confere a assinatura do cabeçalho `stripe-signature` com o seu segredo e rejeita eventos antigos." },
                    { lines: [18, 19], label: "Processamento único", text: "A Stripe reenvia eventos que acha que falharam. Guarde os ids processados." },
                    { lines: [22, 30], label: "Pagamento concluído", text: "Ative o plano e guarde os ids do cliente e da assinatura." },
                    { lines: [31, 36], label: "Mudanças", text: "Renovações, trocas de plano e cancelamentos atualizam o status — inclusive para revogar o acesso." },
                  ],
                },
                {
                  type: "table",
                  columns: ["Evento", "O que significa", "O que fazer"],
                  rows: [
                    ["`checkout.session.completed`", "O checkout terminou e a assinatura foi criada", "Ativar o plano e guardar os ids"],
                    ["`invoice.paid`", "Uma cobrança (inclusive renovação) foi paga", "Manter o acesso e registrar o período"],
                    ["`invoice.payment_failed`", "A cobrança falhou", "Avisar o usuário para atualizar o cartão"],
                    ["`customer.subscription.updated`", "Plano, status ou período mudou", "Sincronizar o status no seu banco"],
                    ["`customer.subscription.deleted`", "A assinatura terminou", "Revogar o acesso"],
                  ],
                },
              ],
            },
            {
              title: "Teste localmente com a Stripe CLI",
              blocks: [
                {
                  type: "terminal",
                  steps: [
                    { command: "stripe login", note: "Abre o navegador para conectar a CLI à sua conta." },
                    {
                      command: "stripe listen --forward-to localhost:3000/api/webhooks/stripe",
                      output: "> Ready! … Your webhook signing secret is whsec_… (^C to quit)",
                      note: "Copie o `whsec_…` exibido para `STRIPE_WEBHOOK_SECRET` e reinicie o app.",
                    },
                    { command: "stripe trigger checkout.session.completed", note: "Num segundo terminal: dispara um evento de teste." },
                  ],
                },
                {
                  type: "table",
                  columns: ["Cartão de teste", "Resultado"],
                  rows: [
                    ["`4242 4242 4242 4242`", "Pagamento aprovado"],
                    ["`4000 0000 0000 0002`", "Cartão recusado"],
                  ],
                  caption: "Use qualquer data futura, qualquer CVC e qualquer CEP. Só funcionam no modo de teste.",
                },
              ],
            },
            {
              title: "Ofereça o portal do cliente",
              blocks: [
                {
                  type: "paragraph",
                  text: "Em vez de construir telas para trocar cartão, mudar de plano ou cancelar, use o portal hospedado pela Stripe. Configure no painel o que o cliente pode fazer e crie uma sessão de portal a partir do app:",
                },
                { type: "code", language: "typescript", filename: "app/api/assinatura/portal/route.ts", code: portalRoute },
              ],
            },
            {
              title: "Vá para produção",
              blocks: [
                {
                  type: "list",
                  ordered: true,
                  items: [
                    "No painel, em **Desenvolvedores → Webhooks**, cadastre o endpoint com a URL de produção (`https://seudominio.com/api/webhooks/stripe`) e selecione os eventos da tabela acima.",
                    "Copie o segredo de assinatura **desse** endpoint para `STRIPE_WEBHOOK_SECRET` na produção — ele é diferente do segredo da CLI.",
                    "Crie o produto e o preço também no modo de produção, com a mesma chave de pesquisa.",
                    "Troque `STRIPE_SECRET_KEY` pela chave de produção (`sk_live_…`) e faça um novo deploy.",
                    "Faça uma assinatura real de valor baixo e cancele em seguida para validar o fluxo completo.",
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: "experimente",
      title: "Por dentro da assinatura do webhook",
      phase: "experimentar",
      kind: "pratica",
      blocks: [
        {
          type: "paragraph",
          text: "Como o seu endpoint é público, qualquer pessoa pode enviar um POST para ele. A assinatura prova que o evento veio da Stripe e não foi alterado no caminho.",
        },
        {
          type: "playground",
          playground: "webhook-signature",
          title: "Gere e verifique uma assinatura",
          intro: "O cálculo é real, feito no seu navegador com HMAC-SHA256 — o mesmo esquema que `constructEvent` verifica. Adultere o valor, use o segredo errado ou simule um evento antigo.",
        },
      ],
    },
  ],
  mistakes: [
    {
      title: "\"No signatures found matching the expected signature\"",
      cause: "O corpo foi lido como JSON (ou alterado por um middleware) antes da verificação, ou o segredo é de outro endpoint.",
      solution: [{ type: "paragraph", text: "Leia o corpo com `request.text()` e passe-o intacto para `constructEvent`. Confira se o `whsec_…` é o da CLI (local) ou o do endpoint de produção." }],
    },
    {
      title: "Acesso liberado sem pagamento",
      cause: "O plano é ativado quando o usuário volta para a `success_url`.",
      solution: [{ type: "paragraph", text: "Ative somente no webhook `checkout.session.completed`. A página de sucesso apenas mostra uma mensagem." }],
    },
    {
      title: "Usuário cancelou e continua com acesso",
      cause: "Só o evento de checkout é tratado; cancelamentos e falhas de pagamento são ignorados.",
      solution: [{ type: "paragraph", text: "Trate `customer.subscription.updated` e `customer.subscription.deleted` e verifique o status salvo no banco antes de liberar recursos pagos." }],
    },
    {
      title: "Plano ativado duas vezes",
      cause: "A Stripe reenviou o evento e ele foi processado de novo.",
      solution: [{ type: "paragraph", text: "Registre o `event.id` e ignore ids já processados. Torne as operações idempotentes (atualizar em vez de inserir)." }],
    },
    {
      title: "Funciona em teste, quebra em produção",
      cause: "Ids de preço do modo de teste no código, ou chaves de teste e produção misturadas.",
      solution: [{ type: "paragraph", text: "Use chaves de pesquisa (lookup keys) em vez de ids e mantenha um conjunto de variáveis para cada ambiente." }],
    },
  ],
  bestPractices: [
    "O webhook é a fonte da verdade sobre pagamentos.",
    "Verifique a assinatura de todo webhook e processe cada evento uma vez.",
    "Guarde o status da assinatura no seu banco e consulte-o no app.",
    "Use o checkout e o portal hospedados: menos código, menos responsabilidade com dados de cartão.",
    "Separe chaves e segredos de teste e de produção.",
  ],
  checklist: [
    "Produto e preço recorrente criados, com chave de pesquisa",
    "A rota de checkout exige usuário logado e envia `client_reference_id`",
    "O webhook verifica a assinatura com o corpo bruto",
    "Eventos repetidos são ignorados",
    "Cancelamentos e falhas de pagamento atualizam o acesso",
    "Testei o fluxo com a Stripe CLI e os cartões de teste",
    "O endpoint de produção tem o seu próprio segredo configurado",
  ],
  next: [
    { slug: "stripe-ou-asaas", text: "Vende no Brasil? Compare com o Asaas, que tem Pix e boleto no mesmo fluxo." },
    { slug: "cobrancas-com-asaas", text: "Veja o mesmo fluxo de assinatura implementado com o Asaas." },
    { slug: "deploy-nextjs-vercel", text: "Publique o app e cadastre o webhook com a URL de produção." },
    { slug: "webhooks-extrair-dados", text: "Revise os fundamentos de webhooks e payloads." },
  ],
  resources: [
    { label: "Stripe — assinaturas", url: "https://docs.stripe.com/billing/subscriptions/build-subscriptions" },
    { label: "Stripe — webhooks", url: "https://docs.stripe.com/webhooks" },
    { label: "Stripe — portal do cliente", url: "https://docs.stripe.com/customer-management" },
    { label: "Stripe CLI", url: "https://docs.stripe.com/stripe-cli" },
    { label: "Stripe — testes", url: "https://docs.stripe.com/testing" },
  ],
};
