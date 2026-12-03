import type { SupabaseClient } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { maskIp } from "./ip";

/**
 * Anota a entrada com o navegador e o começo do IP de quem entrou (o login passa pelo
 * servidor, então o Supabase só veria o servidor). Nunca atrapalha o login.
 */
export async function recordSignIn(supabase: SupabaseClient, method: "email" | "google") {
  try {
    const h = await headers();
    const ip = h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0] ?? null;
    await supabase.rpc("signin_record", { p_ua: (h.get("user-agent") ?? "").slice(0, 300), p_ip: maskIp(ip), p_method: method });
  } catch {
    // sem registro: a entrada continua valendo
  }
}
