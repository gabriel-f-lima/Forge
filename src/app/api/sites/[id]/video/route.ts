import { acceptImage, IMAGE_LIMITS } from "@/features/sites/image-bytes";
import { BUCKET, siteError, sitesContext, storageImageBase, type Supabase } from "@/features/sites/server";
import {
  ANIMATE_NEGATIVE,
  ANIMATE_PROMPT,
  FAL_ANIMATE,
  FAL_SCALE,
  falConfigured,
  falStatus,
  falSubmit,
  falVideoUrl,
  videoToken,
} from "@/integrations/fal";
import { json, sameOrigin, UUID } from "@/lib/http/same-origin";

/**
 * Vídeo da abertura: a IA anima a foto (Builder e Forge, cota do mês no banco).
 *
 * POST   foto 16:9 (JPEG, recortada no editor) → reserva, guarda a foto e pede o vídeo à fal.
 * GET    ?job= andamento. Quando a fal termina, o editor baixa o vídeo por aqui (&arquivo=1, mesma
 *        origem: a CSP da página não precisa liberar a fal) e o deixa leve.
 * PUT    ?job= o editor envia o vídeo leve (mp4, até 8 MB) → armazenamento → pronto.
 * PATCH  ?job= o navegador não consegue deixar leve: o servidor pede a compressão à fal.
 *
 * Só o servidor avança ou devolve um pedido: cada um tem um código (HMAC com a chave da fal) que o
 * navegador não conhece. Falhou na fal → a cota volta.
 */

const MAX_VIDEO = 8 * 1024 * 1024;
/** Vídeo original da fal (1080p, 5 s): costuma ter de 4 a 12 MB. */
const MAX_SOURCE = 40 * 1024 * 1024;
const NOT_CONFIGURED = "A animação da foto ainda não está disponível.";
const ERRORS: Record<string, string> = {
  plan_required_video: "O vídeo da abertura faz parte dos planos Builder e Forge.",
  limit_videos_month: "Você usou todos os vídeos do mês. No mês que vem libera de novo.",
  video_busy: "Já tem um vídeo sendo feito para este site. Espere ele terminar.",
  invalid_video: "Pedido inválido.",
};
const message = (e: string) => ERRORS[Object.keys(ERRORS).find((k) => e.includes(k)) ?? ""] ?? siteError(e);

type Job = { id: string; site_id: string; status: string; request_id: string | null; poster: string; video: string };

async function loadJob(supabase: Supabase, siteId: string, jobId: string | null): Promise<{ job: Job; token: string } | null> {
  if (!jobId || !UUID.test(jobId)) return null;
  const token = await videoToken(jobId);
  const { data } = await supabase.rpc("site_video_job", { job: jobId, token });
  return data && data.site_id === siteId ? { job: data as Job, token } : null;
}

