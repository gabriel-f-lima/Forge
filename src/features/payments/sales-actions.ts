"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/auth";
import { getArea } from "@/config/areas";
import { accountBalance } from "@/integrations/asaas-user";
import { AiError, claudeJson } from "@/integrations/anthropic";
import { randomToken, seal, secretBoxReady, sha256Hex } from "@/lib/crypto/secret-box";
import { allowedEndpoint, pushConfigured, sendPush, type PushDevice } from "@/lib/push/webpush";
import { createClient } from "@/lib/supabase/server";
import { brl, MAX_CENTS, monthLabel, parseBrl, todaySp } from "./format";
import { openConnection, tokenContext, webhookUrl } from "./server";
import type { PayOverview } from "./types";

const PATH = getArea("cobrancas").href;
type Result = { ok: true } | { ok: false; error: string };

async function context() {
  const session = await getSession();
  const db = await createClient();
  return session && db ? { session, db } : null;
}
const SESSION = "Entre na sua conta de novo.";
const fail = (message: string | undefined, map: Record<string, string>, fallback = "Não deu para salvar agora. Tente de novo."): Result => {
  const key = Object.keys(map).find((k) => message?.includes(k));
  return { ok: false, error: key ? map[key] : fallback };
};

/** Custo de uma venda (o que você gastou para entregar). Vazio apaga. */
export async function setCostAction(id: unknown, value: unknown): Promise<Result> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: SESSION };
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: "Venda inválida." };
  const raw = typeof value === "string" ? value.trim() : "";
  const cents = raw === "" ? null : parseBrl(raw);
  if (raw !== "" && (cents === null || cents > MAX_CENTS)) return { ok: false, error: "Use um valor como 120 ou 120,50." };
  const { error } = await ctx.db.rpc("pay_charge_cost", { p_id: id, p_cost: cents });
  if (error) return fail(error.message, { invalid_cost: "Use um valor como 120 ou 120,50.", not_found: "Venda não encontrada.", plan_required: "Faz parte dos planos Explorer, Builder e Forge." });
  revalidatePath(PATH);
  return { ok: true };
}

/** Venda feita fora do Asaas (dinheiro, outra maquininha): entra como recebida. */
export async function addManualAction(input: { description: unknown; customer: unknown; value: unknown; cost: unknown; day: unknown }): Promise<Result> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: SESSION };
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "");
  const description = str(input.description, 200);
  const value = parseBrl(str(input.value, 20));
  const costRaw = str(input.cost, 20);
  const cost = costRaw ? parseBrl(costRaw) : null;
  const day = str(input.day, 10);
  if (!description) return { ok: false, error: "Diga o que foi vendido." };
  if (!value || value > MAX_CENTS) return { ok: false, error: "Informe o valor da venda (ex.: 350 ou 350,90)." };
  if (costRaw && cost === null) return { ok: false, error: "Custo: use um valor como 120 ou 120,50." };
  if (day && (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day > todaySp())) return { ok: false, error: "A data não pode ser no futuro." };
  const { error } = await ctx.db.rpc("pay_manual_add", {
    p: { description, customer_name: str(input.customer, 120) || null, value_cents: value, cost_cents: cost, paid_on: day || null },
  });
  if (error)
    return fail(error.message, {
      invalid_manual: "Confira os dados: a data vale até um ano para trás.",
      not_connected: "Conecte o Asaas primeiro.",
      rate_limited: "Muitas vendas lançadas em pouco tempo. Espere um pouco.",
      plan_required: "Faz parte dos planos Explorer, Builder e Forge.",
    });
  revalidatePath(PATH);
  return { ok: true };
}

export async function deleteManualAction(id: unknown): Promise<Result> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: SESSION };
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: "Venda inválida." };
  await ctx.db.rpc("pay_manual_delete", { p_id: id });
  revalidatePath(PATH);
  return { ok: true };
}

