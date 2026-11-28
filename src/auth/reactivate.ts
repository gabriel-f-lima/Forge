import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Depois de qualquer login: cancela uma exclusão de conta pendente. Se havia
 * uma, leva para /conta com o aviso de reativação; senão, segue para `next`.
 */
export async function destinationAfterSignIn(supabase: SupabaseClient, next: string): Promise<string> {
  const { data } = await supabase.rpc("cancel_account_deletion");
  return data === true ? "/conta?reativada=1" : next;
}
