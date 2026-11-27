import type { PipelineStage } from "@/types/forge";

export const pipelineStages: PipelineStage[] = [
  {
    id: "ideia",
    name: "Ideia",
    description: "Tudo começa com um problema que vale a pena resolver. Antes de construir, valide.",
    module: "learn",
    resources: ["Guias de validação", "Roteiros de entrevista"],
  },
  {
    id: "planejamento",
    name: "Planejamento",
    description: "Escopo, MVP e prioridades. A ideia vira um plano que cabe no seu tempo e no seu orçamento.",
    module: "agent",
    resources: ["Templates de escopo", "Planos gerados com o Agente"],
  },
  {
    id: "stack",
    name: "Stack",
    description: "As tecnologias certas para o que você precisa — nem mais, nem menos.",
    module: "stack",
    resources: ["Stack Builder", "Comparativos de ferramentas"],
  },
  {
    id: "desenvolvimento",
    name: "Desenvolvimento",
    description: "Código, interfaces e lógica construídos em ciclos curtos, com IA ao seu lado.",
    module: "build",
    resources: ["Guias de construção", "Prompts de desenvolvimento"],
  },
  {
    id: "integracoes",
    name: "Integrações",
    description: "Pagamentos, banco de dados, autenticação e APIs. As peças passam a conversar.",
    module: "lab",
    resources: ["Laboratórios de API", "Receitas de integração"],
  },
  {
    id: "ia",
    name: "IA",
    description: "Modelos, agentes e automações que fazem o produto trabalhar de verdade.",
    module: "agent",
    resources: ["Laboratórios de modelos", "Padrões de agentes"],
  },
  {
    id: "deploy",
    name: "Deploy",
    description: "Publicar, monitorar e iterar. O que está no ar ensina mais do que o que está no papel.",
    module: "build",
    resources: ["Checklists de lançamento", "Guias de infraestrutura"],
  },
  {
    id: "produto",
    name: "Produto",
    description: "Algo real, funcionando, nas mãos de pessoas reais.",
    module: "projects",
    resources: ["Cases documentados", "Prospecção dos primeiros clientes"],
  },
];
