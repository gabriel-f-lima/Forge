"use server";

import { getSession } from "@/auth";
import { createClient } from "@/lib/supabase/server";
import { recentlyAuthenticated } from "./mfa";

type Result = { ok: true } | { ok: false; error: string };
type Enroll = { ok: true; qr: string; secret: string } | { ok: false; error: string };

const SESSION = { ok: false as const, error: "Sua sessão expirou. Entre de novo." };

/** Só quem está na lista de admins chega aqui (com ou sem os 2 fatores ainda). */
async function adminClient() {
  const session = await getSession();
  if (!session?.isAdmin && !session?.adminPending) return null;
  return createClient();
}

/**
 * Cadastro do app autenticador. Exige login recente (até 10 min, por código no e-mail ou Google):
 * com uma sessão roubada, sem acesso ao e-mail, ninguém cadastra o próprio celular pela FORGE.
 */
export async function startEnrollAction(): Promise<Enroll> {
  const supabase = await adminClient();
  if (!supabase) return SESSION;
  const { data: claims } = await supabase.auth.getClaims();
  if (!recentlyAuthenticated(claims?.claims, 600)) return { ok: false, error: "Confirme primeiro o código enviado ao seu e-mail." };
  const { data: factors } = await supabase.auth.mfa.listFactors();
  if (factors?.totp.length) return { ok: false, error: "O app autenticador já está configurado nesta conta." };
  // tentativas anteriores que não foram concluídas
  for (const f of factors?.all ?? []) {
    if (f.factor_type === "totp" && f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
  }
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "FORGE admin", issuer: "FORGE" });
  if (error || !data || data.type !== "totp") return { ok: false, error: "Não foi possível começar. Confira se o 2FA por app (TOTP) está ativo no Supabase." };
  // o SVG chega cru num data URI (um "#" no meio quebra a imagem): reenvia em base64
  const svg = data.totp.qr_code.replace(/^data:image\/svg\+xml;utf-8,/, "");
  if (!/^\s*(<\?xml[^>]*>\s*)?<svg[\s>]/.test(svg)) return { ok: false, error: "QR code inválido. Tente de novo." };
  return { ok: true, qr: `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`, secret: data.totp.secret };
}

/** Confere o código de 6 números do app (no máximo 5 tentativas a cada 15 minutos). */
export async function verifyMfaAction(code: unknown): Promise<Result> {
  const supabase = await adminClient();
  if (!supabase) return SESSION;
  const token = typeof code === "string" ? code.replace(/\s/g, "") : "";
  if (!/^\d{6}$/.test(token)) return { ok: false, error: "Digite os 6 números que aparecem no app." };
  const { data: allowed } = await supabase.rpc("admin_mfa_attempt");
  if (allowed !== true) return { ok: false, error: "Muitas tentativas. Espere 15 minutos e tente de novo." };
  const { data: factors } = await supabase.auth.mfa.listFactors();
  const pending = (factors?.all ?? []).filter((f) => f.factor_type === "totp").sort((a, b) => b.created_at.localeCompare(a.created_at));
  const factor = factors?.totp[0] ?? pending[0];
  if (!factor) return { ok: false, error: "Configure o app autenticador primeiro." };
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code: token });
  return error ? { ok: false, error: "Código inválido. Confira se o horário do celular está automático e tente de novo." } : { ok: true };
}
