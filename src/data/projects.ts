import type { ShowcaseProject } from "@/types/forge";

/**
 * Projetos e cases reais.
 * Para publicar um case: preencha `covers`, defina `href` e mude `status` para "published".
 */
export const showcaseProjects: ShowcaseProject[] = [
  {
    id: "nexo",
    name: "Nexo",
    tagline: "Um produto real construído com tecnologia e IA.",
    status: "documenting",
    category: "Produto digital",
    covers: ["Decisões de stack", "Integrações", "Uso de IA no produto", "Deploy e evolução"],
    featured: true,
  },
  {
    id: "slot-02",
    name: "Case 02",
    tagline: "Um projeto construído com a FORGE pode ocupar este espaço.",
    status: "open-slot",
    category: "Aberto",
    covers: [],
  },
  {
    id: "slot-03",
    name: "Case 03",
    tagline: "Produtos, automações e agentes reais — documentados do problema ao deploy.",
    status: "open-slot",
    category: "Aberto",
    covers: [],
  },
];
