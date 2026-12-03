/**
 * Asaas (só no servidor; chave ASAAS_API_KEY). Nunca recebemos dados de cartão: o cliente
 * paga na página do próprio Asaas (checkout recorrente no cartão, fatura no Pix).
 * Ambiente: vem da própria chave ($aact_prod_ = produção, $aact_hmlg_ = sandbox). Chave sem
 * esse prefixo: ASAAS_ENV=production usa a produção; qualquer outro valor, o sandbox.
 */
const PRODUCTION = "https://api.asaas.com/v3";
const SANDBOX = "https://api-sandbox.asaas.com/v3";

const key = () => process.env.ASAAS_API_KEY?.trim() || null;
export const asaasConfigured = () => Boolean(key());

function base(): string {
  // servidor simulado dos testes locais (nunca um endereço externo)
  const local = process.env.ASAAS_BASE_URL?.trim();
  if (local && /^http:\/\/127\.0\.0\.1:\d+\/v3$/.test(local)) return local;
  // a chave só funciona no ambiente dela: o prefixo decide (evita chave e endereço trocados)
  const k = key() ?? "";
  if (k.startsWith("$aact_prod_")) return PRODUCTION;
  if (k.startsWith("$aact_hmlg_")) return SANDBOX;
  return process.env.ASAAS_ENV?.trim() === "production" ? PRODUCTION : SANDBOX;
}

/** Ambiente em uso (o painel admin mostra). */
export const asaasEnvironment = (): "production" | "sandbox" => (base() === PRODUCTION ? "production" : "sandbox");

