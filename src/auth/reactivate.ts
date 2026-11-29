import type { SupabaseClient } from "@supabase/supabase-js";
import { attributeReferral } from "@/features/affiliates/referral";

/** Destinos que valem mesmo sem plano (sites compartilhados, conta, guias abertos, programa de afiliados). */
const FREE_DESTINATIONS = /^\/(projetos|editor|conta|biblioteca|afiliados)(\/|\?|$)/;

/**
 * Depois de qualquer login: liga a conta nova ao afiliado do link (se houver),
 * cancela uma exclusão de conta pendente (leva para
 * /conta com o aviso de reativação). Quem ainda não assina vai para os Planos;
 * quem assina segue para `next`.
 */
export async function destinationAfterSignIn(supabase: SupabaseClient, next: string): Promise<string> {
  await attributeReferral(supabase); // chegou por link de afiliado? liga a conta nova ao tópico
  const { data: reactivated } = await supabase.rpc("cancel_account_deletion");
  if (reactivated === true) return "/conta?reativada=1";
  if (FREE_DESTINATIONS.test(next)) return next;
  const { data: account } = await supabase.rpc("account_context");
  return account?.is_admin === true || account?.plan ? next : "/planos";
}
