import { parseSiteDoc } from "@/features/sites/doc";
import { siteError, sitesContext } from "@/features/sites/server";
import { json, sameOrigin, UUID } from "@/lib/http/same-origin";

const MAX_BYTES = 300_000;

/** Salva o rascunho (autosave do editor) com controle de revisão. */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return json(403, { error: "Origem não permitida." });
  const { id } = await params;
  if (!UUID.test(id)) return json(404, { error: "Site não encontrado." });
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES) return json(413, { error: "O site ficou grande demais para salvar." });

  const raw = await request.text();
  if (raw.length > MAX_BYTES) return json(413, { error: "O site ficou grande demais para salvar." });
  let body: { doc?: unknown; revision?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { error: "Pedido inválido." });
  }
  const doc = parseSiteDoc(body?.doc);
  if (!doc || !Number.isInteger(body.revision)) return json(400, { error: "Pedido inválido." });

  const ctx = await sitesContext();
  if (!ctx) return json(401, { error: "Sua sessão expirou. Entre de novo." });
  const { data, error } = await ctx.supabase.rpc("save_site_doc", { sid: id, new_doc: doc, expected_revision: body.revision });
  if (error) return json(error.message.includes("rate_limited") ? 429 : 400, { error: siteError(error.message) });
  if (data?.conflict) return json(409, { error: "Outra pessoa alterou o site.", revision: data.revision });
  return json(200, { revision: data.revision });
}