/** Só acompanhar: cria o endereço e o token do webhook, sem chave de API. O token aparece agora e depois em "Mostrar endereço". */
export async function connectWatchAction(): Promise<{ ok: true; url: string; token: string } | { ok: false; error: string }> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: SESSION };
  if (!secretBoxReady()) return { ok: false, error: "As cobranças ainda não estão ligadas neste servidor (falta o secret INTEGRATIONS_SECRET). Avise o suporte." };
  const token = randomToken("fwh_");
  const cipher = await seal(token, tokenContext(ctx.session.user.id));
  const { data, error } = await ctx.db.rpc("pay_watch_connect", { p_webhook_cipher: cipher, p_webhook_hash: await sha256Hex(token) });
  if (error || !data) {
    const r = fail(error?.message, { already_connected: "Você já está conectado.", rate_limited: "Muitas tentativas. Espere alguns minutos.", plan_required: "Faz parte dos planos Explorer, Builder e Forge." }, "Não deu para conectar agora. Tente de novo.");
    return r.ok ? { ok: false, error: "Tente de novo." } : r;
  }
  revalidatePath(PATH);
  return { ok: true, url: webhookUrl((data as { id: string }).id), token };
}

/** Saldo real na conta Asaas (só no modo completo). Fica só na tela, não é guardado. */
export async function balanceAction(): Promise<{ ok: true; cents: number } | { ok: false }> {
  const ctx = await context();
  if (!ctx) return { ok: false };
  const { data: allowed } = await ctx.db.rpc("pay_rate", { p_action: "other" });
  if (allowed !== true) return { ok: false };
  const c = await openConnection(ctx.db, ctx.session.user.id);
  if (!c) return { ok: false };
  const cents = await accountBalance(c.conn);
  return cents === null ? { ok: false } : { ok: true, cents };
}

export interface MonthSummary {
  headline: string;
  points: string[];
  next: string;
}

const SUMMARY_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["headline", "points", "next"],
  properties: {
    headline: { type: "string" },
    points: { type: "array", items: { type: "string" } },
    next: { type: "string" },
  },
};

/**
 * Resumo do mês feito pela IA, só com números (nada de nome de cliente, telefone ou descrição).
 * Até 10 por dia por conta.
 */
export async function monthSummaryAction(): Promise<{ ok: true; summary: MonthSummary } | { ok: false; error: string }> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: SESSION };
  const { data: allowedNow, error: rateError } = await ctx.db.rpc("pay_rate", { p_action: "summary" });
  if (rateError || allowedNow !== true) return { ok: false, error: "Você já pediu 10 resumos hoje. Volte amanhã." };
  const ov = (await ctx.db.rpc("pay_overview")).data as PayOverview | null;
  if (!ov?.connection) return { ok: false, error: "Conecte o Asaas primeiro." };
  const t = ov.totals;
  const months = ov.months.slice(-6).map((m) => `${monthLabel(m.month, true)}: recebido ${brl(m.received)} em ${m.count} vendas, a receber ${brl(m.pending)}, vencido ${brl(m.overdue)}`);
  const profit = t.received_month_net - t.cost_month;
  const facts = [
    `Mês atual: recebido ${brl(t.received_month)} (${brl(t.received_month_net)} líquido) em ${t.count_month} vendas.`,
    t.count_month ? `Ticket médio: ${brl(Math.round(t.received_month / t.count_month))}.` : "Nenhuma venda recebida este mês ainda.",
    t.costed_month ? `Custos lançados em ${t.costed_month} vendas: ${brl(t.cost_month)}. Lucro: ${brl(profit)}.` : "Nenhum custo lançado.",
    `A receber: ${brl(t.pending)}. Vencido: ${brl(t.overdue)}. Assinaturas ativas: ${t.active_subscriptions} (${brl(t.mrr)}/mês).`,
    `Últimos 6 meses: ${months.join("; ")}.`,
  ].join("\n");
  try {
    const out = (await claudeJson({
      system:
        "Você é o assistente financeiro da FORGE para quem vende sites a pequenos negócios. Escreva em português do Brasil, frases curtas, sem jargão. Use só os números recebidos; não invente dados nem prometa resultados. headline: uma frase com o que mais importa no mês. points: 2 ou 3 observações curtas (tendência, vencidos, ticket, custos). next: uma ação prática para a próxima semana.",
      user: facts,
      schema: SUMMARY_SCHEMA,
      effort: "low",
      maxTokens: 800,
    })) as Partial<MonthSummary>;
    const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
    const summary = { headline: clean(out.headline, 240), points: (Array.isArray(out.points) ? out.points : []).map((p) => clean(p, 240)).filter(Boolean).slice(0, 3), next: clean(out.next, 240) };
    if (!summary.headline) return { ok: false, error: "A IA não conseguiu resumir agora. Tente de novo." };
    return { ok: true, summary };
  } catch (e) {
    return { ok: false, error: e instanceof AiError && e.code === "ai_not_configured" ? "A IA ainda não está ligada neste servidor." : "A IA não conseguiu resumir agora. Tente de novo." };
  }
}

