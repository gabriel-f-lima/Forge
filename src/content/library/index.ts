import type { LibraryDoc } from "@/types/library";
import { agenteComFerramentas } from "./agente-com-ferramentas";
import { anatomiaDeUmSaas } from "./anatomia-de-um-saas";
import { assinaturasComStripe } from "./assinaturas-com-stripe";
import { cobrancasComAsaas } from "./cobrancas-com-asaas";
import { deployNextjsCloudflare } from "./deploy-nextjs-cloudflare";
import { deployNextjsVercel } from "./deploy-nextjs-vercel";
import { emProducao } from "./em-producao";
import { listaDeProspeccaoQualificada } from "./lista-de-prospeccao-qualificada";
import { loginComSupabase } from "./login-com-supabase";
import { n8nMakeOuCodigo } from "./n8n-make-ou-codigo";
import { perguntasSobreDocumentos } from "./perguntas-sobre-documentos";
import { primeiraChamadaApiIa } from "./primeira-chamada-api-ia";
import { promptsComVariaveis } from "./prompts-com-variaveis";
import { publicarAppComExpo } from "./publicar-app-com-expo";
import { stripeOuAsaas } from "./stripe-ou-asaas";
import { triagemAtendimentoIa } from "./triagem-atendimento-ia";
import { validarIdeiaAntesDeConstruir } from "./validar-ideia-antes-de-construir";
import { webhooksExtrairDados } from "./webhooks-extrair-dados";

/**
 * Acervo da Biblioteca. Para adicionar um conteúdo:
 *   1. crie `src/content/library/<slug>.ts` exportando um `LibraryDoc`;
 *   2. acrescente-o a esta lista.
 * Catálogo, filtros, páginas, metadados e validação se ajustam sozinhos.
 */
export const libraryDocs: LibraryDoc[] = [
  // fundamentos de IA
  primeiraChamadaApiIa,
  promptsComVariaveis,
  agenteComFerramentas,
  perguntasSobreDocumentos,
  // automação
  webhooksExtrairDados,
  triagemAtendimentoIa,
  n8nMakeOuCodigo,
  // produto e arquitetura
  validarIdeiaAntesDeConstruir,
  anatomiaDeUmSaas,
  loginComSupabase,
  cobrancasComAsaas,
  assinaturasComStripe,
  stripeOuAsaas,
  // publicação
  deployNextjsCloudflare,
  deployNextjsVercel,
  publicarAppComExpo,
  // negócios
  listaDeProspeccaoQualificada,
  // catalogados, ainda sem corpo
  ...emProducao,
];
