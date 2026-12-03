"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/auth";
import { getArea } from "@/config/areas";
import { normalizeBrPhone, normalizeDocument } from "@/features/billing/products";
import {
  accountName,
  AsaasError,
  type AsaasPayment,
  createPayment,
  createSubscription,
  createWebhook,
  deletePayment,
  deleteSubscription,
  deleteWebhook,
  findOrCreateCustomer,
  getPayment,
  keyLooksValid,
  pixQrCode,
  pixReady,
  resolveEnvironment,
  subscriptionPayments,
} from "@/integrations/asaas-user";
import { randomToken, seal, secretBoxReady, sha256Hex } from "@/lib/crypto/secret-box";
import { createClient } from "@/lib/supabase/server";
import { MAX_CENTS, MIN_CENTS, keyHint, parseBrl, validDueDate, whatsappMessage, whatsappUrl } from "./format";
import { deliverPush } from "./push";
import { asaasMessage, keyContext, openConnection, openWebhookToken, tokenContext, webhookUrl } from "./server";
import type { ActionResult, ChargeState, ConnectState, PayOverview } from "./types";

const PATH = getArea("cobrancas").href;
const ASAAS_ID = /^[A-Za-z0-9_-]{3,80}$/;
const field = (form: FormData, name: string, max = 300) => String(form.get(name) ?? "").trim().slice(0, max);
const clean = (v: string, max: number) => v.replace(/\s+/g, " ").trim().slice(0, max);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function context() {
  const session = await getSession();
  const db = await createClient();
  if (!session || !db) return null;
  return { session, db };
}

const SLOW = "Muitos pedidos em pouco tempo. Espere alguns minutos e tente de novo.";
/** Limite por pessoa no banco (connect 10/h, charge 60/h, o resto 300/h). */
async function allowed(db: NonNullable<Awaited<ReturnType<typeof createClient>>>, action: "connect" | "charge" | "other") {
  const { data, error } = await db.rpc("pay_rate", { p_action: action });
  return !error && data === true;
}

const NOT_READY = "As cobranças ainda não estão ligadas neste servidor (falta o secret INTEGRATIONS_SECRET). Avise o suporte.";

/**
 * Conecta o Asaas da pessoa: testa a chave, guarda cifrada e cria o webhook na conta dela.
 * Se o webhook não puder ser criado, a conexão continua e a tela mostra como criar à mão.
 */