const done = (job: Job) => ({ status: "done", video: { poster: job.poster, mp4: job.video } });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return json(403, { error: "Origem não permitida." });
  const { id } = await params;
  if (!UUID.test(id)) return json(404, { error: "Site não encontrado." });
  if (!falConfigured() || !storageImageBase()) return json(503, { error: NOT_CONFIGURED });
  if (Number(request.headers.get("content-length") ?? 0) > IMAGE_LIMITS.upload + 64_000) return json(413, { error: "Foto grande demais." });

  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("poster");
  } catch {
    return json(400, { error: "Pedido inválido." });
  }
  if (!(file instanceof File) || file.size > IMAGE_LIMITS.upload) return json(400, { error: "Escolha a foto da abertura." });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const info = acceptImage(bytes);
  // o editor recorta em 16:9 (o formato do vídeo): a foto parada e o 1º quadro ficam iguais
  if (!info || info.ext !== "jpg" || Math.abs(info.width / info.height - 16 / 9) > 0.02 || info.width < 960) {
    return json(415, { error: "A foto precisa estar em 16:9 (o editor recorta sozinho)." });
  }

  const ctx = await sitesContext();
  if (!ctx) return json(401, { error: "Sua sessão expirou. Entre de novo." });
  const jobId = crypto.randomUUID();
  const token = await videoToken(jobId);
  const { data: reserved, error } = await ctx.supabase.rpc("reserve_site_video", { sid: id, job: jobId, token });
  if (error) return json(error.message.includes("rate_limited") ? 429 : 400, { error: message(error.message) });

  const poster = String(reserved.poster);
  try {
    const { error: upError } = await ctx.supabase.storage.from(BUCKET).upload(poster, bytes, { contentType: "image/jpeg", upsert: false, cacheControl: "31536000" });
    if (upError) throw new Error(upError.message);
    const requestId = await falSubmit(FAL_ANIMATE, {
      prompt: ANIMATE_PROMPT,
      negative_prompt: ANIMATE_NEGATIVE,
      image_url: storageImageBase() + poster,
      duration: "5",
      cfg_scale: 0.5,
    });
    const { error: advError } = await ctx.supabase.rpc("advance_site_video", { job: jobId, token, next_status: "animating", request: requestId });
    if (advError) throw new Error(advError.message);
  } catch (e) {
    console.error("[video] pedido falhou:", e instanceof Error ? e.message : e);
    await ctx.supabase.rpc("fail_site_video", { job: jobId, token });
    return json(502, { error: "Não foi possível começar o vídeo agora. A cota não foi usada; tente de novo." });
  }
  return json(200, { id: jobId, status: "animating", poster });
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) return json(404, { error: "Site não encontrado." });
  if (!falConfigured()) return json(503, { error: NOT_CONFIGURED });
  const ctx = await sitesContext();
  if (!ctx) return json(401, { error: "Sua sessão expirou. Entre de novo." });
  const found = await loadJob(ctx.supabase, id, new URL(request.url).searchParams.get("job"));
  if (!found) return json(404, { error: "Pedido não encontrado." });
  const { job, token } = found;
  const fail = async () => {
    await ctx.supabase.rpc("fail_site_video", { job: job.id, token });
    return json(200, { status: "failed", error: "A IA não conseguiu animar esta foto. A cota foi devolvida; tente outra foto." });
  };

  const fileUrl = `/api/sites/${id}/video?job=${job.id}&arquivo=1`;
  if (new URL(request.url).searchParams.get("arquivo") === "1") {
    if (job.status !== "ready") return json(404, { error: "Pedido não encontrado." });
    try {
      const res = await fetch(await falVideoUrl(FAL_ANIMATE, job.request_id ?? ""), { cache: "no-store", signal: AbortSignal.timeout(60_000) });
      if (!res.ok || !res.body || Number(res.headers.get("content-length") ?? 0) > MAX_SOURCE) throw new Error(`fal_media ${res.status}`);
      const type = res.headers.get("content-type") ?? "";
      return new Response(res.body, { headers: { "Content-Type": type.startsWith("video/") ? type : "video/mp4", "Cache-Control": "no-store" } });
    } catch (e) {
      console.error("[video] baixar o original falhou:", e instanceof Error ? e.message : e);
      return json(502, { error: "Não foi possível baixar o vídeo agora." });
    }
  }

  try {
    if (job.status === "done") return json(200, done(job));
    if (job.status === "animating" || job.status === "ready") {
      if (job.status === "animating" && (await falStatus(FAL_ANIMATE, job.request_id ?? "")) === "waiting") return json(200, { status: "animating" });
      try {
        await falVideoUrl(FAL_ANIMATE, job.request_id ?? "");
      } catch (e) {
        if (e instanceof Error && e.message.startsWith("fal_failed")) return fail();
        throw e;
      }
      if (job.status === "animating") await ctx.supabase.rpc("advance_site_video", { job: job.id, token, next_status: "ready" });
      return json(200, { status: "ready", source: fileUrl });
    }
    if (job.status === "compressing") {
      if ((await falStatus(FAL_SCALE, job.request_id ?? "")) === "waiting") return json(200, { status: "compressing" });
      let url: string;
      try {
        url = await falVideoUrl(FAL_SCALE, job.request_id ?? "");
      } catch (e) {
        if (e instanceof Error && e.message.startsWith("fal_failed")) return fail();
        throw e;
      }
      const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(60_000) });
      const bytes = res.ok ? new Uint8Array(await res.arrayBuffer()) : null;
      if (!bytes || !isMp4(bytes) || bytes.length > MAX_VIDEO) return fail();
      return store(ctx.supabase, job, token, bytes);
    }
    return json(200, { status: job.status });
  } catch (e) {
    // fal fora do ar por um instante: o editor tenta de novo na próxima consulta
    console.error("[video] consulta falhou:", e instanceof Error ? e.message : e);
    return json(200, { status: job.status === "ready" ? "animating" : job.status, retry: true });
  }
}

