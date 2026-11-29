import { getSession } from "@/auth";
import { createClient } from "@/lib/supabase/server";

/** Mensagens para os erros que as funções do banco levantam. */
const ERRORS: Record<string, string> = {
  not_authenticated: "Sua sessão expirou. Entre de novo.",
  forbidden: "Você não tem acesso a este site.",
  plan_required: "Este recurso faz parte dos planos Builder e Forge.",
  limit_sites_per_day: "Você já criou o máximo de sites de hoje. Amanhã libera de novo.",
  limit_sites_total: "Você atingiu o número máximo de sites do seu plano.",
  invalid_doc: "Não foi possível salvar: o site ficou fora do formato.",
  doc_too_large: "O site ficou grande demais para salvar. Remova algumas seções.",
  rate_limited: "Muitas ações seguidas. Aguarde um pouco e tente de novo.",
  limit_ai_text: "Este site já usou as 3 gerações de texto com IA.",
  limit_ai_images: "Este site já usou todas as imagens de IA do plano.",
  limit_images_total: "Você atingiu o limite de imagens do plano. Apague imagens antigas na biblioteca.",
  limit_uploads_per_day: "Você atingiu o limite de envios de imagem de hoje.",
  invalid_image: "Formato de imagem não aceito. Use JPG, PNG ou WebP.",
  business_not_confirmed: "Antes de publicar, confirme os dados do estabelecimento com o responsável.",
  invalid_slug: "Endereço inválido: use letras minúsculas, números e hífens (3 a 48 caracteres).",
  slug_taken: "Esse endereço já está em uso. Escolha outro.",
  limit_published: "Você atingiu o limite de sites publicados do seu plano.",
  invalid_email: "Informe um e-mail válido (que não seja o seu).",
  limit_members: "Este site já tem o máximo de colaboradores do plano.",
  ai_not_configured: "A geração com IA ainda não está disponível.",
  images_not_configured: "A geração de imagens com IA ainda não está disponível.",
  ai_refused: "A IA não conseguiu gerar esse conteúdo. Ajuste as notas e tente de novo.",
};
const FALLBACK = "Não foi possível concluir agora. Tente de novo em instantes.";

export function siteError(message: unknown): string {
  const text = typeof message === "string" ? message : message instanceof Error ? message.message : "";
  const key = Object.keys(ERRORS).find((k) => text.includes(k));
  return key ? ERRORS[key] : FALLBACK;
}

export type Supabase = NonNullable<Awaited<ReturnType<typeof createClient>>>;

/** Sessão válida (conta ativa) + cliente do banco, ou null. */
export async function sitesContext(): Promise<{ supabase: Supabase; userId: string } | null> {
  const session = await getSession();
  if (!session) return null;
  const supabase = await createClient();
  return supabase ? { supabase, userId: session.user.id } : null;
}

/** Endereço público das imagens (bucket só de leitura). */
export function imageBase(): string {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  return url ? `${url}/storage/v1/object/public/site-images/` : "";
}

export const BUCKET = "site-images";
