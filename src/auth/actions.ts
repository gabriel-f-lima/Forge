"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { turnstileEnabled, verifyTurnstile } from "@/lib/security/turnstile";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "./paths";
import { destinationAfterSignIn } from "./reactivate";
import { recordSignIn } from "./signin-log";

export interface EmailSignInState {
  email?: string;
  /** true quando o código foi enviado para `email`. */
  sent?: boolean;
  error?: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE = /^\d{6,10}$/;
const TOO_MANY = "Muitas tentativas seguidas. Aguarde um minuto e tente de novo.";
const UNAVAILABLE = "O login ainda não está disponível. Tente novamente mais tarde.";

function parseEmail(value: FormDataEntryValue | null): string | null {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  return email.length <= 254 && EMAIL.test(email) ? email : null;
}

/**
 * Login por código: envia o código (intent "send") ou confere o código
 * digitado (intent "verify"). Mensagens genéricas — não revelam se a conta existe.
 */
export async function emailSignIn(_: EmailSignInState, form: FormData): Promise<EmailSignInState> {
  const email = parseEmail(form.get("email"));
  if (!email) return { error: "Informe um e-mail válido." };

  const supabase = await createClient();
  if (!supabase) return { error: UNAVAILABLE };

  if (form.get("intent") !== "verify") {
    // contra robôs: só envia e-mail com a verificação da Cloudflare (quando ligada)
    if (turnstileEnabled()) {
      const h = await headers();
      const ip = h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
      if (!(await verifyTurnstile(form.get("cf-turnstile-response"), ip))) {
        return { email, error: "Não deu para confirmar que você não é um robô. Faça a verificação de novo e tente outra vez." };
      }
    }
    const { error } = await supabase.auth.signInWithOtp({ email });
    if (error) return { email, error: error.status === 429 ? TOO_MANY : "Não foi possível enviar o código. Tente novamente." };
    return { email, sent: true };
  }

  const token = String(form.get("code") ?? "").replace(/\s/g, "");
  if (!CODE.test(token)) return { email, sent: true, error: "Digite apenas os números do código." };

  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) return { email, sent: true, error: error.status === 429 ? TOO_MANY : "Código inválido ou expirado." };
  await recordSignIn(supabase, "email");

  redirect(await destinationAfterSignIn(supabase, safeNext(form.get("next"))));
}

export interface DeleteAccountState {
  sent?: boolean;
  error?: string;
}

/**
 * Exclusão da conta em duas etapas: envia um código ao e-mail da sessão
 * ("send") e, com o código e a palavra EXCLUIR, agenda a exclusão para 15
 * dias ("confirm"). A conta fica desativada e todas as sessões são
 * encerradas; entrar de novo nesse período cancela a exclusão.
 */
export async function deleteAccount(_: DeleteAccountState, form: FormData): Promise<DeleteAccountState> {
  const supabase = await createClient();
  const { data } = (await supabase?.auth.getClaims()) ?? {};
  const email = typeof data?.claims.email === "string" ? data.claims.email : null;
  if (!supabase || !email) redirect("/entrar?next=/conta");

  if (form.get("intent") !== "confirm") {
    const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
    if (error) return { error: error.status === 429 ? TOO_MANY : "Não foi possível enviar o código. Tente novamente." };
    return { sent: true };
  }

  if (form.get("confirmation") !== "EXCLUIR") return { sent: true, error: "Digite EXCLUIR para confirmar." };
  const token = String(form.get("code") ?? "").replace(/\s/g, "");
  if (!CODE.test(token)) return { sent: true, error: "Digite apenas os números do código." };

  const verified = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (verified.error) return { sent: true, error: verified.error.status === 429 ? TOO_MANY : "Código inválido ou expirado." };

  const { error } = await supabase.rpc("request_account_deletion");
  if (error) {
    return {
      sent: true,
      error: error.message.includes("active_subscription")
        ? "Cancele sua assinatura antes de excluir a conta."
        : "Não foi possível excluir a conta. Tente novamente.",
    };
  }

  await supabase.auth.signOut(); // encerra as sessões em todos os aparelhos
  redirect("/entrar?aviso=exclusao");
}

/** Sai só deste aparelho (os outros continuam conectados; para sair de todos, Configurações → Segurança). */
export async function signOut() {
  const supabase = await createClient();
  await supabase?.auth.signOut({ scope: "local" });
  redirect("/");
}
