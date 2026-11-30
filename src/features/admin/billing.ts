import { activePixKeys, asaasConfigured, asaasEnvironment, AsaasError, pingAsaas } from "@/integrations/asaas";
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
const chars = (n: number) => `${n} ${n === 1 ? "caractere" : "caracteres"}`;

/** Formato da chave do Asaas sem revelar nada: só o prefixo público e o tamanho. */
function keyShape(): string {
  const k = process.env.ASAAS_API_KEY?.trim() ?? "";
  const kind = k.startsWith("$aact_prod_") ? "começa com $aact_prod_ (produção)" : k.startsWith("$aact_hmlg_") ? "começa com $aact_hmlg_ (sandbox)" : "não começa com $aact_ (formato não reconhecido: confira se colou a chave inteira, com o $)";
  return `${kind}, ${chars(k.length)}`;
}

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
      // sem chave Pix na conta, a fatura do Asaas não oferece Pix (só boleto)
      try {
        const keys = await activePixKeys();
        checks.push({
          label: "Chave Pix na conta do Asaas",
          ok: keys > 0,
          detail: keys > 0 ? `${keys} ${keys === 1 ? "chave ativa" : "chaves ativas"}.` : "Nenhuma chave ativa: a fatura não oferece Pix. No Asaas, menu Pix → cadastre uma chave (no sandbox, a aleatória serve).",
        });
      } catch {
        checks.push({ label: "Chave Pix na conta do Asaas", ok: false, detail: "Não foi possível conferir. Veja no Asaas, menu Pix, se há uma chave ativa." });
      }
    } catch (e) {
      const status = e instanceof AsaasError ? e.status : 0;
      checks.push({
        label: "Chave do Asaas (ASAAS_API_KEY)",
        ok: false,
        detail:
          status === 0
            ? `Asaas não respondeu (sem conexão). Chave ${keyShape()}.`
            : `Recusada pelo Asaas (${env}, HTTP ${status}: ${(e instanceof Error ? e.message : "").slice(0, 120)}). Chave ${keyShape()}.`,
      });
    }
  }

  // token do webhook
  const token = len("ASAAS_WEBHOOK_TOKEN");
  checks.push({
    label: "Token do webhook (ASAAS_WEBHOOK_TOKEN)",
    ok: token >= 32,
    detail: token >= 32 ? `Cadastrado (${chars(token)}).` : token ? `Curto demais: tem ${chars(token)}, precisa de 32 ou mais (o mesmo token do webhook no Asaas).` : "Não cadastrado no Worker.",
  });

  // segredo do servidor e conexão com o banco
  const secret = len("BILLING_DB_SECRET");
  let connected = false;
  if (secret < 32) {
    checks.push({ label: "Segredo dos pagamentos (BILLING_DB_SECRET)", ok: false, detail: secret ? `Curto demais: tem ${chars(secret)}, use 32 ou mais.` : "Não cadastrado no Worker." });
  } else {
    checks.push({ label: "Segredo dos pagamentos (BILLING_DB_SECRET)", ok: true, detail: `Cadastrado (${chars(secret)}).` });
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
