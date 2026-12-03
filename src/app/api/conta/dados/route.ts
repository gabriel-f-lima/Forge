import { getSession } from "@/auth";
import { json, sameOrigin } from "@/lib/http/same-origin";
import { createClient } from "@/lib/supabase/server";

/** "Baixar meus dados" (LGPD): um JSON com tudo o que a FORGE guarda da pessoa. Até 3 por hora. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return json(403, { error: "Origem não permitida." });
  const session = await getSession();
  const supabase = session ? await createClient() : null;
  if (!session || !supabase) return json(401, { error: "Entre na sua conta de novo." });
  const { data, error } = await supabase.rpc("my_data_export");
  if (error?.message?.includes("rate_limited")) return json(429, { error: "Você já baixou 3 vezes na última hora. Tente mais tarde." });
  if (error || !data) return json(500, { error: "Não deu para gerar o arquivo agora. Tente de novo." });
  const day = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="forge-meus-dados-${day}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
