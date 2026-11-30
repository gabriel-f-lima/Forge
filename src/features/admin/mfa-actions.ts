"use server";

import { getSession } from "@/auth";
import { createClient } from "@/lib/supabase/server";
import { recentlyAuthenticated } from "./mfa";

type Result = { ok: true } | { ok: false; error: string };
type Enroll = { ok: true; qr: string | null; secret: string } | { ok: false; error: string };

/**
 * O Supabase devolve o QR em SVG dentro de um data URI, em formatos que variam por versão:
 * "data:image/svg+xml;utf-8,<svg…", ";charset=utf-8,%3Csvg…" (escapado), ";base64,…" ou o SVG cru.
 * Devolve o SVG em texto, ou null se não reconhecer (aí a pessoa usa a chave digitada).
 */
function svgFrom(qr: string): string | null {
  let s = qr.trim();
  const m = s.match(/^data:image\/svg\+xml(;[^,]*)?,/i);
  if (m) {
    const body = s.slice(m[0].length);
    try {
      s = /;base64/i.test(m[1] ?? "") ? Buffer.from(body, "base64").toString("utf8") : /^%3C/i.test(body) ? decodeURIComponent(body) : body;
    } catch {
      return null;
    }
  }
  return /^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)?<svg[\s>]/i.test(s) ? s : null;
}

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
  // reenvia sempre em base64 (um "#" cru no data URI quebra a imagem); sem QR, segue com a chave digitada
  const svg = svgFrom(data.totp.qr_code ?? "");
  if (!svg) console.error("[admin] formato de QR não reconhecido:", (data.totp.qr_code ?? "").slice(0, 40));
  return { ok: true, qr: svg ? `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}` : null, secret: data.totp.secret };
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