export async function connectAsaasAction(_prev: ConnectState, form: FormData): Promise<ConnectState> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "Entre na sua conta de novo." };
  if (!secretBoxReady()) return { ok: false, error: NOT_READY };
  // a chave nunca pode ter permissão de saque: a pessoa confirma antes de conectar
  if (form.get("ack_withdraw") !== "on") return { ok: false, error: "Confirme que a chave foi gerada com a opção de saque desmarcada." };
  if (!(await allowed(ctx.db, "connect"))) return { ok: false, error: SLOW };
  const key = field(form, "key", 400).replace(/^["']|["']$/g, "");
  if (!keyLooksValid(key))
    return { ok: false, error: "Isso não parece uma chave do Asaas. Ela começa com $aact_ e é longa: copie a chave inteira, sem espaços." };

  let env: Awaited<ReturnType<typeof resolveEnvironment>>;
  try {
    env = await resolveEnvironment(key);
  } catch (e) {
    return { ok: false, error: asaasMessage(e) };
  }
  const conn = { key, env };
  const [name, pix] = await Promise.all([accountName(conn), pixReady(conn)]);
  const { session, db } = ctx;
  const token = randomToken("fwh_");
  const saved = await db.rpc("pay_connect", {
    p_key_cipher: await seal(key, keyContext(session.user.id)),
    p_key_hint: keyHint(key),
    p_environment: env,
    p_account_name: name,
    p_webhook_cipher: await seal(token, tokenContext(session.user.id)),
    p_webhook_hash: await sha256Hex(token),
    p_pix_ok: pix,
  });
  if (saved.error || !saved.data) {
    if (/plan_required/.test(saved.error?.message ?? "")) return { ok: false, error: "Cobranças fazem parte dos planos Explorer, Builder e Forge." };
    console.error("[cobrancas] pay_connect", saved.error?.message);
    return { ok: false, error: "Não foi possível salvar a conexão agora. Tente de novo." };
  }
  const { id, previous_webhook_id: previous } = saved.data as { id: string; previous_webhook_id: string | null };
  // troca de chave: o webhook antigo (com o token antigo) sai da conta
  if (previous) await deleteWebhook(conn, previous).catch(() => null);
  let webhook = false;
  try {
    const wid = await createWebhook(conn, { url: webhookUrl(id), token, email: session.user.email });
    await db.rpc("pay_set_webhook", { p_webhook_id: wid });
    webhook = true;
  } catch (e) {
    console.error("[cobrancas] webhook não criado", e instanceof AsaasError ? `${e.status} ${e.message}` : "");
  }
  revalidatePath(PATH);
  return { ok: true, webhook, pix };
}

/** Tenta criar o webhook de novo (quando a criação automática falhou). */
export async function retryWebhookAction(): Promise<ActionResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "Entre na sua conta de novo." };
  if (!(await allowed(ctx.db, "other"))) return { ok: false, error: SLOW };
  const c = await openConnection(ctx.db, ctx.session.user.id);
  if (!c || !c.token) return { ok: false, error: "Conecte o Asaas de novo." };
  try {
    if (c.webhookId) await deleteWebhook(c.conn, c.webhookId).catch(() => null);
    const wid = await createWebhook(c.conn, { url: webhookUrl(c.id), token: c.token, email: ctx.session.user.email });
    await ctx.db.rpc("pay_set_webhook", { p_webhook_id: wid });
  } catch (e) {
    return { ok: false, error: asaasMessage(e) };
  }
  revalidatePath(PATH);
  return { ok: true };
}

/** Endereço e token do webhook, para quem prefere criar à mão no Asaas. */
export async function webhookInfoAction(): Promise<{ ok: true; url: string; token: string } | { ok: false; error: string }> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "Entre na sua conta de novo." };
  const c = await openWebhookToken(ctx.db, ctx.session.user.id);
  if (!c) return { ok: false, error: "Conecte o Asaas de novo." };
  return { ok: true, url: webhookUrl(c.id), token: c.token };
}

/** Desconecta: tira o webhook da conta da pessoa e apaga a chave e o histórico guardado aqui. */
export async function disconnectAsaasAction(): Promise<ActionResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "Entre na sua conta de novo." };
  const c = await openConnection(ctx.db, ctx.session.user.id);
  if (c?.webhookId) await deleteWebhook(c.conn, c.webhookId).catch(() => null);
  const { error } = await ctx.db.rpc("pay_disconnect");
  if (error) return { ok: false, error: "Não foi possível desconectar agora. Tente de novo." };
  revalidatePath(PATH);
  return { ok: true };
}

