import { IMAGE_PATH, VIDEO_PATH } from "@/features/sites/doc";
import { storageImageBase } from "@/features/sites/server";

/**
 * Fotos (e vídeos da abertura) dos sites pelo nosso domínio, com cache na borda da Cloudflare (7 dias).
 * Só caminhos do nosso armazenamento (`<dono>/<id>.<ext>`): não é um proxy aberto.
 * Os nomes são únicos e nunca mudam de conteúdo, então o cache é seguro.
 */
const TYPES: Record<string, string> = { webp: "image/webp", png: "image/png", jpg: "image/jpeg", mp4: "video/mp4", webm: "video/webm" };
const CACHE = "public, max-age=604800, immutable";

type EdgeCache = { match: (r: Request) => Promise<Response | undefined>; put: (r: Request, res: Response) => Promise<void> };
const edge = (): EdgeCache | null => (globalThis as unknown as { caches?: { default?: EdgeCache } }).caches?.default ?? null;

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.join("/");
  const base = storageImageBase();
  if (!(IMAGE_PATH.test(path) || VIDEO_PATH.test(path)) || !base) return new Response("Não encontrado", { status: 404 });

  const cache = edge();
  const key = new Request(new URL(`/img/${path}`, request.url).toString());
  const hit = await cache?.match(key);
  if (hit) return hit;

  const upstream = await fetch(base + path, { cache: "no-store" });
  const type = TYPES[path.split(".").pop() ?? ""];
  if (!upstream.ok || !upstream.body) return new Response("Não encontrado", { status: upstream.status === 404 ? 404 : 502, headers: { "Cache-Control": "no-store" } });
  const response = new Response(upstream.body, {
    headers: { "Content-Type": type, "Cache-Control": CACHE, "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'" },
  });
  if (cache) await cache.put(key, response.clone());
  return response;
}
