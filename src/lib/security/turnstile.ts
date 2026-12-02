/**
 * Cloudflare Turnstile (verificação contra robôs, sem quebra-cabeça) no envio do código de login.
 * Liga sozinho quando os dois valores existem no Worker:
 *   TURNSTILE_SITE_KEY   chave pública do widget (pode aparecer na página)
 *   TURNSTILE_SECRET_KEY chave secreta (secret do Worker, nunca no código)
 * Sem eles, o login segue sem a verificação (útil no desenvolvimento).
 */
const VERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export const turnstileSiteKey = () => process.env.TURNSTILE_SITE_KEY?.trim() || null;
const secret = () => process.env.TURNSTILE_SECRET_KEY?.trim() || null;
export const turnstileEnabled = () => Boolean(turnstileSiteKey() && secret());

function verifyUrl(): string {
  // servidor simulado dos testes locais (nunca um endereço externo)
  const local = process.env.TURNSTILE_VERIFY_URL?.trim();
  return local && /^http:\/\/127\.0\.0\.1:\d+\/[\w/.-]*$/.test(local) ? local : VERIFY;
}

/** Confere o token do widget na Cloudflare. Falha fechada: sem resposta, não passa. */
export async function verifyTurnstile(token: unknown, ip: string | null, action = "login"): Promise<boolean> {
  const key = secret();
  if (!key) return true;
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  const body = new FormData();
  body.append("secret", key);
  body.append("response", token);
  if (ip) body.append("remoteip", ip);
  try {
    const res = await fetch(verifyUrl(), { method: "POST", body, signal: AbortSignal.timeout(8_000), cache: "no-store" });
    const data = (await res.json()) as { success?: boolean; action?: string; "error-codes"?: string[] };
    if (data.success !== true) {
      console.error("[turnstile] recusado", (data["error-codes"] ?? []).join(",").slice(0, 120));
      return false;
    }
    return !data.action || data.action === action;
  } catch (e) {
    console.error("[turnstile] sem resposta", e instanceof Error ? e.message.slice(0, 120) : "");
    return false;
  }
}
