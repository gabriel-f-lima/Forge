import { acceptImage, IMAGE_LIMITS } from "@/features/sites/image-bytes";
import { BUCKET, siteError, sitesContext } from "@/features/sites/server";
import { json, sameOrigin, UUID } from "@/lib/http/same-origin";

/**
 * Upload de imagem do computador. O navegador já reduz (até 2048 px), converte
 * e remove metadados (localização etc.); aqui conferimos de novo: tipo pelos
 * bytes, tamanho e dimensões. O caminho é reservado no banco (cota e limite diário).
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return json(403, { error: "Origem não permitida." });
  const { id } = await params;
  if (!UUID.test(id)) return json(404, { error: "Site não encontrado." });
  if (Number(request.headers.get("content-length") ?? 0) > IMAGE_LIMITS.upload + 64_000) {
    return json(413, { error: "Imagem grande demais (máximo de 2 MB)." });
  }

  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("file");
  } catch {
    return json(400, { error: "Pedido inválido." });
  }
  if (!(file instanceof File)) return json(400, { error: "Escolha uma imagem." });
  if (file.size > IMAGE_LIMITS.upload) return json(413, { error: "Imagem grande demais (máximo de 2 MB)." });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const info = acceptImage(bytes);
  if (!info) return json(415, { error: "Formato não aceito. Use JPG, PNG ou WebP de até 4096 px." });

  const ctx = await sitesContext();
  if (!ctx) return json(401, { error: "Sua sessão expirou. Entre de novo." });
  const { data: reserved, error } = await ctx.supabase.rpc("reserve_site_image", { sid: id, image_source: "upload", image_ext: info.ext });
  if (error) return json(error.message.includes("rate_limited") ? 429 : 400, { error: siteError(error.message) });

  const path = String(reserved.path);
  const { error: upError } = await ctx.supabase.storage
    .from(BUCKET)
    .upload(path, bytes, { contentType: info.mime, upsert: false, cacheControl: "31536000" });
  if (upError) {
    console.error("[sites] upload falhou:", upError.message);
    await ctx.supabase.rpc("release_site_image", { image_path: path });
    return json(500, { error: "Não foi possível enviar a imagem. Tente de novo." });
  }
  return json(200, { path });
}
