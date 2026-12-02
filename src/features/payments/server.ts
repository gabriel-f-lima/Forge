import { siteConfig } from "@/config/site";
import { AsaasError, type AsaasConn } from "@/integrations/asaas-user";
import { open } from "@/lib/crypto/secret-box";
import { createClient } from "@/lib/supabase/server";
import type { PayOverview, PaySummary } from "./types";

type Db = NonNullable<Awaited<ReturnType<typeof createClient>>>;

/** Contextos da cifra: presos à pessoa (cifra copiada para outra conta não abre). */
export const keyContext = (userId: string) => `asaas-key:${userId}`;
export const tokenContext = (userId: string) => `asaas-webhook:${userId}`;

/** Endereço do webhook de uma conexão (cada pessoa tem o seu). */
export const webhookUrl = (connectionId: string) => `${siteConfig.url.replace(/\/$/, "")}/api/webhooks/cobrancas/${connectionId}`;

export async function getPayOverview(): Promise<PayOverview | null> {
  const supabase = await createClient();
  const res = await supabase?.rpc("pay_overview");
  return res && !res.error && res.data ? (res.data as PayOverview) : null;
}

export async function getPaySummary(): Promise<PaySummary | null> {
  const supabase = await createClient();
  const res = await supabase?.rpc("pay_summary");
  return res && !res.error && res.data ? (res.data as PaySummary) : null;
}

export interface OpenConnection {
  id: string;
  conn: AsaasConn;
  webhookId: string | null;
  token: string | null;
}

/** Abre a chave da própria pessoa (só aqui no servidor). null: não conectado ou cifra inválida. */
export async function openConnection(db: Db, userId: string): Promise<OpenConnection | null> {
  const { data, error } = await db.rpc("pay_secret");
  if (error || !data) return null;
  const s = data as { id: string; key_cipher: string | null; webhook_cipher: string; webhook_id: string | null; environment: AsaasConn["env"] };
  if (!s.key_cipher) return null; // modo só acompanhar: não há chave
  const key = await open(s.key_cipher, keyContext(userId));
  if (!key) {
    console.error("[cobrancas] chave não abriu (INTEGRATIONS_SECRET mudou?)");
    return null;
  }
  return { id: s.id, conn: { key, env: s.environment }, webhookId: s.webhook_id, token: await open(s.webhook_cipher, tokenContext(userId)) };
}

/** Endereço e token do webhook (também no modo só acompanhar, que não tem chave). */
export async function openWebhookToken(db: Db, userId: string): Promise<{ id: string; token: string } | null> {
  const { data, error } = await db.rpc("pay_secret");
  if (error || !data) return null;
  const s = data as { id: string; webhook_cipher: string };
  const token = await open(s.webhook_cipher, tokenContext(userId));
  return token ? { id: s.id, token } : null;
}

/** Erro do Asaas em português para a pessoa (é a conta dela: dá para mostrar o motivo). */
export function asaasMessage(e: unknown): string {
  if (e instanceof AsaasError) {
    if (e.status === 0) return "O Asaas não respondeu agora. Tente de novo em instantes.";
    if (e.status === 401)
      return "O Asaas recusou a chave. Ela pode ter sido apagada, desabilitada (chaves sem uso por 3 meses são desligadas) ou copiada pela metade. Gere outra em Integrações › Chaves de API e conecte de novo.";
    if (e.status === 403) return "Essa chave não tem permissão para isso no Asaas. Confira a chave em Integrações › Chaves de API.";
    if (e.status === 404) return "O Asaas não encontrou esse item (talvez já tenha sido apagado lá).";
    if (e.status >= 400 && e.status < 500 && e.message && e.message !== "asaas_unreachable") return `O Asaas recusou: ${e.message}`;
    return "O Asaas teve um problema agora. Tente de novo em instantes.";
  }
  return "Não foi possível falar com o Asaas agora. Tente de novo.";
}
