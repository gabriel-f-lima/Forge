"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "./paths";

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
    const { error } = await supabase.auth.signInWithOtp({ email });
    if (error) return { email, error: error.status === 429 ? TOO_MANY : "Não foi possível enviar o código. Tente novamente." };
    return { email, sent: true };
  }

  const token = String(form.get("code") ?? "").replace(/\s/g, "");
  if (!CODE.test(token)) return { email, sent: true, error: "Digite apenas os números do código." };

  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) return { email, sent: true, error: error.status === 429 ? TOO_MANY : "Código inválido ou expirado." };

  redirect(safeNext(form.get("next")));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase?.auth.signOut();
  redirect("/");
}