export class AsaasError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function call<T>(method: "GET" | "POST" | "PUT" | "DELETE", path: string, body?: unknown): Promise<T> {
  const k = key();
  if (!k) throw new AsaasError(0, "asaas_not_configured");
  let res: Response;
  try {
    res = await fetch(base() + path, {
      method,
      headers: { access_token: k, "User-Agent": "FORGE/1.0 (forgebuild.com.br)", "Content-Type": "application/json", Accept: "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
  } catch (e) {
    console.error("[asaas] sem resposta", method, path, e instanceof Error ? e.message.slice(0, 200) : "");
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
    console.error("[asaas]", method, path, res.status, detail);
    throw new AsaasError(res.status, String(detail));
  }
  return data as T;
}

/** Teste da chave (lista 1 cliente, sem efeito nenhum). */
export async function pingAsaas(): Promise<void> {
  await call("GET", "/customers?limit=1");
}

/** Quantas chaves Pix ativas a conta tem (sem chave, a fatura não oferece Pix). */
export async function activePixKeys(): Promise<number> {
  const list = await call<{ data?: { status?: string }[] }>("GET", "/pix/addressKeys?limit=20");
  return (list.data ?? []).filter((k) => k.status === "ACTIVE").length;
}

/** Data de hoje em São Paulo (AAAA-MM-DD), para o vencimento da 1ª cobrança. */
export function todaySaoPaulo(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

const reais = (cents: number) => Math.round(cents) / 100;

/** Dados que o checkout de cartão do Asaas exige no cadastro do cliente. */
export interface CardHolderData {
  phone: string;
  postalCode: string;
  addressNumber: string;
  complement?: string;
  address?: string;
  province?: string;
}

const cardFields = (d: CardHolderData) => ({
  phone: d.phone,
  mobilePhone: d.phone,
  postalCode: d.postalCode,
  addressNumber: d.addressNumber,
  ...(d.complement ? { complement: d.complement } : {}),
  ...(d.address ? { address: d.address } : {}),
  ...(d.province ? { province: d.province } : {}),
});

export async function createCustomer(input: { name: string; cpfCnpj: string; email: string; userId: string; card?: CardHolderData | null }): Promise<string> {
  const c = await call<{ id: string }>("POST", "/customers", {
    name: input.name,
    cpfCnpj: input.cpfCnpj,
    email: input.email,
    externalReference: input.userId,
    ...(input.card ? cardFields(input.card) : {}),
  });
  return c.id;
}

/** Completa o cadastro para o cartão (celular e endereço). Só manda o que muda. */
export async function updateCustomerForCard(customer: string, data: CardHolderData): Promise<void> {
  await call("PUT", `/customers/${encodeURIComponent(customer)}`, cardFields(data));
}

/** Pix: assinatura mensal; o Asaas gera e avisa a cobrança de cada mês. */
export async function createPixSubscription(input: { customer: string; cents: number; description: string; reference: string }): Promise<string> {
  const s = await call<{ id: string }>("POST", "/subscriptions", {
    customer: input.customer,
    billingType: "PIX",
    value: reais(input.cents),
    nextDueDate: todaySaoPaulo(),
    cycle: "MONTHLY",
    description: input.description,
    externalReference: input.reference,
  });
  return s.id;
}

/** Endereço da fatura da 1ª cobrança de uma assinatura (página de pagamento do Asaas). */
export async function firstInvoiceUrl(subscription: string): Promise<string | null> {
  const list = await call<{ data?: { invoiceUrl?: string }[] }>("GET", `/subscriptions/${encodeURIComponent(subscription)}/payments`);
  const url = list.data?.[0]?.invoiceUrl;
  return typeof url === "string" && url.startsWith("https://") ? url : null;
}

/** Cartão: checkout recorrente; o cliente digita o cartão no Asaas, que cria a assinatura. */
export async function createCardCheckout(input: {
  customer: string;
  cents: number;
  name: string;
  reference: string;
  urls: { success: string; cancel: string; expired: string };
}): Promise<{ id: string; link: string | null }> {
  const c = await call<{ id: string; link?: string }>("POST", "/checkouts", {
    billingTypes: ["CREDIT_CARD"],
    chargeTypes: ["RECURRENT"],
    minutesToExpire: 60,
    customer: input.customer,
    externalReference: input.reference,
    callback: { successUrl: input.urls.success, cancelUrl: input.urls.cancel, expiredUrl: input.urls.expired },
    items: [{ name: input.name, quantity: 1, value: reais(input.cents) }],
    subscription: { cycle: "MONTHLY", nextDueDate: todaySaoPaulo() },
  });
  // a resposta traz `link`; sem ele, o endereço documentado de produção
  const link =
    typeof c.link === "string" && c.link.startsWith("https://")
      ? c.link
      : base() === PRODUCTION
        ? `https://asaas.com/checkoutSession/show?id=${encodeURIComponent(c.id)}`
        : null;
  return { id: c.id, link };
}

/** Novo valor para as próximas cobranças (e as pendentes) de uma assinatura. */
export async function setSubscriptionValue(subscription: string, cents: number): Promise<void> {
  await call("PUT", `/subscriptions/${encodeURIComponent(subscription)}`, { value: reais(cents), updatePendingPayments: true });
}

/** Encerra a renovação (o Asaas remove as cobranças pendentes e avisa SUBSCRIPTION_DELETED). */
export async function deleteSubscription(subscription: string): Promise<void> {
  await call("DELETE", `/subscriptions/${encodeURIComponent(subscription)}`);
}

/** Estorno total de um pagamento (arrependimento). Cartão volta na fatura; Pix, para quem pagou. */
export async function refundPayment(payment: string): Promise<void> {
  await call("POST", `/payments/${encodeURIComponent(payment)}/refund`, {});
}

export interface AsaasPaymentInfo {
  id: string;
  status: string;
  invoiceUrl?: string | null;
  transactionReceiptUrl?: string | null;
}

/** Situação e links (fatura e comprovante) de um pagamento da FORGE. */
export async function getPayment(payment: string): Promise<AsaasPaymentInfo> {
  return call<AsaasPaymentInfo>("GET", `/payments/${encodeURIComponent(payment)}`);
}