/** Nova cobrança: avulsa (Pix ou cartão) ou mensal (assinatura, ex.: hospedagem). */
export async function createChargeAction(_prev: ChargeState, form: FormData): Promise<ChargeState> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "Entre na sua conta de novo." };
  if (!secretBoxReady()) return { ok: false, error: NOT_READY };

  const monthly = field(form, "kind") === "monthly";
  const method = field(form, "method");
  if (method !== "PIX" && method !== "CREDIT_CARD") return { ok: false, error: "Escolha Pix ou cartão.", field: "method" };
  const name = clean(field(form, "name", 200), 100);
  if (name.length < 3) return { ok: false, error: "Informe o nome do cliente.", field: "name" };
  const document = normalizeDocument(field(form, "document", 30));
  if (!document) return { ok: false, error: "CPF ou CNPJ inválido. Confira os números (o Asaas exige).", field: "document" };
  const phoneText = field(form, "phone", 30);
  const phone = phoneText ? normalizeBrPhone(phoneText) : null;
  if (phoneText && !phone) return { ok: false, error: "WhatsApp inválido. Use o DDD, ex.: (11) 98888-7777.", field: "phone" };
  const email = field(form, "email", 120).toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, error: "E-mail inválido (ou deixe em branco).", field: "email" };
  const description = clean(field(form, "description", 300), 200);
  if (description.length < 3) return { ok: false, error: monthly ? "Diga o que é a mensalidade (ex.: Hospedagem do site)." : "Diga o que está sendo cobrado.", field: "description" };
  const cents = parseBrl(field(form, "value", 30));
  if (cents === null || cents < MIN_CENTS || cents > MAX_CENTS) return { ok: false, error: "Valor inválido. O mínimo do Asaas é R$ 5,00.", field: "value" };
  const dueDate = field(form, "due", 10);
  if (!validDueDate(dueDate)) return { ok: false, error: "Escolha um vencimento de hoje até daqui a 1 ano.", field: "due" };
  const siteText = field(form, "site", 40);
  const site = /^[0-9a-f-]{36}$/i.test(siteText) ? siteText : null;

  const { session, db } = ctx;
  if (!(await allowed(db, "charge"))) return { ok: false, error: SLOW };
  const c = await openConnection(db, session.user.id);
  if (!c) return { ok: false, error: "Conecte o seu Asaas antes de cobrar." };
  try {
    const customer = await findOrCreateCustomer(c.conn, { name, cpfCnpj: document, phone, email: email || null });
    let first: AsaasPayment | null;
    if (monthly) {
      const sub = await createSubscription(c.conn, { customer, billingType: method, cents, nextDueDate: dueDate, description });
      // a 1ª cobrança pode levar um instante para aparecer
      let list = await subscriptionPayments(c.conn, sub.id).catch(() => []);
      if (!list.length) {
        await sleep(1500);
        list = await subscriptionPayments(c.conn, sub.id).catch(() => []);
      }
      first = list[0] ?? null;
      const base = { customer_name: name, customer_phone: phone, description, billing_type: method, value_cents: cents, site_id: site };
      const s = await db.rpc("pay_charge_save", { p: { ...base, kind: "subscription", asaas_id: sub.id, due_date: dueDate, status: sub.status, invoice_url: first?.invoiceUrl } });
      if (s.error) throw new Error(`pay_charge_save ${s.error.message}`);
      if (first) await db.rpc("pay_charge_save", { p: { ...base, kind: "payment", asaas_id: first.id, subscription_ref: sub.id, due_date: first.dueDate ?? dueDate, status: first.status, invoice_url: first.invoiceUrl } });
    } else {
      first = await createPayment(c.conn, { customer, billingType: method, cents, dueDate, description });
      const s = await db.rpc("pay_charge_save", {
        p: { kind: "payment", asaas_id: first.id, customer_name: name, customer_phone: phone, description, billing_type: method, value_cents: cents, due_date: dueDate, status: first.status, invoice_url: first.invoiceUrl, site_id: site },
      });
      if (s.error) throw new Error(`pay_charge_save ${s.error.message}`);
    }
    const pix = method === "PIX" && first ? await pixQrCode(c.conn, first.id) : null;
    const url = first?.invoiceUrl ?? null;
    const message = url ? whatsappMessage({ name, description, cents, dueDate, url, monthly, billingType: method }) : null;
    revalidatePath(PATH);
    return {
      ok: true,
      at: Date.now(),
      charge: { monthly, billingType: method, cents, name, description, dueDate, invoiceUrl: url, pix, message, whatsapp: message ? whatsappUrl(phone, message) : null },
    };
  } catch (e) {
    if (!(e instanceof AsaasError)) console.error("[cobrancas] criar", e instanceof Error ? e.message.slice(0, 200) : "");
    return { ok: false, error: e instanceof AsaasError ? asaasMessage(e) : "A cobrança pode ter sido criada no Asaas, mas não foi salva aqui. Confira no Asaas antes de tentar de novo." };
  }
}

