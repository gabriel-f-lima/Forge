import type { LibraryDoc } from "@/types/library";

const qualify = `Você ajuda a qualificar empresas para prospecção B2B.

Perfil de cliente ideal:
{{icp}}

<empresa>
{{empresa}}
</empresa>

Avalie a empresa acima em relação ao perfil e responda em JSON:
{"aderencia": 0 a 3, "motivo": "uma frase", "sinal_de_momento": "evidência concreta de que agora é um bom momento, ou null", "dado_faltante": "o que falta saber para decidir, ou null"}
Use apenas as informações fornecidas. Não invente dados sobre a empresa.`;

export const listaDeProspeccaoQualificada: LibraryDoc = {
  slug: "lista-de-prospeccao-qualificada",
  title: "Montar uma lista de prospecção qualificada",
  description:
    "Defina o perfil de cliente ideal a partir de quem já comprou, encontre empresas que se encaixam em fontes confiáveis, qualifique com apoio de IA e priorize quem abordar primeiro — respeitando a LGPD.",
  format: "guia",
  status: "publicado",
  level: "intermediario",
  minutes: 30,
  complexity: 2,
  category: "negocios",
  technologies: ["prompting", "llm-api"],
  tools: [],
  objectives: ["business", "saas"],
  popularity: 66,
  publishedAt: "2026-11-27",
  updatedAt: "2026-11-27",
  keywords: ["prospecção", "vendas", "icp", "perfil de cliente ideal", "lista", "outbound", "b2b", "lgpd", "qualificação", "lead"],
  hasPlayground: true,
  learn: [
    "Definir um perfil de cliente ideal (ICP) baseado em evidências",
    "Escolher fontes de dados confiáveis para montar a lista",
    "Qualificar empresas com apoio de IA, sem inventar dados",
    "Pontuar e priorizar quem abordar primeiro",
    "Prospectar de forma compatível com a LGPD",
  ],
  prerequisites: [
    "Um produto ou serviço com proposta clara — idealmente validada (veja [Validar uma ideia](/biblioteca/validar-ideia-antes-de-construir))",
    "Uma planilha ou CRM para organizar a lista",
  ],
  sections: [
    {
      id: "conceito",
      title: "Lista boa é lista pequena e certa",
      phase: "entender",
      kind: "conceito",
      blocks: [
        {
          type: "paragraph",
          text: "Mil contatos genéricos geram silêncio. Cinquenta empresas que se encaixam no seu perfil, com um motivo concreto para conversar agora, geram reuniões. Prospecção começa por decidir **para quem não vender**.",
        },
        {
          type: "definitions",
          items: [
            { term: "ICP (perfil de cliente ideal)", text: "A descrição da **empresa** que mais se beneficia do seu produto: segmento, porte, região, ferramentas que usa, problema que enfrenta." },
            { term: "Persona", text: "A **pessoa** dentro dessa empresa que sente o problema e decide (ou influencia) a compra." },
            { term: "Sinal de momento", text: "Evidência de que agora é uma boa hora: vaga aberta na área, expansão, troca de sistema, nova regulamentação." },
            { term: "Qualificação", text: "Conferir se a empresa realmente se encaixa no ICP antes de investir tempo na abordagem." },
          ],
        },
        {
          type: "callout",
          tone: "warning",
          title: "LGPD na prospecção B2B",
          text: "Dados de contato profissional são dados pessoais. Prospecção B2B costuma se apoiar no **legítimo interesse**, o que exige: relação clara entre o contato e o que você oferece, uso só dos dados necessários, registro da origem de cada dado, transparência sobre como obteve o contato e um jeito simples de a pessoa pedir para não ser mais contatada. Evite comprar listas de origem desconhecida. Na dúvida, consulte um profissional jurídico — este guia não é aconselhamento legal.",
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
              title: "Defina o ICP a partir de quem já deu certo",
              blocks: [
                {
                  type: "paragraph",
                  text: "Olhe para os clientes (ou participantes das entrevistas de validação) que tiveram mais resultado e procure o que eles têm em comum. Se ainda não há clientes, use as conversas em que o problema apareceu com mais intensidade.",
                },
                {
                  type: "table",
                  columns: ["Critério", "Exemplo", "Por que importa"],
                  rows: [
                    ["Segmento", "Clínicas odontológicas", "O problema e a linguagem mudam por segmento"],
                    ["Porte", "3 a 15 profissionais", "Pequenas demais não pagam; grandes demais têm processos complexos"],
                    ["Região", "Capitais do Sudeste", "Atendimento, fuso e presença física, se necessários"],
                    ["Ferramentas atuais", "Agenda em papel ou planilha", "Indica o problema e a facilidade de migração"],
                    ["Dor observável", "Faltas frequentes de pacientes", "O motivo da conversa"],
                    ["Quem decide", "Sócio ou gestor administrativo", "Para quem a mensagem vai"],
                  ],
                },
              ],
            },
            {
              title: "Escolha as fontes",
              blocks: [
                {
                  type: "table",
                  columns: ["Fonte", "Bom para encontrar", "Cuidados"],
                  rows: [
                    ["Dados abertos de CNPJ (Receita Federal)", "Empresas por atividade (CNAE), porte e localização", "Dados cadastrais; não indicam quem decide"],
                    ["Mapas e diretórios de negócios locais", "Negócios físicos por região e segmento", "Confira se a empresa está ativa"],
                    ["LinkedIn", "Pessoas por cargo e empresa", "Respeite os termos de uso da plataforma"],
                    ["Sites das empresas e vagas abertas", "Sinais de momento e contexto", "Informação pública, mas registre a origem"],
                    ["Comunidades e eventos do segmento", "Relacionamento e indicações", "Participe antes de vender"],
                  ],
                },
              ],
            },
            {
              title: "Monte a planilha base",
              blocks: [
                {
                  type: "table",
                  columns: ["Coluna", "Para quê"],
                  rows: [
                    ["empresa, site, segmento, porte, cidade", "Conferir o encaixe no ICP"],
                    ["contato, cargo, canal profissional", "Saber com quem falar — só o necessário"],
                    ["origem do dado e data da coleta", "Exigência de transparência e controle (LGPD)"],
                    ["aderência (0–3) e motivo", "Resultado da qualificação"],
                    ["sinal de momento", "Motivo para conversar agora"],
                    ["prioridade, status, próximo passo", "Organizar a abordagem"],
                    ["não contatar (sim/não)", "Respeitar pedidos de exclusão"],
                  ],
                },
              ],
            },
            {
              title: "Qualifique com apoio de IA",
              blocks: [
                {
                  type: "paragraph",
                  text: "Com o ICP escrito, a IA ajuda a avaliar dezenas de empresas de forma consistente. A regra de ouro: ela avalia apenas os dados que você forneceu e diz o que falta — nunca inventa informações sobre a empresa.",
                },
                {
                  type: "playground",
                  playground: "prompt-template",
                  title: "Template de qualificação",
                  intro: "Ajuste o ICP e cole os dados de uma empresa. Para processar a lista inteira, use o mesmo template numa automação, linha por linha.",
                  preset: {
                    label: "Qualificação de empresa",
                    template: qualify,
                    values: {
                      icp: "Clínicas odontológicas com 3 a 15 profissionais, em capitais do Sudeste, que ainda agendam por telefone ou planilha e sofrem com faltas de pacientes.",
                      empresa: "Clínica Sorriso Pleno — São Paulo/SP. Site com 6 dentistas na equipe. Agendamento apenas por telefone. Vaga aberta para recepcionista \"para organizar a agenda\".",
                    },
                  },
                },
                {
                  type: "callout",
                  tone: "tip",
                  text: "Revise manualmente uma amostra das avaliações antes de confiar no resultado em escala. Se a IA errar com frequência, o ICP provavelmente está vago.",
                },
              ],
            },
            {
              title: "Pontue e priorize",
              blocks: [
                {
                  type: "table",
                  columns: ["Faixa", "Critério", "Abordagem"],
                  rows: [
                    ["**A**", "Aderência 3 + sinal de momento", "Mensagem personalizada nesta semana"],
                    ["**B**", "Aderência 2–3, sem sinal claro", "Sequência com conteúdo útil; acompanhe sinais"],
                    ["**C**", "Aderência 1 ou dados faltando", "Complete os dados ou descarte"],
                    ["—", "Aderência 0", "Fora do ICP: não aborde"],
                  ],
                },
              ],
            },
            {
              title: "Prepare a abordagem",
              blocks: [
                {
                  type: "list",
                  items: [
                    "Comece pelo motivo do contato (o sinal de momento), não pelo seu produto.",
                    "Uma pergunta por mensagem, fácil de responder.",
                    "Diga como você chegou até a pessoa e ofereça a opção de não ser mais contatada.",
                    "Registre cada interação e respeite imediatamente qualquer pedido de exclusão.",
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
              prompt: "A IA marcou uma empresa com aderência 3, mas o motivo cita um número de funcionários que não estava nos dados. O que fazer?",
              options: [
                { text: "Aceitar: a IA deve ter encontrado essa informação", explain: "Sem acesso à internet no template, ela não encontrou nada — inventou. É exatamente o que a instrução proíbe." },
                { text: "Descartar a avaliação e reforçar no prompt que só os dados fornecidos podem ser usados", correct: true, explain: "Avaliações com dados inventados contaminam a lista. Revise a instrução e confira uma amostra." },
                { text: "Pedir para a IA confirmar o número", explain: "Ela tenderia a confirmar o próprio erro. A verificação precisa vir de uma fonte real." },
              ],
            },
          ],
        },
      ],
    },
  ],
  mistakes: [
    {
      title: "Lista enorme e genérica",
      cause: "Sem ICP definido, entra qualquer empresa do segmento.",
      solution: [{ type: "paragraph", text: "Comece com 50 empresas muito bem qualificadas e aprenda com as respostas antes de ampliar." }],
    },
    {
      title: "Comprar listas prontas",
      cause: "Dados de origem desconhecida, desatualizados e com risco de não conformidade com a LGPD.",
      solution: [{ type: "paragraph", text: "Monte a lista a partir de fontes que você consegue registrar e justificar." }],
    },
    {
      title: "Mensagem sobre o produto, não sobre o cliente",
      cause: "A primeira mensagem lista funcionalidades.",
      solution: [{ type: "paragraph", text: "Abra com o sinal de momento e uma pergunta sobre o problema. O produto entra quando a pessoa mostra interesse." }],
    },
    {
      title: "Ignorar pedidos de exclusão",
      cause: "A coluna \"não contatar\" não existe ou não é consultada.",
      solution: [{ type: "paragraph", text: "Registre o pedido na hora e filtre a lista antes de cada nova abordagem." }],
    },
  ],
  bestPractices: [
    "ICP baseado em quem já teve resultado.",
    "Registre a origem e a data de cada dado.",
    "IA para avaliar os dados que você tem — nunca para inventar os que faltam.",
    "Priorize por aderência e sinal de momento.",
    "Facilite e respeite pedidos de exclusão.",
  ],
  checklist: [
    "Escrevi o ICP com segmento, porte, região, ferramentas, dor e decisor",
    "Escolhi fontes cuja origem consigo registrar",
    "A planilha tem origem do dado e coluna de não contatar",
    "Qualifiquei com um template que proíbe inventar dados",
    "Revisei manualmente uma amostra das avaliações",
    "As empresas estão priorizadas em faixas A, B e C",
  ],
  next: [
    { slug: "triagem-atendimento-ia", text: "Automatize o processamento das respostas que chegarem." },
    { href: "/prospeccao", label: "Prospecção", text: "Encontre empresas na sua região e comece o site do cliente na hora." },
  ],
  resources: [
    { label: "Dados abertos de CNPJ (Receita Federal)", url: "https://dados.gov.br/dados/conjuntos-dados/cadastro-nacional-da-pessoa-juridica---cnpj" },
    { label: "ANPD — Autoridade Nacional de Proteção de Dados", url: "https://www.gov.br/anpd" },
  ],
};
