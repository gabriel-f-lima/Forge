"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/auth";
import { AsaasError, deleteSubscription, getPayment, refundPayment } from "@/integrations/asaas";
import { UUID } from "@/lib/http/same-origin";
import { billingDb } from "@/lib/supabase/billing";
import { createClient } from "@/lib/supabase/server";
import { formatCents } from "@/features/billing/products";
import { settingsPath } from "./sections";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

const TRY_AGAIN = "Não deu certo agora. Tente de novo em instantes.";
const RATE = "Muitas tentativas seguidas. Espere um pouco e tente de novo.";
const LOGIN = "Entre na sua conta de novo.";

async function db() {
  const session = await getSession();
  const supabase = session ? await createClient() : null;
  return session && supabase ? { session, supabase } : null;
}

const has = (e: { message?: string } | null, code: string) => !!e?.message?.includes(code);

// ── Perfil ──

export async function saveProfileAction(name: string): Promise<ActionResult & { name?: string | null }> {
  const ctx = await db();
  if (!ctx) return { ok: false, error: LOGIN };
  if (typeof name !== "string" || name.length > 200) return { ok: false, error: "Use de 2 a 60 letras." };
  const { data, error } = await ctx.supabase.rpc("profile_save", { p_name: name });
  if (has(error, "invalid_name")) return { ok: false, error: "Use de 2 a 60 letras, sem e-mail nem endereço de site." };
  if (has(error, "rate_limited")) return { ok: false, error: RATE };
  if (error) return { ok: false, error: TRY_AGAIN };
  // o nome aparece no painel, no menu e no Agente
  revalidatePath("/", "layout");
  return { ok: true, name: typeof data === "string" ? data : null, message: data ? "Nome salvo." : "Nome apagado." };
}

// ── Segurança ──

/** Encerra as sessões dos outros aparelhos (este continua) ou de todos (inclusive este). */
export async function signOutScopeAction(scope: "others" | "global"): Promise<ActionResult> {
  const ctx = await db();
  if (!ctx) return { ok: false, error: LOGIN };
  if (scope !== "others" && scope !== "global") return { ok: false, error: TRY_AGAIN };
  const { error } = await ctx.supabase.auth.signOut({ scope });
  if (error) return { ok: false, error: TRY_AGAIN };
  if (scope === "global") redirect("/entrar?aviso=saiu");
  revalidatePath(settingsPath("seguranca"));
  return { ok: true, message: "Pronto: os outros aparelhos saíram da conta. Este continua conectado." };
}

// ── Notificações ──

export async function saveNotifyAction(salePaid: boolean, chargeOverdue: boolean): Promise<ActionResult> {
  const ctx = await db();
  if (!ctx) return { ok: false, error: LOGIN };
  const { error } = await ctx.supabase.rpc("notify_prefs_save", { p_sale_paid: salePaid === true, p_charge_overdue: chargeOverdue === true });
  if (has(error, "rate_limited")) return { ok: false, error: RATE };
  if (error) return { ok: false, error: TRY_AGAIN };
  return { ok: true, message: "Preferências salvas." };
}

// ── Plano: arrependimento em 7 dias ──

const REFUNDED = new Set(["REFUNDED", "REFUND_REQUESTED", "REFUND_IN_PROGRESS"]);

/** Já estornado (por um pedido anterior que caiu no meio)? */
async function alreadyRefunded(payment: string) {
  try {
    return REFUNDED.has((await getPayment(payment)).status);
  } catch {
    return false;
  }
}

/**
 * Desistência em até 7 dias do 1º pagamento (art. 49 do CDC): estorna 100% no Asaas,
 * para a renovação e encerra o plano na hora. Se cair no meio, pedir de novo retoma.
 */
