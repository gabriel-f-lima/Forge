import { siteConfig } from "@/config/site";
import {
  AsaasError,
  asaasConfigured,
  type CardHolderData,
  createCardCheckout,
  createCustomer,
  createPixSubscription,
  firstInvoiceUrl,
  updateCustomerForCard,
} from "@/integrations/asaas";
import { lookupCep } from "@/integrations/viacep";
import { billingDb } from "@/lib/supabase/billing";
import { getProduct, normalizeBrPhone, normalizeDocument } from "./products";

export type Method = "card" | "pix";

const ERRORS: Record<string, string> = {
  not_configured: "Os pagamentos ainda não estão disponíveis. Tente de novo mais tarde.",
  invalid_product: "Escolha um plano ou pacote válido.",
  invalid_method: "Escolha cartão de crédito ou Pix.",
  invalid_name: "Informe o nome completo (ou a razão social).",
  invalid_document: "CPF ou CNPJ inválido. Confira os números.",
  invalid_phone: "Informe o celular com DDD (o Asaas pede para pagar no cartão).",
  invalid_cep: "CEP não encontrado. Confira os 8 números.",
  invalid_number: "Informe o número do endereço (ou S/N).",
  needs_street: "Informe a rua e o bairro do endereço.",
  address_refused: "O Asaas não aceitou o endereço ou o celular. Confira os dados, informe a rua e o bairro e tente de novo.",
  already_active: "Você já tem este plano ativo com renovação. Para trocar, escolha outro plano ou pacote.",
  rate_limited: "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente de novo.",
  payment_failed: "Não foi possível abrir a página de pagamento agora. Tente de novo em instantes.",
};

const fail = (code: keyof typeof ERRORS) => ({ ok: false as const, code, error: ERRORS[code] });

/**
 * Falha técnica: o cliente vê só a mensagem amigável; a etapa (código) vai na resposta e o
 * detalhe fica no log do servidor. O diagnóstico completo está no quadro de pagamentos do /admin.
 */
const broken = (code: string) => ({ ok: false as const, code, error: ERRORS.payment_failed });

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
  if (/billing_forbidden/.test(e.message)) return "BANCO_SEGREDO";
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
export interface CheckoutInput {
  userId: string;
  email: string;
  product: string;
  method: string;
  name: string;
  document: string;
  /** Só no cartão, na 1ª vez: o checkout de cartão do Asaas exige celular e endereço no cadastro. */
  phone: string;
  cep: string;
  number: string;
  complement: string;
  street: string;
  district: string;
}

const clean = (v: string, max: number) => v.trim().replace(/\s+/g, " ").slice(0, max);

/** Celular e endereço para o cadastro do cliente no Asaas. Rua e bairro vêm do CEP (ou da pessoa). */
async function cardHolder(input: CheckoutInput): Promise<{ ok: true; data: CardHolderData } | { ok: false; code: keyof typeof ERRORS }> {
  const phone = normalizeBrPhone(input.phone);
  if (!phone) return { ok: false, code: "invalid_phone" };
  const cep = input.cep.replace(/\D/g, "");
  if (cep.length !== 8) return { ok: false, code: "invalid_cep" };
  const number = clean(input.number, 10);
  if (!number || !/^[0-9A-Za-z/ -]+$/.test(number)) return { ok: false, code: "invalid_number" };
  const found = await lookupCep(cep);
  if (found.status === "not_found") return { ok: false, code: "invalid_cep" };
  const street = clean(input.street, 120) || (found.status === "ok" ? found.street : "");
  const district = clean(input.district, 80) || (found.status === "ok" ? found.district : "");
  // CEP geral da cidade (sem rua): a pessoa informa rua e bairro
  if (found.status === "ok" && (!street || !district)) return { ok: false, code: "needs_street" };
  return {
    ok: true,
    data: { phone, postalCode: cep, addressNumber: number, complement: clean(input.complement, 60) || undefined, address: street || undefined, province: district || undefined },
  };
}

