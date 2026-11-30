import { asaasConfigured, asaasEnvironment, AsaasError, pingAsaas } from "@/integrations/asaas";
import { billingDb } from "@/lib/supabase/billing";
import { createClient } from "@/lib/supabase/server";

export interface Check {
  label: string;
  ok: boolean;
  detail: string;
}
export interface BillingHealth {
  checks: Check[];
  connected: boolean;
  canConnect: boolean;
  status: {
    secret_set_at: string | null;
    last_event_type: string | null;
    last_event_at: string | null;
    events_total: number;
    orders_pending: number;
    orders_active: number;
    last_payment_at: string | null;
  } | null;
}

const len = (name: string) => process.env[name]?.trim().length ?? 0;

/** Confere cada peça dos pagamentos, sem mostrar nenhum valor secreto. Só no painel admin. */
export async function getBillingHealth(): Promise<BillingHealth> {
  const checks: Check[] = [];
  const env = asaasEnvironment();

  // chave do Asaas
  if (!asaasConfigured()) {
    checks.push({ label: "Chave do Asaas (ASAAS_API_KEY)", ok: false, detail: "Não cadastrada no Worker." });
  } else {
    try {
      await pingAsaas();
      checks.push({ label: "Chave do Asaas (ASAAS_API_KEY)", ok: true, detail: env === "production" ? "Aceita · PRODUÇÃO (cobra de verdade)" : "Aceita · sandbox (testes)" });
    } catch (e) {
      const status = e instanceof AsaasError ? e.status : 0;
      checks.push({
        label: "Chave do Asaas (ASAAS_API_KEY)",
        ok: false,
        detail: status === 401 || status === 403 ? `Recusada pelo Asaas (${env}). Gere outra chave e cadastre de novo.` : `Asaas não respondeu (${status || "sem conexão"}).`,
      });
    }
  }

  // token do webhook
  const token = len("ASAAS_WEBHOOK_TOKEN");
  checks.push({
    label: "Token do webhook (ASAAS_WEBHOOK_TOKEN)",
    ok: token >= 32,
    detail: token >= 32 ? "Cadastrado." : token ? "Curto demais: precisa de 32 caracteres ou mais (o mesmo do webhook no Asaas)." : "Não cadastrado no Worker.",
  });

  // segredo do servidor e conexão com o banco
  const secret = len("BILLING_DB_SECRET");
  let connected = false;
  if (secret < 32) {
    checks.push({ label: "Segredo dos pagamentos (BILLING_DB_SECRET)", ok: false, detail: secret ? "Curto demais: use 32 caracteres ou mais." : "Não cadastrado no Worker." });
  } else {
    checks.push({ label: "Segredo dos pagamentos (BILLING_DB_SECRET)", ok: true, detail: "Cadastrado." });
    const bill = billingDb();
    const ping = bill ? await bill<string>("ping", {}) : null;
    connected = ping?.data === "ok";
    checks.push({
      label: "Conexão com o banco",
      ok: connected,
      detail: connected
        ? "Conectado."
        : /billing_forbidden/.test(ping?.error?.message ?? "")
          ? "O banco ainda não conhece este segredo. Clique em “Conectar pagamentos ao banco”."
          : /billing_server|function/i.test(ping?.error?.message ?? "")
            ? "Funções de pagamento ausentes: rode as migrações 20261206, 20261207 e 20261208."
            : `Falhou: ${(ping?.error?.message ?? "sem resposta").slice(0, 120)}`,
    });
  }

  const supabase = await createClient();
  const { data } = supabase ? await supabase.rpc("billing_admin_status") : { data: null };
  return { checks, connected, canConnect: secret >= 32, status: (data as BillingHealth["status"]) ?? null };
}
