import type { LibraryDoc } from "@/types/library";
import { anatomiaDeUmSaas } from "./anatomia-de-um-saas";
import { emProducao } from "./em-producao";
import { primeiraChamadaApiIa } from "./primeira-chamada-api-ia";
import { promptsComVariaveis } from "./prompts-com-variaveis";
import { webhooksExtrairDados } from "./webhooks-extrair-dados";

/**
 * Acervo da Biblioteca. Para adicionar um conteúdo:
 *   1. crie `src/content/library/<slug>.ts` exportando um `LibraryDoc`;
 *   2. acrescente-o a esta lista.
 * Catálogo, filtros, páginas, metadados e validação se ajustam sozinhos.
 */
export const libraryDocs: LibraryDoc[] = [
  primeiraChamadaApiIa,
  promptsComVariaveis,
  webhooksExtrairDados,
  anatomiaDeUmSaas,
  ...emProducao,
];