export async function startCheckout(input: CheckoutInput) {
  const bill = billingDb();
  if (!bill || !asaasConfigured()) {
    // só os nomes, nunca os valores
    const missing = ["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "BILLING_DB_SECRET", "ASAAS_API_KEY"].filter((k) => !process.env[k]?.trim());
    console.error("[pagamento] faltam variáveis no Worker:", missing.join(", "));
    return fail("not_configured");
  }
  const product = getProduct(input.product);
  if (!product) return fail("invalid_product");
  if (input.method !== "card" && input.method !== "pix") return fail("invalid_method");
  try {
    const info = db("customer_full", await bill<{ id: string; card_ready: boolean } | null>("customer_full", { user: input.userId }));
    let customer = info?.id ?? null;
    // cartão pela 1ª vez: celular e endereço (depois disso, não pede de novo)
    let holder: CardHolderData | null = null;
    if (input.method === "card" && !info?.card_ready) {
      const h = await cardHolder(input);
      if (!h.ok) return fail(h.code);
      holder = h.data;
    }
    // nome e CPF/CNPJ só na primeira compra (cadastro do cliente no Asaas)
    if (!customer) {
      const name = clean(input.name, 200);
      if (name.length < 5 || name.length > 100 || !name.includes(" ")) return fail("invalid_name");
      const document = normalizeDocument(input.document);
      if (!document) return fail("invalid_document");
      customer = await createCustomer({ name, cpfCnpj: document, email: input.email, userId: input.userId, card: holder });
      db("set_customer", await bill("set_customer", { user: input.userId, customer }));
    } else if (holder) {
      await updateCustomerForCard(customer, holder);
    }

    const created = await bill<string>("order_create", {
      user: input.userId,
      product: product.id,
      method: input.method,
      first: product.firstCents,
      monthly: product.monthlyCents,
    });
    if (created.error) {
      if (/already_active/.test(created.error.message ?? "")) return fail("already_active");
      if (/rate_limited/.test(created.error.message ?? "")) return fail("rate_limited");
      throw dbError("order_create", created);
    }
    const order = created.data as string;
    const base = siteConfig.url.replace(/\/$/, "");

    if (input.method === "pix") {
      const subscription = await createPixSubscription({ customer, cents: product.firstCents, description: product.name, reference: order });
      db("order_link", await bill("order_link", { order, checkout: null, subscription }));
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
      urls: { success: `${base}/configuracoes/plano?pagamento=ok`, cancel: back, expired: back },
    });
    db("order_link", await bill("order_link", { order, checkout: checkout.id, subscription: null }));
    // o Asaas aceitou o cadastro: nas próximas compras no cartão, não pede de novo
    if (holder) db("card_ready", await bill("card_ready", { user: input.userId }));
    if (!checkout.link) console.error("[pagamento] checkout sem link", checkout.id);
    return checkout.link ? { ok: true as const, url: checkout.link } : broken("CHECKOUT");
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e);
    console.error("[pagamento] checkout", e instanceof DbError ? "banco:" : "", detail.slice(0, 300));
    if (e instanceof DbError) return broken(dbCode(e));
    if (e instanceof AsaasError) {
      if (e.status === 401 || e.status === 403) return broken("ASAAS_CHAVE");
      if (e.status === 0) return broken("ASAAS_FORA");
      // recusa por cadastro (celular/endereço) no cartão: a pessoa confere e informa rua e bairro
      if (e.status === 400 && input.method === "card" && /address|endere|postal|cep|province|bairro|phone|telefone|n[uú]mero|number/i.test(e.message))
        return { ok: false as const, code: "needs_street", error: ERRORS.address_refused };
      if (e.status >= 400 && e.status < 500) return broken("ASAAS_RECUSOU");
      return broken("ASAAS");
    }
    return broken("INTERNO");
  }
}