/** O editor deixou o vídeo leve (720p, quadro-chave a cada ~0,3 s): guarda e fica pronto. */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return json(403, { error: "Origem não permitida." });
  const { id } = await params;
  if (!UUID.test(id)) return json(404, { error: "Site não encontrado." });
  if (!falConfigured()) return json(503, { error: NOT_CONFIGURED });
  if (Number(request.headers.get("content-length") ?? 0) > MAX_VIDEO) return json(413, { error: "Vídeo grande demais." });
  const ctx = await sitesContext();
  if (!ctx) return json(401, { error: "Sua sessão expirou. Entre de novo." });
  const found = await loadJob(ctx.supabase, id, new URL(request.url).searchParams.get("job"));
  if (!found || found.job.status !== "ready") return json(404, { error: "Pedido não encontrado." });
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (!isMp4(bytes) || bytes.length > MAX_VIDEO) return json(415, { error: "Vídeo inválido." });
  return store(ctx.supabase, found.job, found.token, bytes);
}

/** O navegador não deixou o vídeo leve (sem WebCodecs): a fal comprime (720p). */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return json(403, { error: "Origem não permitida." });
  const { id } = await params;
  if (!UUID.test(id)) return json(404, { error: "Site não encontrado." });
  if (!falConfigured()) return json(503, { error: NOT_CONFIGURED });
  const ctx = await sitesContext();
  if (!ctx) return json(401, { error: "Sua sessão expirou. Entre de novo." });
  const found = await loadJob(ctx.supabase, id, new URL(request.url).searchParams.get("job"));
  if (!found || found.job.status !== "ready") return json(404, { error: "Pedido não encontrado." });
  const { job, token } = found;
  try {
    const source = await falVideoUrl(FAL_ANIMATE, job.request_id ?? "");
    const requestId = await falSubmit(FAL_SCALE, { video_url: source, width: 1280, height: 720, mode: "crop", codec: "libx264", preset: "medium", crf: 26 });
    const { error } = await ctx.supabase.rpc("advance_site_video", { job: job.id, token, next_status: "compressing", request: requestId });
    if (error) throw new Error(error.message);
    return json(200, { status: "compressing" });
  } catch (e) {
    console.error("[video] compressão falhou:", e instanceof Error ? e.message : e);
    return json(502, { error: "Não foi possível terminar o vídeo agora. Tente de novo em instantes." });
  }
}

/** MP4 de verdade: caixa "ftyp" no começo. */
function isMp4(b: Uint8Array): boolean {
  return b.length > 64 && b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70;
}

async function store(supabase: Supabase, job: Job, token: string, bytes: Uint8Array) {
  const { error } = await supabase.storage.from(BUCKET).upload(job.video, bytes, { contentType: "video/mp4", upsert: false, cacheControl: "31536000" });
  // já enviado numa tentativa anterior (que caiu antes de marcar pronto): segue para marcar
  if (error && !/exist|duplicate/i.test(error.message)) {
    console.error("[video] envio do vídeo falhou:", error.message);
    return json(500, { error: "Não foi possível guardar o vídeo. Tente de novo." });
  }
  const { error: advError } = await supabase.rpc("advance_site_video", { job: job.id, token, next_status: "done" });
  if (advError) return json(500, { error: "Não foi possível guardar o vídeo. Tente de novo." });
  return json(200, done(job));
}