/** Cancela no Asaas (cobrança ainda não paga, ou a renovação da assinatura). */
export async function cancelChargeAction(asaasId: string, kind: "payment" | "subscription"): Promise<ActionResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "Entre na sua conta de novo." };
  if (typeof asaasId !== "string" || !ASAAS_ID.test(asaasId) || (kind !== "payment" && kind !== "subscription")) return { ok: false, error: "Cobrança não encontrada." };
  if (!(await allowed(ctx.db, "other"))) return { ok: false, error: SLOW };
  const c = await openConnection(ctx.db, ctx.session.user.id);
  if (!c) return { ok: false, error: "Conecte o seu Asaas de novo." };
  try {
    if (kind === "subscription") await deleteSubscription(c.conn, asaasId);
    else await deletePayment(c.conn, asaasId);
  } catch (e) {
    if (!(e instanceof AsaasError && e.status === 404)) return { ok: false, error: asaasMessage(e) };
  }
  await ctx.db.rpc("pay_charge_sync", { p_items: [{ asaas_id: asaasId, status: "DELETED" }] });
  revalidatePath(PATH);
  return { ok: true };
}

/** Pix copia e cola de uma cobrança já criada. */
export async function pixCodeAction(asaasId: string): Promise<{ ok: true; payload: string; image: string | null } | { ok: false; error: string }> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "Entre na sua conta de novo." };
  if (typeof asaasId !== "string" || !ASAAS_ID.test(asaasId)) return { ok: false, error: "Cobrança não encontrada." };
  if (!(await allowed(ctx.db, "other"))) return { ok: false, error: SLOW };
  const c = await openConnection(ctx.db, ctx.session.user.id);
  if (!c) return { ok: false, error: "Conecte o seu Asaas de novo." };
  const pix = await pixQrCode(c.conn, asaasId);
  return pix ? { ok: true, ...pix } : { ok: false, error: "Sem Pix para esta cobrança. A conta Asaas precisa de uma chave Pix ativa (Pix › Minhas chaves)." };
}

const OPEN = new Set(["PENDING", "OVERDUE", "AWAITING_RISK_ANALYSIS", "CONFIRMED"]);

/**
 * Confere no Asaas as cobranças em aberto mais recentes (até 10), caso algum aviso do webhook
 * tenha se perdido. Também atualiza se a conta já tem chave Pix.
 */
export async function syncChargesAction(): Promise<{ ok: boolean; changed: number }> {
  const ctx = await context();
  if (!ctx) return { ok: false, changed: 0 };
  const ov = (await ctx.db.rpc("pay_overview")).data as PayOverview | null;
  if (!ov?.connection) return { ok: false, changed: 0 };
  if (!(await allowed(ctx.db, "other"))) return { ok: false, changed: 0 };
  const c = await openConnection(ctx.db, ctx.session.user.id);
  if (!c) return { ok: false, changed: 0 };
  const open = ov.charges.filter((x) => x.kind === "payment" && OPEN.has(x.status)).slice(0, 10);
  const results = await Promise.allSettled(open.map((x) => getPayment(c.conn, x.asaas_id)));
  const items: Record<string, unknown>[] = [];
  results.forEach((r, i) => {
    const before = open[i];
    if (r.status === "fulfilled") {
      const p = r.value;
      if (p.status !== before.status || (p.netCents !== null && p.netCents !== before.net_cents) || (p.paidOn && p.paidOn !== before.paid_on))
        items.push({ asaas_id: before.asaas_id, status: p.status, net_cents: p.netCents, paid_on: p.paidOn, invoice_url: p.invoiceUrl });
    } else if (r.reason instanceof AsaasError && r.reason.status === 404) {
      items.push({ asaas_id: before.asaas_id, status: "DELETED" });
    }
  });
  if (ov.connection.pix_ok !== true) {
    const pix = await pixReady(c.conn);
    if (pix !== null && pix !== ov.connection.pix_ok) {
      await ctx.db.rpc("pay_set_pix", { p_pix_ok: pix });
      items.push({ pix });
    }
  }
  const real = items.filter((i) => "asaas_id" in i);
  if (real.length) {
    await ctx.db.rpc("pay_charge_sync", { p_items: real });
    // venda que virou paga na conferência também avisa no celular
    if (c.token) await deliverPush(ctx.db, c.id, c.token);
  }
  if (items.length) revalidatePath(PATH);
  return { ok: true, changed: items.length };
}

