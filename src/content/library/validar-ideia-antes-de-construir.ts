import type { LibraryDoc } from "@/types/library";

const hypothesis = `Acreditamos que [quem: um grupo específico de pessoas]
tem o problema de [qual problema, em uma frase]
e hoje resolve com [solução atual, gambiarra ou "não resolve"],
o que custa [tempo, dinheiro ou risco — o mais concreto possível].

Vamos considerar a hipótese validada se, em [N] conversas,
[X] pessoas descreverem esse problema sem que a gente o mencione
e [Y] aceitarem [um compromisso: reunião de demonstração, lista de espera, pré-pagamento].`;

const synthesis = `Você ajuda a sintetizar entrevistas de validação de problema.

<anotacoes>
{{anotacoes}}
</anotacoes>

Com base apenas nas anotações acima, liste:
1. Problemas mencionados espontaneamente (com quantas pessoas citaram cada um).
2. Como as pessoas resolvem hoje e quanto isso custa a elas.
3. Frases literais que mostram intensidade do problema.
4. Sinais de compromisso (pediram para testar, aceitaram reunião, ofereceram pagar).
Não invente nada que não esteja nas anotações.`;

export const validarIdeiaAntesDeConstruir: LibraryDoc = {
  slug: "validar-ideia-antes-de-construir",
  title: "Validar uma ideia antes de construir",
  description:
    "Conversas que revelam problemas reais, sinais de demanda que importam e um teste de compromisso para decidir — com critérios definidos antes — se vale construir.",
  format: "guia",
  status: "publicado",
  level: "iniciante",
  minutes: 25,
  complexity: 2,
  category: "produto",
  technologies: ["prompting"],
  tools: [],
  objectives: ["saas", "app", "business", "tool"],
  popularity: 75,
  publishedAt: "2026-11-27",
  updatedAt: "2026-11-27",
  keywords: ["validação", "mvp", "entrevista", "pré-venda", "problema", "demanda", "hipótese", "descoberta"],
  hasPlayground: true,
  learn: [
    "Transformar uma ideia em uma hipótese que pode ser testada",
    "Conduzir entrevistas sobre o passado, que não induzem respostas",
    "Diferenciar sinais fortes e fracos de demanda",
    "Montar um teste de compromisso",
    "Decidir com critérios definidos antes de ver os resultados",
  ],
  prerequisites: ["Uma ideia — e disposição para descobrir que ela precisa mudar."],
  sections: [
    {
      id: "conceito",
      title: "O que validar significa",
      phase: "entender",
      kind: "conceito",
      blocks: [
        {
          type: "paragraph",
          text: "Validar não é perguntar se as pessoas gostaram da ideia. É reunir evidências de que **um grupo específico tem um problema importante o bastante** para mudar o que faz hoje — e, idealmente, pagar por isso. Com IA e ferramentas atuais, construir ficou rápido; construir a coisa errada continua caro.",
        },
        {
          type: "table",
          columns: ["Sinal fraco (cuidado)", "Sinal forte"],
          highlightColumn: 1,
          rows: [
            ["\"Que ideia legal!\"", "A pessoa descreve o problema em detalhes, sem você mencioná-lo"],
            ["\"Eu usaria com certeza\"", "Ela já tentou resolver: paga por alguma ferramenta, montou uma planilha, contratou alguém"],
            ["Curtidas e comentários", "Ela aceita uma segunda conversa ou uma demonstração"],
            ["Opinião sobre o futuro", "Ela entra numa lista de espera, faz um pré-pagamento ou indica outras pessoas"],
          ],
          caption: "Elogios são baratos. Tempo, dinheiro e reputação são compromissos.",
        },
        {
          type: "quiz",
          title: "Qual pergunta revela mais?",
          questions: [
            {
              prompt: "Para descobrir se pequenos restaurantes têm problema com controle de estoque:",
              options: [
                { text: "\"Você usaria um app que controla seu estoque automaticamente?\"", explain: "Pergunta sobre o futuro e já sugere a solução: quase todo mundo diz que sim, por educação." },
                { text: "\"Conta como foi a última vez que faltou um ingrediente.\"", correct: true, explain: "Uma história real do passado mostra frequência, impacto e como a pessoa lidou — sem induzir." },
                { text: "\"Controle de estoque é um problema para você?\"", explain: "Menciona o problema e convida um sim genérico." },
              ],
            },
            {
              prompt: "Depois de ouvir sobre o problema, qual pergunta mede melhor a intensidade?",
              options: [
                { text: "\"Quanto você pagaria por uma solução?\"", explain: "Valores hipotéticos raramente se confirmam na hora de pagar." },
                { text: "\"O que você já tentou para resolver isso?\"", correct: true, explain: "Quem tem um problema sério já tentou algo. Se nunca tentou nada, talvez não doa tanto." },
                { text: "\"Você acha que outras pessoas também têm esse problema?\"", explain: "Opinião sobre os outros não é evidência sobre ninguém." },
              ],
            },
            {
              prompt: "A conversa terminou bem. Qual é o melhor próximo passo?",
              options: [
                { text: "Agradecer e dizer que vai avisar quando lançar", explain: "Você sai sem nenhum sinal de compromisso." },
                { text: "Pedir um compromisso pequeno: uma demonstração na próxima semana ou indicação de alguém", correct: true, explain: "Compromissos pequenos separam interesse educado de interesse real." },
                { text: "Mostrar o protótipo e perguntar se gostou", explain: "Vira uma conversa sobre a sua solução, e a resposta tende a ser gentil." },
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
              title: "Escreva a hipótese",
              blocks: [
                { type: "paragraph", text: "Uma boa hipótese é específica o bastante para ser derrubada. \"Pequenas empresas precisam de IA\" não pode ser testada; a hipótese abaixo pode." },
                { type: "code", language: "text", filename: "hipotese.txt", code: hypothesis },
              ],
            },
            {
              title: "Defina o critério de sucesso antes de começar",
              blocks: [
                {
                  type: "paragraph",
                  text: "Decidir o que conta como sucesso **antes** de ouvir as respostas evita o viés mais comum: reinterpretar os resultados para confirmar o que você já queria construir.",
                },
                {
                  type: "table",
                  columns: ["Etapa", "Exemplo de critério"],
                  rows: [
                    ["Entrevistas de problema", "Em 10 conversas, 6 descrevem o problema sem serem induzidas"],
                    ["Intensidade", "Pelo menos 4 já gastam tempo ou dinheiro tentando resolver"],
                    ["Compromisso", "3 aceitam uma demonstração ou entram numa lista de espera com pré-pagamento"],
                  ],
                },
              ],
            },
            {
              title: "Encontre pessoas para conversar",
              blocks: [
                {
                  type: "list",
                  items: [
                    "Comunidades e grupos onde o público-alvo já conversa sobre o tema.",
                    "Sua rede, pedindo indicações de pessoas que **não** são suas amigas próximas.",
                    "Mensagens diretas curtas e honestas: \"estou pesquisando como [grupo] lida com [tema]; posso fazer 3 perguntas em 15 minutos?\"",
                    "Evite vender: você está pesquisando, não oferecendo um produto.",
                  ],
                },
              ],
            },
            {
              title: "Conduza a conversa sobre o passado",
              blocks: [
                {
                  type: "list",
                  ordered: true,
                  items: [
                    "\"Como funciona hoje o seu processo de [tema]?\"",
                    "\"Conta a última vez que [situação] deu errado. O que aconteceu?\"",
                    "\"O que você fez para resolver? Quanto tempo ou dinheiro isso custou?\"",
                    "\"Você já procurou alguma ferramenta ou alguém para ajudar?\"",
                    "\"Quem mais eu deveria ouvir sobre isso?\"",
                  ],
                },
                {
                  type: "callout",
                  tone: "tip",
                  text: "Fale pouco e anote frases literais. Se você explicou a sua ideia nos primeiros cinco minutos, a conversa deixou de ser sobre o problema da pessoa.",
                },
              ],
            },
            {
              title: "Sintetize as entrevistas",
              blocks: [
                {
                  type: "paragraph",
                  text: "Junte as anotações e procure padrões. A IA ajuda a organizar — desde que trabalhe só com o que está nas anotações.",
                },
                {
                  type: "playground",
                  playground: "prompt-template",
                  title: "Template de síntese de entrevistas",
                  intro: "Cole anotações reais (sem dados pessoais identificáveis) no campo da variável e copie o prompt para o modelo que você usa.",
                  preset: {
                    label: "Síntese de entrevistas",
                    template: synthesis,
                    values: {
                      anotacoes: "Entrevista 1 (dona de restaurante): \"toda sexta falta alguma coisa\"; anota estoque num caderno; já perdeu R$ 800 em carne vencida no mês passado.\nEntrevista 2 (gerente de lanchonete): usa planilha, mas ninguém atualiza; pediu para ver uma demonstração.",
                    },
                  },
                },
              ],
            },
            {
              title: "Teste um compromisso",
              blocks: [
                {
                  type: "table",
                  columns: ["Teste", "O que mede", "Esforço"],
                  rows: [
                    ["Página com a proposta + lista de espera", "Interesse de quem chega pela divulgação", "Baixo"],
                    ["Reunião de demonstração (mesmo com protótipo)", "Interesse de quem já conversou com você", "Baixo"],
                    ["Pré-venda com desconto", "Disposição real de pagar", "Médio"],
                    ["Serviço manual (você faz \"na mão\" o que o produto faria)", "Se o resultado tem valor, antes de automatizar", "Médio"],
                  ],
                },
              ],
            },
            {
              title: "Decida",
              blocks: [
                {
                  type: "decision",
                  title: "Continuar, ajustar ou parar?",
                  questions: [
                    {
                      prompt: "As pessoas descreveram o problema sem que você o mencionasse?",
                      options: [
                        { label: "A maioria, sim", scores: { continuar: 3 } },
                        { label: "Algumas, de outro jeito", scores: { ajustar: 3 } },
                        { label: "Quase ninguém", scores: { parar: 3 } },
                      ],
                    },
                    {
                      prompt: "Elas já gastam tempo ou dinheiro tentando resolver?",
                      options: [
                        { label: "Sim", scores: { continuar: 2 } },
                        { label: "Pouco", scores: { ajustar: 2 } },
                        { label: "Não", scores: { parar: 2 } },
                      ],
                    },
                    {
                      prompt: "O critério de compromisso definido antes foi atingido?",
                      options: [
                        { label: "Sim", scores: { continuar: 3 } },
                        { label: "Parcialmente", scores: { ajustar: 2 } },
                        { label: "Não", scores: { parar: 1, ajustar: 1 } },
                      ],
                    },
                  ],
                  outcomes: [
                    { id: "continuar", label: "Continue para o MVP", text: "Há evidência de problema e de compromisso. Construa a menor versão que entrega o resultado — e continue conversando com quem se comprometeu.", href: "/biblioteca/anatomia-de-um-saas" },
                    { id: "ajustar", label: "Ajuste a hipótese", text: "Existe algo ali, mas não exatamente como você imaginou. Reescreva a hipótese com o que ouviu (outro público, outro problema) e repita as conversas." },
                    { id: "parar", label: "Pare ou mude de problema", text: "Os sinais não apareceram. Parar agora custa algumas conversas; descobrir depois custaria meses de construção." },
                  ],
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
      title: "Apresentar a ideia no começo da conversa",
      cause: "A conversa vira uma avaliação da sua solução, e as pessoas tendem a ser gentis.",
      solution: [{ type: "paragraph", text: "Fale da ideia só no final, se fizer sentido. A maior parte do tempo deve ser sobre a rotina e os problemas da pessoa." }],
    },
    {
      title: "Conversar só com amigos e família",
      cause: "Quem gosta de você quer apoiar — e as respostas refletem isso.",
      solution: [{ type: "paragraph", text: "Busque pessoas do público-alvo que não conhecem você, por comunidades e indicações." }],
    },
    {
      title: "Mudar o critério depois de ver os resultados",
      cause: "Os números não bateram e o critério foi \"ajustado\" para parecer sucesso.",
      solution: [{ type: "paragraph", text: "Registre o critério por escrito antes de começar. Se quiser mudar, mude a hipótese e recomece." }],
    },
    {
      title: "Confundir interesse com compromisso",
      cause: "Muitos \"eu usaria\" foram contados como validação.",
      solution: [{ type: "paragraph", text: "Só conte como sinal forte o que custou algo à pessoa: tempo marcado, indicação, dinheiro." }],
    },
  ],
  bestPractices: [
    "Hipótese específica, que possa ser derrubada.",
    "Critérios de sucesso definidos antes.",
    "Perguntas sobre o passado, não sobre o futuro.",
    "Anote frases literais e sintetize por padrões.",
    "Peça compromissos pequenos ao final de cada conversa.",
  ],
  checklist: [
    "Escrevi a hipótese com público, problema, solução atual e custo",
    "Defini por escrito o critério de sucesso",
    "Fiz pelo menos 10 conversas com pessoas fora do meu círculo próximo",
    "Sintetizei os padrões a partir de anotações literais",
    "Fiz um teste de compromisso",
    "Tomei a decisão comparando os resultados com o critério original",
  ],
  next: [
    { slug: "anatomia-de-um-saas", text: "Validou? Veja como planejar a arquitetura do MVP." },
    { slug: "lista-de-prospeccao-qualificada", text: "Encontre e organize as primeiras pessoas para conversar — e vender." },
  ],
  resources: [],
};