// ── avisos no celular ──

const validDevice = (d: unknown): d is PushDevice => {
  const o = d as PushDevice;
  return !!o && typeof o.endpoint === "string" && allowedEndpoint(o.endpoint) && o.endpoint.length <= 800 && /^[A-Za-z0-9_-]{80,100}$/.test(o.p256dh ?? "") && /^[A-Za-z0-9_-]{16,32}$/.test(o.auth ?? "");
};

export async function pushSubscribeAction(device: unknown): Promise<Result> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: SESSION };
  if (!pushConfigured()) return { ok: false, error: "Os avisos no celular ainda não estão ligados neste servidor." };
  if (!validDevice(device)) return { ok: false, error: "Este navegador não aceitou os avisos. Tente pelo Chrome, Edge ou Firefox (no iPhone, instale o site na tela inicial)." };
  const { error } = await ctx.db.rpc("push_subscribe", { p_endpoint: device.endpoint, p_p256dh: device.p256dh, p_auth: device.auth });
  if (error) return fail(error.message, { too_many_devices: "Você já tem 10 aparelhos com avisos. Desligue em algum deles.", rate_limited: "Muitas tentativas. Espere um pouco." });
  return { ok: true };
}

export async function pushUnsubscribeAction(endpoint: unknown): Promise<Result> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: SESSION };
  if (typeof endpoint === "string" && endpoint.length <= 800) await ctx.db.rpc("push_unsubscribe", { p_endpoint: endpoint });
  return { ok: true };
}

/** "Enviar teste": manda um aviso para os aparelhos da própria conta. */
export async function pushTestAction(): Promise<{ ok: true; sent: number } | { ok: false; error: string }> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: SESSION };
  const { data: allowedNow } = await ctx.db.rpc("pay_rate", { p_action: "push_test" });
  if (allowedNow !== true) return { ok: false, error: "Muitos testes seguidos. Espere um pouco." };
  const { data } = await ctx.db.rpc("push_my_devices");
  const devices = (Array.isArray(data) ? data : []).filter(validDevice);
  if (!devices.length) return { ok: false, error: "Ligue os avisos neste aparelho primeiro." };
  const results = await Promise.all(devices.map((d) => sendPush(d, { title: "Teste da FORGE", body: "É assim que você vai saber quando um cliente pagar.", url: PATH })));
  await Promise.all(results.map((r, i) => (r === "gone" ? ctx.db.rpc("push_unsubscribe", { p_endpoint: devices[i].endpoint }) : null)));
  const sent = results.filter((r) => r === "ok").length;
  return sent ? { ok: true, sent } : { ok: false, error: "O aviso não chegou ao serviço do navegador. Desligue e ligue os avisos de novo." };
}
