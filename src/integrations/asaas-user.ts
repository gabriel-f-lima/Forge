/**
 * Asaas com a chave da PRÓPRIA pessoa (Cobranças). Só no servidor; a chave chega aqui já aberta
 * do cofre (src/lib/crypto/secret-box.ts) e nunca vai para o navegador nem para o log.
 * O dinheiro vai direto para a conta da pessoa: a FORGE só cria cobranças, clientes e o webhook.
 * Nunca pedimos (nem usamos) permissão de saque: a chave deve ser criada sem ela.
 */
import { AsaasError } from "./asaas";

export { AsaasError };
export type AsaasEnv = "production" | "sandbox";
export interface AsaasConn {
  key: string;
  env: AsaasEnv;
}

const PRODUCTION = "https://api.asaas.com/v3";
const SANDBOX = "https://api-sandbox.asaas.com/v3";

/** Servidor simulado dos testes locais (nunca um endereço externo). */
function localBase(): string | null {
  const local = process.env.ASAAS_BASE_URL?.trim();
  return local && /^http:\/\/127\.0\.0\.1:\d+\/v3$/.test(local) ? local : null;
}
const baseFor = (env: AsaasEnv) => localBase() ?? (env === "production" ? PRODUCTION : SANDBOX);

/** Formato da chave: sem espaços; as novas começam com $aact_prod_ (produção) ou $aact_hmlg_ (sandbox). */
export function keyLooksValid(key: string): boolean {
  if (localBase()) return /^\S{8,300}$/.test(key);
  return /^\$aact_\S{20,300}$/.test(key);
}

