import { siteConfig } from "@/config/site";
import { asaasConfigured, createCardCheckout, createCustomer, createPixSubscription, firstInvoiceUrl } from "@/integrations/asaas";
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
    const known = await svc.rpc("billing_customer", { p_user: input.userId });
    if (known.error) throw known.error;
    let customer = known.data as string | null;
    // nome e CPF/CNPJ só na primeira compra (cadastro do cliente no Asaas)
    if (!customer) {
      const name = input.name.trim().replace(/\s+/g, " ");
      if (name.length < 5 || name.length > 100 || !name.includes(" ")) return fail("invalid_name");
      const document = normalizeDocument(input.document);
      if (!document) return fail("invalid_document");
      customer = await createCustomer({ name, cpfCnpj: document, email: input.email, userId: input.userId });
      const saved = await svc.rpc("billing_set_customer", { p_user: input.userId, p_customer: customer });
      if (saved.error) throw saved.error;
    }

    const created = await svc.rpc("billing_order_create", {
      p_user: input.userId,
      p_product: product.id,
      p_method: input.method,
      p_first: product.firstCents,
      p_monthly: product.monthlyCents,
    });
    if (created.error) {
      if (/already_active/.test(created.error.message)) return fail("already_active");
      if (/rate_limited/.test(created.error.message)) return fail("rate_limited");
      throw created.error;
    }
    const order = created.data as string;
    const base = siteConfig.url.replace(/\/$/, "");

    if (input.method === "pix") {
      const subscription = await createPixSubscription({ customer, cents: product.firstCents, description: product.name, reference: order });
      const linked = await svc.rpc("billing_order_link", { p_order: order, p_checkout: null, p_subscription: subscription });
      if (linked.error) throw linked.error;
      // a 1ª cobrança pode levar um instante para aparecer
      let url = await firstInvoiceUrl(subscription);
      if (!url) {
        await sleep(1500);
        url = await firstInvoiceUrl(subscription);
      }
      return url ? { ok: true as const, url } : fail("payment_failed");
    }

    const back = `${base}/assinar?produto=${product.id}&voltou=1`;
    const checkout = await createCardCheckout({
      customer,
      cents: product.firstCents,
      name: product.name,
      reference: order,
      urls: { success: `${base}/conta?pagamento=ok`, cancel: back, expired: back },
    });
    const linked = await svc.rpc("billing_order_link", { p_order: order, p_checkout: checkout.id, p_subscription: null });
    if (linked.error) throw linked.error;
    return checkout.link ? { ok: true as const, url: checkout.link } : fail("payment_failed");
  } catch (e) {
    const detail = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : String(e);
    console.error("[pagamento] checkout", detail.slice(0, 300));
    return fail("payment_failed");
  }
}
