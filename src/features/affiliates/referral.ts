import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { REF_COOKIE } from "./config";

/**
 * Depois do login: se a pessoa chegou por um link de afiliado (cookie), liga a
 * conta ao tópico dele. O banco só aceita contas novas (até 2 h) ainda marcadas
 * como "dono" e nunca o próprio afiliado. O cookie é apagado em seguida.
 */
export async function attributeReferral(supabase: SupabaseClient) {
  const store = await cookies();
  const code = store.get(REF_COOKIE)?.value;
  if (!code) return;
  if (/^[a-z0-9-]{3,24}$/.test(code)) await supabase.rpc("attribute_account", { ref_code: code });
  store.delete(REF_COOKIE);
}
