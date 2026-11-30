"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/auth";
import { routes } from "@/config/site";
import { AsaasError, deleteSubscription } from "@/integrations/asaas";
import { UUID } from "@/lib/http/same-origin";
import { serviceClient } from "@/lib/supabase/service";

/** Cancela a renovação no Asaas. O acesso continua até o fim do período já pago. */
export async function cancelRenewalAction(orderId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Entre na sua conta de novo." };
  if (typeof orderId !== "string" || !UUID.test(orderId)) return { ok: false, error: "Assinatura não encontrada." };
  const svc = serviceClient();
  if (!svc) return { ok: false, error: "Indisponível agora. Tente de novo mais tarde." };
  const { data, error } = await svc.rpc("billing_order_subscription", { p_user: session.user.id, p_order: orderId });
  const subscription = typeof data === "string" ? data : null;
  if (error || !subscription) return { ok: false, error: "Assinatura não encontrada." };
  try {
    await deleteSubscription(subscription);
  } catch (e) {
    if (!(e instanceof AsaasError && e.status === 404)) return { ok: false, error: "Não foi possível cancelar agora. Tente de novo em instantes." };
  }
  await svc.rpc("billing_subscription_ended", { p_subscription: subscription });
  revalidatePath(routes.account);
  return { ok: true };
}
