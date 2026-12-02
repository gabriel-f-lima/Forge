import type { SupabaseClient } from "@supabase/supabase-js";
import { sendPush, type PushDevice } from "@/lib/push/webpush";

/**
 * Entrega os avisos pendentes de uma conexão (venda paga) nos aparelhos da pessoa.
 * Quem chama prova a conexão com o token do webhook; o banco só devolve aparelhos se
 * houver aviso pendente. Aparelho que não existe mais é esquecido. Nunca lança erro.
 */
export async function deliverPush(db: Pick<SupabaseClient, "rpc">, connection: string, token: string): Promise<number> {
  try {
    const { data } = await db.rpc("push_claim", { p_conn: connection, p_token: token });
    const claim = data as { messages: { title: string; body: string }[]; devices: PushDevice[] } | null;
    if (!claim?.devices?.length || !claim.messages?.length) return 0;
    // várias vendas de uma vez viram um aviso só
    const message =
      claim.messages.length === 1
        ? { ...claim.messages[0], url: "/cobrancas" }
        : { title: `${claim.messages.length} pagamentos recebidos`, body: claim.messages.map((m) => m.body.split(" · ")[0]).join(" + ").slice(0, 200), url: "/cobrancas" };
    let sent = 0;
    await Promise.all(
      claim.devices.slice(0, 10).map(async (device) => {
        const r = await sendPush(device, message);
        if (r === "ok") sent++;
        if (r === "gone") await db.rpc("push_forget", { p_conn: connection, p_token: token, p_endpoint: device.endpoint });
      }),
    );
    return sent;
  } catch (e) {
    console.error("[cobrancas] aviso no celular falhou:", e instanceof Error ? e.message.slice(0, 120) : e);
    return 0;
  }
}
