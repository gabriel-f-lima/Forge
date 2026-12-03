"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/auth";
import { routes } from "@/config/site";
import { AsaasError, deleteSubscription } from "@/integrations/asaas";
import { UUID } from "@/lib/http/same-origin";
import { billingDb } from "@/lib/supabase/billing";

/** Cancela a renovação no Asaas. O acesso continua até o fim do período já pago. */
export async function cancelRenewalAction(orderId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Entre na sua conta de novo." };
  if (typeof orderId !== "string" || !UUID.test(orderId)) return { ok: false, error: "Assinatura não encontrada." };
  const bill = billingDb();
  if (!bill) return { ok: false, error: "Indisponível agora. Tente de novo mais tarde." };
  const { data, error } = await bill<string | null>("order_subscription", { user: session.user.id, order: orderId });
  const subscription = typeof data === "string" ? data : null;
  if (error || !subscription) return { ok: false, error: "Assinatura não encontrada." };
  try {
    await deleteSubscription(subscription);
  } catch (e) {
    if (!(e instanceof AsaasError && e.status === 404)) return { ok: false, error: "Não foi possível cancelar agora. Tente de novo em instantes." };
  }
  await bill("subscription_ended", { subscription });
  revalidatePath(routes.accountPlan);
  return { ok: true };
}
