import type { LibraryDoc } from "@/types/library";

export const stripeOuAsaas: LibraryDoc = {
  slug: "stripe-ou-asaas",
  title: "Stripe ou Asaas: como escolher",
  description:
    "Os dois cobram assinaturas e têm boas APIs — mas atendem públicos diferentes. Critérios práticos para decidir: onde estão seus clientes, meios de pagamento, nota fiscal e moedas.",
  format: "comparativo",
  status: "publicado",
  level: "iniciante",
  minutes: 10,
  complexity: 1,
  category: "negocios",
  technologies: ["pagamentos"],
  tools: ["asaas", "stripe"],
  objectives: ["saas", "business", "app"],
  popularity: 82,
  publishedAt: "2026-11-27",
  updatedAt: "2026-11-27",
  keywords: ["stripe", "asaas", "pagamentos", "pix", "boleto", "assinatura", "gateway", "comparação", "nota fiscal"],
  learn: [
    "Em que cada plataforma se destaca",
    "Os critérios que realmente pesam na escolha",
    "Quando faz sentido usar as duas",
  ],
  prerequisites: ["Nenhum."],
  sections: [
    {
      id: "comparacao",
      title: "Lado a lado",
      phase: "entender",
      kind: "conceito",
      blocks: [
        {
          type: "table",
          columns: ["", "Asaas", "Stripe"],
          rows: [
            ["Foco", "Brasil", "Global"],
            ["Meios de pagamento", "Pix, boleto e cartão, no mesmo fluxo de cobrança", "Cartões do mundo todo e métodos locais que variam por país — confira o que está disponível para a sua conta"],
            ["Moeda", "Real", "Dezenas de moedas"],
            ["Assinaturas", "Sim, com cobranças geradas automaticamente", "Sim, com planos, períodos de teste e troca de plano"],
            ["Página de pagamento pronta", "Fatura com Pix, boleto e cartão", "Checkout e portal do cliente"],
            ["Recursos para o mercado brasileiro", "Notas fiscais vinculadas às cobranças, notificações automáticas de cobrança, split e antecipação", "Depende dos recursos disponíveis no Brasil"],
            ["Ambiente de testes", "Sandbox com conta própria", "Modo de teste na mesma conta"],
          ],
          caption: "Recursos e condições mudam: confirme taxas, prazos de recebimento e disponibilidade na documentação de cada plataforma antes de decidir.",
        },
        {
          type: "callout",
          tone: "info",
          text: "Na prática, a integração é parecida nas duas: criar cliente, criar cobrança ou assinatura, mandar o usuário para uma página de pagamento e confirmar tudo pelos **webhooks**. Trocar de plataforma depois custa, mas a arquitetura do seu app não muda.",
        },
      ],
    },
    {
      id: "decidir",
      title: "Decida para o seu caso",
      phase: "aplicar",
      kind: "pratica",
      blocks: [
        {
          type: "decision",
          title: "Qual plataforma de pagamento?",
          questions: [
            {
              prompt: "Onde estão os seus clientes?",
              options: [
                { label: "No Brasil", scores: { asaas: 3 } },
                { label: "Fora do Brasil", scores: { stripe: 3 } },
                { label: "Nos dois", scores: { ambos: 2, stripe: 1 } },
              ],
            },
            {
              prompt: "Pix e boleto são essenciais para vender?",
              options: [
                { label: "Sim", scores: { asaas: 2 } },
                { label: "Cartão basta", scores: { stripe: 1 } },
              ],
            },
            {
              prompt: "Você precisa emitir nota fiscal das cobranças de forma integrada?",
              options: [
                { label: "Sim", scores: { asaas: 2 } },
                { label: "Não, resolvo à parte", scores: {} },
              ],
            },
            {
              prompt: "Vai cobrar em outras moedas?",
              options: [
                { label: "Não, só em reais", scores: { asaas: 1 } },
                { label: "Sim", scores: { stripe: 2, ambos: 1 } },
              ],
            },
          ],
          outcomes: [
            { id: "asaas", label: "Asaas", text: "Pix, boleto e cartão no mesmo fluxo e recursos pensados para o mercado brasileiro.", href: "/biblioteca/cobrancas-com-asaas" },
            { id: "stripe", label: "Stripe", text: "Cobrança internacional, várias moedas e checkout e portal prontos.", href: "/biblioteca/assinaturas-com-stripe" },
            { id: "ambos", label: "Os dois", text: "Asaas para clientes no Brasil e Stripe para clientes no exterior. Isole a cobrança atrás de uma interface própria no seu código para não espalhar lógica de dois provedores pelo app." },
          ],
        },
      ],
    },
  ],
  mistakes: [
    {
      title: "Escolher só pela taxa por transação",
      cause: "A taxa é só uma parte: prazo de recebimento, conversão por meio de pagamento e esforço de integração também custam.",
      solution: [{ type: "paragraph", text: "Compare o custo total: taxas, prazo até o dinheiro estar disponível e quantos clientes deixam de pagar por falta do meio de pagamento preferido." }],
    },
    {
      title: "Espalhar o provedor pelo código",
      cause: "Chamadas diretas à API de pagamento em vários pontos do app.",
      solution: [{ type: "paragraph", text: "Centralize a cobrança em um módulo próprio (criar assinatura, cancelar, consultar status) e trate os webhooks num único lugar." }],
    },
  ],
  bestPractices: [
    "Escolha pelo público e pelos meios de pagamento, depois pelas taxas.",
    "Teste o fluxo completo no ambiente de testes antes de decidir.",
    "Centralize a integração de pagamento em um módulo.",
    "Use webhooks como fonte da verdade, qualquer que seja a plataforma.",
  ],
  checklist: [
    "Sei onde estão os meus clientes e como preferem pagar",
    "Conferi taxas e prazos atuais nas duas plataformas",
    "Testei o fluxo no ambiente de testes da plataforma escolhida",
    "A cobrança fica isolada num módulo do meu código",
  ],
  next: [
    { slug: "cobrancas-com-asaas", text: "Implemente cobranças e assinaturas com Pix, boleto e cartão." },
    { slug: "assinaturas-com-stripe", text: "Implemente assinaturas internacionais com a Stripe." },
  ],
  resources: [
    { label: "Documentação do Asaas", url: "https://docs.asaas.com" },
    { label: "Documentação da Stripe", url: "https://docs.stripe.com" },
  ],
};
