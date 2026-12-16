/**
 * fal.ai (só no servidor; chave FAL_KEY): a IA anima a foto da abertura.
 *
 * Fila da fal: o pedido entra e a gente consulta depois (o vídeo leva de 2 a 5 minutos, mais do que
 * uma requisição do Worker aguenta). Só ids de pedido passam pelo banco: os endereços da fila são
 * montados aqui, então nada que venha do navegador recebe a chave.
 *
 * - Kling 2.5 Turbo Pro (imagem → vídeo, 5 s, 1080p): US$ 0,35 por vídeo.
 * - Escala de vídeo (ffmpeg, 720p): US$ 0,001 por segundo de máquina. Só quando o navegador do
 *   editor não consegue deixar o vídeo leve sozinho.
 */
const key = () => process.env.FAL_KEY?.trim() || null;
export const falConfigured = () => Boolean(key());
const queue = () => (process.env.FAL_QUEUE_URL?.trim() || "https://queue.fal.run").replace(/\/+$/, "");

export const FAL_ANIMATE = "fal-ai/kling-video/v2.5-turbo/pro/image-to-video";
export const FAL_SCALE = "fal-ai/workflow-utilities/scale-video";
/** Pedidos da fila são consultados pelo app (os 2 primeiros pedaços do modelo). */
const app = (model: string) => model.split("/").slice(0, 2).join("/");
const REQUEST_ID = /^[0-9a-f-]{36}$/;

/** Câmera lenta e contínua, sem cortes: o vídeo precisa andar bem com a rolagem nos dois sentidos. */
export const ANIMATE_PROMPT =
  "Slow, smooth cinematic camera push-in toward the main subject, steady camera, one continuous shot. Gentle natural motion only: soft light shifts, steam, leaves, fabric or hair moving slightly. Keep every person, object, color and the whole scene exactly as in the photo. Photorealistic.";
export const ANIMATE_NEGATIVE =
  "camera cut, scene change, zoom burst, fast motion, shaky camera, morphing, warping, distorted hands, distorted faces, extra limbs, new objects appearing, text, letters, logo, watermark, subtitles, flicker";

async function call(url: string, init?: RequestInit): Promise<Response> {
  const apiKey = key();
  if (!apiKey) throw new Error("video_not_configured");
  return fetch(url, {
    ...init,
    headers: { Authorization: `Key ${apiKey}`, "Content-Type": "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(30_000),
  });
}

/** Coloca um pedido na fila e devolve o id dele. */
export async function falSubmit(model: string, input: Record<string, unknown>): Promise<string> {
  const res = await call(`${queue()}/${model}`, { method: "POST", body: JSON.stringify(input) });
  if (!res.ok) throw new Error(`fal_${res.status}`);
  const id = String((await res.json())?.request_id ?? "");
  if (!REQUEST_ID.test(id)) throw new Error("fal_request");
  return id;
}

export type FalStatus = "waiting" | "done";

/** Andamento do pedido: "waiting" (na fila ou gerando) ou "done" (terminou, com ou sem erro). */
export async function falStatus(model: string, requestId: string): Promise<FalStatus> {
  if (!REQUEST_ID.test(requestId)) throw new Error("fal_request");
  const res = await call(`${queue()}/${app(model)}/requests/${requestId}/status`);
  if (res.status === 202 || res.ok) {
    const status = String((await res.json().catch(() => ({})))?.status ?? "");
    return status === "COMPLETED" ? "done" : "waiting";
  }
  throw new Error(`fal_${res.status}`);
}

/** Endereço do vídeo pronto (só https nos domínios da fal). Erro se a geração falhou. */
export async function falVideoUrl(model: string, requestId: string): Promise<string> {
  if (!REQUEST_ID.test(requestId)) throw new Error("fal_request");
  const res = await call(`${queue()}/${app(model)}/requests/${requestId}`);
  if (!res.ok) throw new Error(`fal_failed_${res.status}`);
  const url = String((await res.json())?.video?.url ?? "");
  if (!isFalMedia(url)) throw new Error("fal_failed_output");
  return url;
}

/** Arquivos gerados pela fal (o editor baixa direto de lá). Em teste, o endereço do servidor falso. */
export function isFalMedia(url: string): boolean {
  try {
    const u = new URL(url);
    const test = process.env.FAL_QUEUE_URL ? new URL(process.env.FAL_QUEUE_URL).host : null;
    return (u.protocol === "https:" && (u.hostname === "fal.media" || u.hostname.endsWith(".fal.media"))) || (test !== null && u.host === test);
  } catch {
    return false;
  }
}

/**
 * Código de um pedido de vídeo: só o servidor sabe gerar (HMAC com a chave da fal). O banco guarda o
 * hash e só avança ou devolve o pedido com ele, então o navegador não pega a cota de volta.
 */
export async function videoToken(jobId: string): Promise<string> {
  const apiKey = key();
  if (!apiKey) throw new Error("video_not_configured");
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey("raw", enc.encode(apiKey), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(`forge-video:${jobId}`)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, "0")).join("");
}
