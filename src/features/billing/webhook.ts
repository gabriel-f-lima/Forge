import { AsaasError, deleteSubscription, setSubscriptionValue } from "@/integrations/asaas";
import type { BillingDb } from "@/lib/supabase/billing";

type Obj = Record<string, unknown>;

const str = (v: unknown) => (typeof v === "string" && v.length > 0 && v.length <= 100 ? v : null);
const cents = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.round(v * 100) : null);

async function rpc<T>(bill: BillingDb, action: string, args: Obj): Promise<T> {
  const { data, error, status } = await bill<T>(action, args);
  if (error) throw new Error(`${action} · HTTP ${status} · ${error.message || JSON.stringify(error)}`);
  return data as T;
}

/** Cancela no Asaas sem derrubar o aviso (já removida = tudo certo). */
async function stopRenewal(subscription: string) {
  try {
    await deleteSubscription(subscription);
  } catch (e) {
    if (!(e instanceof AsaasError && e.status === 404)) console.error("[asaas] não cancelou a assinatura", subscription, e instanceof Error ? e.message : e);
  }
}

interface Applied {
  applied: boolean;
  subscription?: string | null;
  previous_subscription?: string | null;
  needs_price_update?: boolean;
  monthly_cents?: number;
}

/** Trata um aviso do Asaas. Idempotente: o mesmo aviso pode chegar mais de uma vez. */
export async function handleAsaasEvent(bill: BillingDb, event: unknown) {
  if (!event || typeof event !== "object") return;
  const e = event as Obj;
  const type = str(e.event);
  const payment = (e.payment ?? null) as Obj | null;
  const subscription = (e.subscription ?? null) as Obj | null;

  if ((type === "PAYMENT_CONFIRMED" || type === "PAYMENT_RECEIVED") && payment) {
    const id = str(payment.id);
    const gross = cents(payment.value);
    if (!id || gross === null) return;
    const net = Math.min(cents(payment.netValue) ?? gross, gross);
    const order = await rpc<{ id: string } | null>(bill, "resolve", {
      subscription: str(payment.subscription),
      customer: str(payment.customer),
      value: gross,
    });
    if (!order) {
      console.error("[asaas] pagamento sem pedido", id);
      return;
    }
    const r = await rpc<Applied>(bill, "apply_payment", {
      order: order.id,
      payment: id,
      gross,
      net,
      paid_at: new Date().toISOString(),
    });
    if (!r.applied) return;
    // desconto só no 1º pagamento: as próximas cobranças passam ao valor cheio
    if (r.needs_price_update && r.subscription && r.monthly_cents) {
      try {
        await setSubscriptionValue(r.subscription, r.monthly_cents);
        await rpc(bill, "price_updated", { order: order.id });
      } catch (err) {
        console.error("[asaas] VALOR NÃO AJUSTADO: assinatura", r.subscription, "continua com o valor do 1º pagamento", err instanceof Error ? err.message : err);
      }
    }
    // troca de plano ou pacote: a assinatura antiga para de cobrar
    if (r.previous_subscription) await stopRenewal(r.previous_subscription);
    return;
  }

  // 1ª cobrança venceu sem pagamento (ex.: Pix aberto e esquecido): encerra a assinatura no Asaas,
  // para não mandar cobrança todo mês. Só pedidos nunca pagos; quem já pagou antes não é afetado.
  if (type === "PAYMENT_OVERDUE" && payment) {
    const subscription = str(payment.subscription);
    if (!subscription) return;
    // sem cliente: só acha pela assinatura (nunca liga a outro pedido)
    const order = await rpc<{ id: string; status: string } | null>(bill, "resolve", { subscription, customer: null, value: 0 });
    if (order?.status === "pending") {
      await stopRenewal(subscription);
      await rpc(bill, "subscription_ended", { subscription });
    }
    return;
  }

  if ((type === "PAYMENT_REFUNDED" || type === "PAYMENT_CHARGEBACK_REQUESTED") && payment) {
    const id = str(payment.id);
    if (!id) return;
    const r = await rpc<{ subscription: string | null } | null>(bill, "refund", {
      payment: id,
      status: type === "PAYMENT_REFUNDED" ? "refunded" : "chargeback",
    });
    if (r?.subscription) await stopRenewal(r.subscription);
    return;
  }

  if (type === "SUBSCRIPTION_CREATED" && subscription) {
    // checkout de cartão: liga a assinatura criada pelo Asaas ao pedido
    const value = cents(subscription.value);
    if (str(subscription.id) && str(subscription.customer) && value !== null) {
      await rpc(bill, "resolve", { subscription: str(subscription.id), customer: str(subscription.customer), value });
    }
    return;
  }

  if ((type === "SUBSCRIPTION_DELETED" || type === "SUBSCRIPTION_INACTIVATED") && subscription) {
    const id = str(subscription.id);
    if (id) await rpc(bill, "subscription_ended", { subscription: id });
  }
}