async function call<T>(conn: AsaasConn, method: "GET" | "POST" | "PUT" | "DELETE", path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(baseFor(conn.env) + path, {
      method,
      headers: { access_token: conn.key, "User-Agent": "FORGE/1.0 (forgebuild.com.br)", "Content-Type": "application/json", Accept: "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
  } catch (e) {
    console.error("[asaas-usuario] sem resposta", method, path.split("?")[0], e instanceof Error ? e.message.slice(0, 200) : "");
    throw new AsaasError(0, "asaas_unreachable");
  }
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const detail = (data as { errors?: { description?: string }[] } | null)?.errors?.[0]?.description ?? text.slice(0, 200);
    // só o caminho (sem CPF ou outros filtros da busca) e o motivo
    console.error("[asaas-usuario]", method, path.split("?")[0], res.status, String(detail).slice(0, 200));
    throw new AsaasError(res.status, String(detail).slice(0, 300));
  }
  return data as T;
}

/**
 * Descobre o ambiente da chave e confere se ela funciona (lista 1 cliente, sem efeito).
 * Chaves antigas não trazem o ambiente no prefixo: tenta produção e depois sandbox.
 */
export async function resolveEnvironment(key: string): Promise<AsaasEnv> {
  if (localBase()) {
    await call({ key, env: "sandbox" }, "GET", "/customers?limit=1");
    return "sandbox";
  }
  const order: AsaasEnv[] = key.startsWith("$aact_prod_") ? ["production"] : key.startsWith("$aact_hmlg_") ? ["sandbox"] : ["production", "sandbox"];
  let last: unknown = null;
  for (const env of order) {
    try {
      await call({ key, env }, "GET", "/customers?limit=1");
      return env;
    } catch (e) {
      last = e;
      if (!(e instanceof AsaasError && e.status === 401)) throw e;
    }
  }
  throw last;
}

/** Nome da conta (para a pessoa confirmar que conectou a conta certa). */
export async function accountName(conn: AsaasConn): Promise<string | null> {
  try {
    const d = await call<{ companyName?: string; name?: string; tradingName?: string }>(conn, "GET", "/myAccount/commercialInfo/");
    const name = d.tradingName || d.companyName || d.name;
    return typeof name === "string" && name.trim() ? name.trim().slice(0, 120) : null;
  } catch {
    return null;
  }
}

/** A conta tem chave Pix ativa? Sem ela, a fatura não oferece Pix. null = não deu para saber. */
/** Saldo disponível na conta Asaas da pessoa, em centavos (só leitura). */
export async function accountBalance(conn: AsaasConn): Promise<number | null> {
  try {
    const d = await call<{ balance?: unknown }>(conn, "GET", "/finance/balance");
    return typeof d.balance === "number" && Number.isFinite(d.balance) ? Math.round(d.balance * 100) : null;
  } catch {
    return null;
  }
}

export async function pixReady(conn: AsaasConn): Promise<boolean | null> {
  try {
    const list = await call<{ data?: { status?: string }[] }>(conn, "GET", "/pix/addressKeys?limit=20");
    return (list.data ?? []).some((k) => k.status === "ACTIVE");
  } catch {
    return null;
  }
}

/** Avisos que a FORGE precisa para manter as vendas em dia (cobranças e assinaturas). */
export const WEBHOOK_EVENTS = [
  "PAYMENT_CREATED",
  "PAYMENT_UPDATED",
  "PAYMENT_CONFIRMED",
  "PAYMENT_RECEIVED",
  "PAYMENT_OVERDUE",
  "PAYMENT_DELETED",
  "PAYMENT_RESTORED",
  "PAYMENT_REFUNDED",
  "SUBSCRIPTION_CREATED",
  "SUBSCRIPTION_UPDATED",
  "SUBSCRIPTION_INACTIVATED",
  "SUBSCRIPTION_DELETED",
] as const;

export async function createWebhook(conn: AsaasConn, input: { url: string; token: string; email: string }): Promise<string> {
  const w = await call<{ id: string }>(conn, "POST", "/webhooks", {
    name: "FORGE",
    url: input.url,
    email: input.email,
    enabled: true,
    interrupted: false,
    apiVersion: 3,
    authToken: input.token,
    sendType: "SEQUENTIALLY",
    events: WEBHOOK_EVENTS,
  });
  return w.id;
}

export async function deleteWebhook(conn: AsaasConn, id: string): Promise<void> {
  await call(conn, "DELETE", `/webhooks/${encodeURIComponent(id)}`);
}

/** Cliente pelo CPF/CNPJ (o Asaas aceita duplicados, então procura antes de criar). */
export async function findOrCreateCustomer(
  conn: AsaasConn,
  input: { name: string; cpfCnpj: string; phone: string | null; email: string | null },
): Promise<string> {
  const found = await call<{ data?: { id?: string }[] }>(conn, "GET", `/customers?cpfCnpj=${encodeURIComponent(input.cpfCnpj)}&limit=1`);
  const id = found.data?.[0]?.id;
  if (typeof id === "string" && id) return id;
  const c = await call<{ id: string }>(conn, "POST", "/customers", {
    name: input.name,
    cpfCnpj: input.cpfCnpj,
    ...(input.phone ? { mobilePhone: input.phone } : {}),
    ...(input.email ? { email: input.email } : {}),
    externalReference: "forge",
  });
  return c.id;
}

export type BillingType = "PIX" | "CREDIT_CARD";
const reais = (cents: number) => Math.round(cents) / 100;
const https = (v: unknown) => (typeof v === "string" && v.startsWith("https://") ? v.slice(0, 300) : null);

export interface AsaasPayment {
  id: string;
  status: string;
  invoiceUrl: string | null;
  netCents: number | null;
  paidOn: string | null;
  dueDate: string | null;
}
const toPayment = (p: Record<string, unknown>): AsaasPayment => ({
  id: String(p.id ?? ""),
  status: typeof p.status === "string" ? p.status : "PENDING",
  invoiceUrl: https(p.invoiceUrl),
  netCents: typeof p.netValue === "number" && p.netValue >= 0 ? Math.round(p.netValue * 100) : null,
  paidOn: typeof p.clientPaymentDate === "string" ? p.clientPaymentDate : typeof p.paymentDate === "string" ? p.paymentDate : null,
  dueDate: typeof p.dueDate === "string" ? p.dueDate : null,
});

/** Cobrança avulsa: o cliente paga na fatura do Asaas (Pix ou cartão). */
export async function createPayment(
  conn: AsaasConn,
  input: { customer: string; billingType: BillingType; cents: number; dueDate: string; description: string },
): Promise<AsaasPayment> {
  const p = await call<Record<string, unknown>>(conn, "POST", "/payments", {
    customer: input.customer,
    billingType: input.billingType,
    value: reais(input.cents),
    dueDate: input.dueDate,
    description: input.description,
    externalReference: "forge",
  });
  return toPayment(p);
}

export async function getPayment(conn: AsaasConn, id: string): Promise<AsaasPayment> {
  return toPayment(await call<Record<string, unknown>>(conn, "GET", `/payments/${encodeURIComponent(id)}`));
}

export async function deletePayment(conn: AsaasConn, id: string): Promise<void> {
  await call(conn, "DELETE", `/payments/${encodeURIComponent(id)}`);
}

/** Pix copia e cola e QR Code (imagem PNG em base64). null se a conta não tem chave Pix. */
export async function pixQrCode(conn: AsaasConn, id: string): Promise<{ payload: string; image: string | null } | null> {
  try {
    const q = await call<{ payload?: unknown; encodedImage?: unknown }>(conn, "GET", `/payments/${encodeURIComponent(id)}/pixQrCode`);
    if (typeof q.payload !== "string" || !q.payload) return null;
    const image = typeof q.encodedImage === "string" && /^[A-Za-z0-9+/=]{20,400000}$/.test(q.encodedImage) ? q.encodedImage : null;
    return { payload: q.payload.slice(0, 1000), image };
  } catch {
    return null;
  }
}

/** Assinatura mensal (hospedagem, manutenção…): o Asaas gera e avisa a cobrança de cada mês. */
export async function createSubscription(
  conn: AsaasConn,
  input: { customer: string; billingType: BillingType; cents: number; nextDueDate: string; description: string },
): Promise<{ id: string; status: string }> {
  const s = await call<{ id: string; status?: string }>(conn, "POST", "/subscriptions", {
    customer: input.customer,
    billingType: input.billingType,
    value: reais(input.cents),
    nextDueDate: input.nextDueDate,
    cycle: "MONTHLY",
    description: input.description,
    externalReference: "forge",
  });
  return { id: s.id, status: s.status ?? "ACTIVE" };
}

/** Cobranças já geradas por uma assinatura (a 1ª pode levar um instante para aparecer). */
export async function subscriptionPayments(conn: AsaasConn, id: string): Promise<AsaasPayment[]> {
  const list = await call<{ data?: Record<string, unknown>[] }>(conn, "GET", `/subscriptions/${encodeURIComponent(id)}/payments`);
  return (list.data ?? []).map(toPayment).filter((p) => p.id);
}

export async function deleteSubscription(conn: AsaasConn, id: string): Promise<void> {
  await call(conn, "DELETE", `/subscriptions/${encodeURIComponent(id)}`);
}
