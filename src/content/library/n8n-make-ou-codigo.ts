import type { LibraryDoc } from "@/types/library";

export const n8nMakeOuCodigo: LibraryDoc = {
  slug: "n8n-make-ou-codigo",
  title: "n8n, Make ou código próprio: como escolher",
  description:
    "Critérios objetivos — quem mantém, volume, complexidade, dados sensíveis e modelo de cobrança — para escolher a ferramenta de automação certa e saber quando migrar.",
  format: "comparativo",
  status: "publicado",
  level: "iniciante",
  minutes: 12,
  complexity: 1,
  category: "automacao",
  technologies: ["webhooks", "http"],
  tools: ["n8n"],
  objectives: ["automation", "business"],
  popularity: 70,
  publishedAt: "2026-11-27",
  updatedAt: "2026-11-27",
  keywords: ["make", "zapier", "n8n", "comparação", "automação", "no-code", "low-code", "custo", "execuções", "operações"],
  learn: [
    "Onde cada abordagem brilha — e onde começa a doer",
    "Como o modelo de cobrança muda o custo conforme o fluxo cresce",
    "Uma forma objetiva de decidir para o seu caso",
    "Os sinais de que é hora de migrar",
  ],
  prerequisites: ["Nenhum. Útil antes de construir a primeira automação — ou quando a atual começar a incomodar."],
  sections: [
    {
      id: "comparacao",
      title: "Lado a lado",
      phase: "entender",
      kind: "conceito",
      blocks: [
        {
          type: "paragraph",
          text: "As três abordagens resolvem o mesmo problema — ligar sistemas e automatizar tarefas —, mas com trocas diferentes entre velocidade para começar, controle e custo em escala. Não existe a melhor; existe a mais adequada para quem vai manter e para o volume esperado.",
        },
        {
          type: "table",
          columns: ["", "Make", "n8n", "Código próprio"],
          rows: [
            ["Modelo", "Plataforma visual na nuvem", "Plataforma visual de código aberto (licença fair-code), na nuvem ou no seu servidor", "Scripts, funções serverless ou um serviço seu"],
            ["Quem mantém bem", "Pessoas não técnicas", "Pessoas técnicas ou semitécnicas", "Desenvolvedores"],
            ["Cobrança", "Por uso de cada módulo executado", "Na nuvem, por execução do workflow; hospedagem própria sem licença paga na edição comunitária", "Infraestrutura + tempo de desenvolvimento"],
            ["Lógica complexa", "Possível, fica difícil de ler", "Boa: nós de código e ramificações", "Total"],
            ["Testes e versionamento", "Limitados", "Possíveis, com disciplina", "Nativos (Git, testes automatizados)"],
            ["Dados sensíveis", "Passam pela plataforma", "Podem ficar no seu servidor", "Ficam onde você decidir"],
          ],
          caption: "O Zapier segue a mesma lógica do Make: plataforma visual na nuvem, com cobrança por tarefa (cada ação executada).",
        },
        { type: "heading", text: "Por que o modelo de cobrança importa" },
        {
          type: "paragraph",
          text: "Imagine um fluxo com **6 etapas** que roda **10 mil vezes por mês**. Numa plataforma que cobra por execução do fluxo, isso conta 10 mil unidades. Numa que cobra por etapa executada, conta 60 mil — e cada etapa nova que você adiciona multiplica o consumo. Faça essa conta com o volume esperado antes de escolher, consultando a tabela de preços atual de cada ferramenta.",
        },
        {
          type: "table",
          columns: ["Fluxo", "Cobrança por execução", "Cobrança por etapa"],
          rows: [
            ["6 etapas × 1.000 vezes/mês", "1.000", "6.000"],
            ["6 etapas × 10.000 vezes/mês", "10.000", "60.000"],
            ["12 etapas × 10.000 vezes/mês", "10.000", "120.000"],
          ],
          caption: "Unidades consumidas por mês. Os valores em dinheiro dependem do plano de cada ferramenta.",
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
          title: "Qual abordagem para a sua automação?",
          questions: [
            {
              prompt: "Quem vai criar e manter a automação?",
              options: [
                { label: "Alguém sem experiência com código", scores: { make: 3, n8nCloud: 1 } },
                { label: "Alguém técnico, que não é dev em tempo integral", scores: { n8nCloud: 2, n8nSelf: 1, make: 1 } },
                { label: "Um time de desenvolvimento", scores: { codigo: 3, n8nSelf: 1 } },
              ],
            },
            {
              prompt: "Qual o volume esperado?",
              options: [
                { label: "Baixo: centenas de execuções por mês", scores: { make: 2, n8nCloud: 2 } },
                { label: "Médio: milhares", scores: { n8nCloud: 2, n8nSelf: 1 } },
                { label: "Alto: dezenas de milhares ou mais", scores: { n8nSelf: 2, codigo: 2 } },
              ],
            },
            {
              prompt: "Como é a lógica?",
              options: [
                { label: "Linear: recebe, transforma, envia", scores: { make: 2, n8nCloud: 1 } },
                { label: "Com ramificações, laços e tratamento de erros", scores: { n8nCloud: 2, n8nSelf: 2, codigo: 1 } },
                { label: "Regras de negócio críticas, que precisam de testes", scores: { codigo: 3 } },
              ],
            },
            {
              prompt: "Os dados precisam ficar na sua infraestrutura?",
              options: [
                { label: "Não", scores: { make: 1, n8nCloud: 1 } },
                { label: "Sim", scores: { n8nSelf: 3, codigo: 2 } },
              ],
            },
          ],
          outcomes: [
            { id: "make", label: "Make (ou Zapier)", text: "Comece rápido com uma plataforma visual na nuvem. Acompanhe o consumo por etapa conforme o fluxo cresce." },
            { id: "n8nCloud", label: "n8n na nuvem", text: "Fluxos com lógica mais rica e nós de código, sem manter servidor. A cobrança por execução tende a escalar melhor com fluxos longos.", href: "/biblioteca/webhooks-extrair-dados" },
            { id: "n8nSelf", label: "n8n hospedado por você", text: "Controle dos dados e custo previsível em volume alto — em troca de manter o servidor, backups e atualizações.", href: "/biblioteca/webhooks-extrair-dados" },
            { id: "codigo", label: "Código próprio", text: "Para regras críticas, volume alto e times de desenvolvimento: testes, versionamento e controle total. O custo está no tempo de quem constrói e mantém." },
          ],
        },
        {
          type: "callout",
          tone: "info",
          text: "Os critérios valem mais do que o resultado da ferramenta acima: se duas opções empataram, escolha a que a pessoa responsável pela manutenção domina.",
        },
      ],
    },
    {
      id: "migrar",
      title: "Quando migrar",
      phase: "aplicar",
      kind: "referencia",
      blocks: [
        {
          type: "table",
          columns: ["Sinal", "O que costuma indicar"],
          rows: [
            ["A conta da plataforma cresce mais rápido que o negócio", "Fluxos longos em cobrança por etapa — avalie n8n ou código"],
            ["Ninguém entende mais o fluxo visual", "Lógica complexa demais para o formato — divida o fluxo ou leve para código"],
            ["Erros silenciosos que ninguém percebe", "Falta de monitoramento e tratamento de erros — qualquer que seja a ferramenta"],
            ["Exigências de segurança ou de onde os dados ficam", "Hospedagem própria (n8n) ou código"],
            ["Mudanças precisam de revisão e testes", "Código com versionamento"],
          ],
        },
        {
          type: "paragraph",
          text: "Migrar não precisa ser tudo de uma vez. Um caminho comum: manter o fluxo visual como orquestrador e mover as partes críticas para uma função própria, chamada por HTTP.",
        },
        {
          type: "quiz",
          questions: [
            {
              prompt: "Um fluxo de 10 etapas roda 20 mil vezes por mês. Qual modelo de cobrança tende a pesar mais?",
              options: [
                { text: "Cobrança por execução do fluxo", explain: "Contaria 20 mil unidades — o número de etapas não multiplica o consumo." },
                { text: "Cobrança por etapa executada", correct: true, explain: "Contaria cerca de 200 mil unidades: cada etapa multiplica o consumo." },
                { text: "Os dois custam o mesmo", explain: "O número de etapas muda tudo nesse cenário." },
              ],
            },
          ],
        },
      ],
    },
  ],
  mistakes: [
    {
      title: "Escolher só pelo preço do plano inicial",
      cause: "O custo em escala depende do modelo de cobrança e do tamanho dos fluxos, não do plano de entrada.",
      solution: [{ type: "paragraph", text: "Simule o custo com o volume e o número de etapas esperados para os próximos 12 meses." }],
    },
    {
      title: "Automação sem dono",
      cause: "Fluxos criados por alguém que saiu do time, sem documentação.",
      solution: [{ type: "paragraph", text: "Cada automação tem um responsável, uma descrição do que faz e alertas de falha que chegam a alguém." }],
    },
    {
      title: "Hospedar sem estrutura para manter",
      cause: "Escolher hospedagem própria pelo custo, sem plano para atualizações, backups e monitoramento.",
      solution: [{ type: "paragraph", text: "Se ninguém pode cuidar do servidor, a versão na nuvem costuma sair mais barata no total." }],
    },
  ],
  bestPractices: [
    "Decida pelo perfil de quem mantém, não pela ferramenta da moda.",
    "Simule o custo em escala antes de escolher.",
    "Trate erros e configure alertas desde o primeiro fluxo.",
    "Documente o que cada automação faz e quem é o responsável.",
    "Migre por partes, começando pelo que é crítico.",
  ],
  checklist: [
    "Sei quem vai manter a automação",
    "Estimei o volume e o número de etapas",
    "Comparei o custo nos dois modelos de cobrança",
    "Sei onde os dados vão trafegar e ficar",
    "Defini como vou saber quando um fluxo falhar",
  ],
  next: [
    { slug: "webhooks-extrair-dados", text: "Comece a primeira automação recebendo eventos no n8n." },
    { slug: "triagem-atendimento-ia", text: "Veja uma automação completa com IA." },
  ],
  resources: [
    { label: "Documentação do n8n", url: "https://docs.n8n.io" },
    { label: "Central de ajuda do Make", url: "https://www.make.com/en/help" },
  ],
};