export async function withdrawAction(): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: LOGIN };
  const bill = billingDb();
  if (!bill) return { ok: false, error: "Indisponível agora. Tente de novo mais tarde ou fale com o suporte." };

  const start = await bill<{ id: string; cents: number; payments: string[]; subscriptions: string[] }>("withdrawal_start", { user: session.user.id });
  if (start.error) {
    const m = start.error.message ?? "";
    if (m.includes("withdrawal_blocked")) return { ok: false, error: "Você já usou o arrependimento nos últimos 12 meses. Fale com o suporte para pedir de novo." };
    if (m.includes("withdrawal_expired")) return { ok: false, error: "O prazo de 7 dias do primeiro pagamento terminou. Você ainda pode cancelar a renovação." };
    return { ok: false, error: TRY_AGAIN };
  }
  const w = start.data;
  if (!w || !UUID.test(w.id) || !Array.isArray(w.payments)) return { ok: false, error: TRY_AGAIN };

  for (const payment of w.payments) {
    try {
      await refundPayment(payment);
    } catch (e) {
      if (!(await alreadyRefunded(payment))) {
        console.error("[arrependimento] estorno falhou", payment, e instanceof AsaasError ? e.status : "");
        return { ok: false, error: "Não conseguimos estornar agora. Tente de novo em instantes; se continuar, fale com o suporte." };
      }
    }
  }
  for (const sub of w.subscriptions ?? []) {
    try {
      await deleteSubscription(sub);
    } catch (e) {
      if (!(e instanceof AsaasError && e.status === 404)) console.error("[arrependimento] renovação não parou", sub);
    }
  }
  const done = await bill("withdrawal_done", { user: session.user.id, id: w.id });
  if (done.error) return { ok: false, error: TRY_AGAIN };
  // a tela recarrega com ?desistencia=ok (o painel do arrependimento some quando o plano acaba)
  return { ok: true, message: formatCents(w.cents) };
}

// ── Suporte ──

const TOPICS = new Set(["duvida", "problema", "cobranca", "sugestao", "outro"]);

export async function openTicketAction(input: { topic: string; message: string; page?: string | null; browser?: string | null }): Promise<ActionResult> {
  const ctx = await db();
  if (!ctx) return { ok: false, error: LOGIN };
  const message = typeof input?.message === "string" ? input.message.trim() : "";
  if (!TOPICS.has(input?.topic)) return { ok: false, error: "Escolha o assunto." };
  if (message.length < 10) return { ok: false, error: "Conte um pouco mais (pelo menos 10 letras)." };
  if (message.length > 4000) return { ok: false, error: "A mensagem passou de 4.000 letras." };
  // só o caminho da página (sem endereço completo, sem parâmetros)
  const page = typeof input.page === "string" && input.page.startsWith("/") ? input.page.split(/[?#]/)[0].slice(0, 200) : null;
  const browser = typeof input.browser === "string" ? input.browser.slice(0, 300) : null;
  const { error } = await ctx.supabase.rpc("support_open", { p_topic: input.topic, p_message: message, p_page: page, p_browser: browser });
  if (has(error, "rate_limited")) return { ok: false, error: "Você já mandou 6 pedidos hoje. Responderemos os que estão abertos." };
  if (error) return { ok: false, error: TRY_AGAIN };
  revalidatePath(settingsPath("suporte"));
  return { ok: true, message: "Recebemos. A resposta aparece aqui, em Suporte." };
}

export async function closeTicketAction(id: string): Promise<ActionResult> {
  const ctx = await db();
  if (!ctx) return { ok: false, error: LOGIN };
  if (typeof id !== "string" || !UUID.test(id)) return { ok: false, error: TRY_AGAIN };
  const { error } = await ctx.supabase.rpc("support_close", { p_id: id });
  if (error) return { ok: false, error: TRY_AGAIN };
  revalidatePath(settingsPath("suporte"));
  return { ok: true };
}

export async function adminReplyAction(id: string, reply: string): Promise<ActionResult> {
  const ctx = await db();
  if (!ctx) return { ok: false, error: LOGIN };
  if (typeof id !== "string" || !UUID.test(id) || typeof reply !== "string") return { ok: false, error: TRY_AGAIN };
  const { error } = await ctx.supabase.rpc("admin_support_reply", { p_id: id, p_reply: reply });
  if (has(error, "invalid_reply")) return { ok: false, error: "Escreva a resposta (até 4.000 letras)." };
  if (error) return { ok: false, error: has(error, "forbidden") || has(error, "mfa") ? "Confirme os 2 fatores no painel admin." : TRY_AGAIN };
  revalidatePath("/admin/suporte");
  return { ok: true, message: "Resposta enviada." };
}
