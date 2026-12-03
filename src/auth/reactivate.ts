import type { SupabaseClient } from "@supabase/supabase-js";
import { routes } from "@/config/site";
import { attributeReferral } from "@/features/affiliates/referral";

/** Destinos que valem mesmo sem plano (sites compartilhados, conta, guias abertos, afiliados e a própria assinatura). */
const FREE_DESTINATIONS = /^\/(projetos|editor|conta|biblioteca|afiliados|assinar)(\/|\?|$)/;

/**
 * Depois de qualquer login: liga a conta nova ao afiliado do link (se houver),
 * cancela uma exclusão de conta pendente (leva para
 * /conta com o aviso de reativação). Admin vai direto para o código de 2 fatores
 * (/admin). Quem ainda não assina vai para os Planos; quem assina segue para `next`.
 */
export async function destinationAfterSignIn(supabase: SupabaseClient, next: string): Promise<string> {
  await attributeReferral(supabase); // chegou por link de afiliado? liga a conta nova ao tópico
  const { data: reactivated } = await supabase.rpc("cancel_account_deletion");
  if (reactivated === true) return "/configuracoes/privacidade?reativada=1";
  const { data: account } = await supabase.rpc("account_context");
  if (account?.is_admin === true) return next.startsWith(routes.admin) ? next : routes.admin;
  return FREE_DESTINATIONS.test(next) || account?.plan ? next : "/planos";
}
