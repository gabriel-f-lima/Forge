import type { LibraryDoc, LibraryDocMeta } from "@/types/library";

/**
 * Conteúdos em produção: já catalogados (aparecem nos filtros com o selo
 * "Em produção" e mostram o roteiro), mas ainda sem corpo publicado.
 * Para publicar: mova para um arquivo próprio, escreva as seções e troque o status.
 */
function planned(meta: Omit<LibraryDocMeta, "status">, learn: string[]): LibraryDoc {
  return {
    ...meta,
    status: "em-producao",
    learn,
    prerequisites: [],
    sections: [],
    mistakes: [],
    bestPractices: [],
    checklist: [],
    next: [],
    resources: [],
  };
}

/** Nenhum conteúdo em produção no momento — use `planned(...)` para catalogar o próximo. */
export const emProducao: LibraryDoc[] = [];

// Exemplo:
// planned(
//   { slug: "meu-proximo-guia", title: "…", description: "…", format: "guia", level: "iniciante",
//     minutes: 20, complexity: 2, category: "ia-aplicada", technologies: [], tools: [], objectives: [],
//     popularity: 50, publishedAt: "2026-12-01", updatedAt: "2026-12-01" },
//   ["O que a pessoa vai aprender", "…"],
// );
void planned;
