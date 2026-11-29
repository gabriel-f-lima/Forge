/**
 * Rotas de API que mudam dados só aceitam chamadas do próprio site.
 * (Server Actions já fazem essa checagem; rotas comuns, não.)
 * O cookie de sessão é SameSite=Lax, então outro site não envia a sessão num
 * POST/PUT — esta é a segunda barreira.
 */
export function sameOrigin(request: Request): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin") return false;
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
