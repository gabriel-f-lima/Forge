import { siteConfig } from "@/config/site";
import { AsaasError, asaasConfigured, createCardCheckout, createCustomer, createPixSubscription, firstInvoiceUrl } from "@/integrations/asaas";
import { serviceClient } from "@/lib/supabase/service";
import { getProduct, normalizeDocument } from "./products";

export type Method = "card" | "pix";

const ERRORS: Record<string, string> = {
  not_configured: "Os pagamentos ainda não estão disponíveis. Tente de novo mais tarde.",
  invalid_product: "Escolha um plano ou pacote válido.",
  invalid_method: "Escolha cartão de crédito ou Pix.",
  invalid_name: "Informe o nome completo (ou a razão social).",
  invalid_document: "CPF ou CNPJ inválido. Confira os números.",
  already_active: "Você já tem este plano ativo com renovação. Para trocar, escolha outro plano ou pacote.",
  rate_limited: "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente de novo.",
  payment_failed: "Não foi possível abrir a página de pagamento agora. Tente de novo em instantes.",
};

const fail = (code: keyof typeof ERRORS) => ({ ok: false as const, code, error: ERRORS[code] });

/** Falha técnica com um código curto na tela (sem detalhes internos), para o suporte saber a etapa. */
const broken = (code: string, reason?: string) => ({
  ok: false as const,
  code,
  error: `${ERRORS.payment_failed} (código ${code}${reason ? `: ${reason.replace(/\s+/g, " ").slice(0, 160)}` : ""})`,
});

class DbError extends Error {
  constructor(
    message: string,
    public code = "",
  ) {
    super(message);
  }
}
type DbResult<T> = { data: T; error: { message?: string; code?: string } | null; status?: number };
/** Erro do Supabase com etapa, status HTTP e corpo completo (o portão da API às vezes responde sem `message`). */
const dbError = (step: string, res: DbResult<unknown>) =>
  new DbError(`${step} · HTTP ${res.status ?? "?"} · ${res.error?.message || JSON.stringify(res.error)}`, res.error?.code ?? "");
const db = <T>(step: string, res: DbResult<T>): T => {
  if (res.error) throw dbError(step, res);
  return res.data;
};
/** Qual problema do banco: chave errada, sem permissão (chave publishable) ou funções que não existem. */
function dbCode(e: DbError): string {
  if (/invalid api key|jwt|unauthorized|no api key|legacy api keys/i.test(e.message)) return "BANCO_CHAVE";
  if (e.code === "42501" || /permission denied/i.test(e.message)) return "BANCO_PERMISSAO";
  if (e.code === "PGRST202" || /could not find the function|schema cache/i.test(e.message)) return "BANCO_FUNCOES";
  return "BANCO";
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Cria o pedido e devolve o endereço da página de pagamento do Asaas.
 * Nada é liberado aqui: só o aviso de pagamento confirmado (webhook) libera o acesso.
 */
export async function startCheckout(input: { userId: string; email: string; product: string; method: string; name: string; document: string }) {
  const svc = serviceClient();
  if (!svc || !asaasConfigured()) {
    // só os nomes, nunca os valores
    const missing = ["SUPABASE_URL", "SUPABASE_SECRET_KEY", "ASAAS_API_KEY"].filter((k) => !process.env[k]?.trim());
    console.error("[pagamento] faltam variáveis no Worker:", missing.join(", "));
    return fail("not_configured");
  }
  const product = getProduct(input.product);
  if (!product) return fail("invalid_product");
  if (input.method !== "card" && input.method !== "pix") return fail("invalid_method");
  try {
    let customer = db("billing_customer", await svc.rpc("billing_customer", { p_user: input.userId })) as string | null;
    // nome e CPF/CNPJ só na primeira compra (cadastro do cliente no Asaas)
    if (!customer) {
      const name = input.name.trim().replace(/\s+/g, " ");
      if (name.length < 5 || name.length > 100 || !name.includes(" ")) return fail("invalid_name");
      const document = normalizeDocument(input.document);
      if (!document) return fail("invalid_document");
      customer = await createCustomer({ name, cpfCnpj: document, email: input.email, userId: input.userId });
      db("billing_set_customer", await svc.rpc("billing_set_customer", { p_user: input.userId, p_customer: customer }));
    }

    const created = await svc.rpc("billing_order_create", {
      p_user: input.userId,
      p_product: product.id,
      p_method: input.method,
      p_first: product.firstCents,
      p_monthly: product.monthlyCents,
    });
    if (created.error) {
      if (/already_active/.test(created.error.message ?? "")) return fail("already_active");
      if (/rate_limited/.test(created.error.message ?? "")) return fail("rate_limited");
      throw dbError("billing_order_create", created);
    }
    const order = created.data as string;
    const base = siteConfig.url.replace(/\/$/, "");

    if (input.method === "pix") {
      const subscription = await createPixSubscription({ customer, cents: product.firstCents, description: product.name, reference: order });
      db("billing_order_link", await svc.rpc("billing_order_link", { p_order: order, p_checkout: null, p_subscription: subscription }));
      // a 1ª cobrança pode levar um instante para aparecer
      let url = await firstInvoiceUrl(subscription);
      if (!url) {
        await sleep(1500);
        url = await firstInvoiceUrl(subscription);
      }
      if (!url) console.error("[pagamento] assinatura Pix sem fatura", subscription);
      return url ? { ok: true as const, url } : broken("FATURA");
    }

    const back = `${base}/assinar?produto=${product.id}&voltou=1`;
    const checkout = await createCardCheckout({
      customer,
      cents: product.firstCents,
      name: product.name,
      reference: order,
      urls: { success: `${base}/conta?pagamento=ok`, cancel: back, expired: back },
    });
    db("billing_order_link", await svc.rpc("billing_order_link", { p_order: order, p_checkout: checkout.id, p_subscription: null }));
    if (!checkout.link) console.error("[pagamento] checkout sem link", checkout.id);
    return checkout.link ? { ok: true as const, url: checkout.link } : broken("CHECKOUT");
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e);
    console.error("[pagamento] checkout", e instanceof DbError ? "banco:" : "", detail.slice(0, 300));
    if (e instanceof DbError) return broken(dbCode(e), e.message);
    if (e instanceof AsaasError) {
      if (e.status === 401 || e.status === 403) return broken("ASAAS_CHAVE");
      if (e.status === 0) return broken("ASAAS_FORA");
      // recusa de validação do Asaas (ex.: dado do cliente, chave Pix): a explicação dele ajuda a pessoa
      if (e.status >= 400 && e.status < 500) return { ok: false as const, code: "ASAAS_RECUSOU", error: `O Asaas recusou: ${e.message.slice(0, 200)}` };
      return broken("ASAAS");
    }
    return broken("INTERNO");
  }
}
