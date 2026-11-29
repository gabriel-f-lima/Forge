"use server";

import { prospectCategories } from "@/features/prospect/config";
import { generateSiteCopy } from "@/integrations/anthropic";
import { generateImage, type ImageRole } from "@/integrations/openai-images";
import { UUID } from "@/lib/http/same-origin";
import { cleanText, parseSiteDoc, type SiteDoc } from "./doc";
import { acceptImage, IMAGE_LIMITS } from "./image-bytes";
import { BUCKET, siteError, sitesContext } from "./server";
import { applyAiCopy, nicheInfo, starterDoc } from "./templates";

/**
 * Ações do editor. Cada uma confere a sessão aqui e o banco confere de novo
 * (dono/editor, plano, limites e frequência) — o banco é a barreira principal.
 */

type Result<T extends object = object> = ({ ok: true } & T) | { ok: false; error: string };
const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: siteError(e) });
const SESSION = { ok: false as const, error: "Sua sessão expirou. Entre de novo." };
const INVALID = { ok: false as const, error: "Pedido inválido." };
const isId = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

export interface SiteImage {
  id: string;
  path: string;
  source: "upload" | "ai";
  site_id: string | null;
  created_at: string;
}

export interface SiteVersion {
  id: string;
  number: number;
  kind: "published" | "saved";
  created_at: string;
  author: string | null;
  live: boolean;
}

export interface SiteMembers {
  owner: string;
  members: { id: string; email: string }[];
  invites: string[];
}

/** Novo site a partir de um nome e um nicho. Da prospecção vem só o nome. */
export async function createSiteAction(input: { name: unknown; niche: unknown }): Promise<Result<{ id: string }>> {
  const ctx = await sitesContext();
  if (!ctx) return SESSION;
  const name = cleanText(input.name, 120);
  if (!name) return { ok: false, error: "Informe o nome do estabelecimento." };
  const niche = prospectCategories.some((c) => c.id === input.niche) ? (input.niche as string) : null;
  const { data, error } = await ctx.supabase.rpc("create_site", { site_name: name, site_niche: niche, site_doc: starterDoc(name, niche) });
  return error || typeof data !== "string" ? fail(error?.message) : { ok: true, id: data };
}

export async function deleteSiteAction(id: unknown): Promise<Result> {
  if (!isId(id)) return INVALID;
  const ctx = await sitesContext();
  if (!ctx) return SESSION;
  const { error } = await ctx.supabase.rpc("delete_site", { sid: id });
  return error ? fail(error.message) : { ok: true };
}

export async function listVersionsAction(id: unknown): Promise<Result<{ versions: SiteVersion[] }>> {
  if (!isId(id)) return INVALID;
  const ctx = await sitesContext();
  if (!ctx) return SESSION;
  const { data, error } = await ctx.supabase.rpc("list_site_versions", { sid: id });
  return error ? fail(error.message) : { ok: true, versions: (data ?? []) as SiteVersion[] };
}

export async function saveVersionAction(id: unknown): Promise<Result<{ number: number }>> {
  if (!isId(id)) return INVALID;
  const ctx = await sitesContext();
  if (!ctx) return SESSION;
  const { data, error } = await ctx.supabase.rpc("save_site_version", { sid: id });
  return error ? fail(error.message) : { ok: true, number: Number(data?.number) };
}

export async function restoreVersionAction(versionId: unknown, revision: unknown): Promise<Result<{ doc: SiteDoc; revision: number }>> {
  if (!isId(versionId) || !Number.isInteger(revision)) return INVALID;
  const ctx = await sitesContext();
  if (!ctx) return SESSION;
  const { data, error } = await ctx.supabase.rpc("restore_site_version", { vid: versionId, expected_revision: revision });
  if (error) return fail(error.message);
  if (data?.conflict) return { ok: false, error: "Outra pessoa alterou o site. Recarregue a página e tente de novo." };
  const doc = parseSiteDoc(data?.doc);
  return doc ? { ok: true, doc, revision: Number(data.revision) } : fail(null);
}

export async function publishAction(id: unknown, slug: unknown): Promise<Result<{ slug: string; number: number }>> {
  if (!isId(id) || typeof slug !== "string" || slug.length > 60) return INVALID;
  const ctx = await sitesContext();
  if (!ctx) return SESSION;
  const { data, error } = await ctx.supabase.rpc("publish_site", { sid: id, desired_slug: slug });
  return error ? fail(error.message) : { ok: true, slug: String(data.slug), number: Number(data.number) };
}

export async function unpublishAction(id: unknown): Promise<Result> {
  if (!isId(id)) return INVALID;
  const ctx = await sitesContext();
  if (!ctx) return SESSION;
  const { error } = await ctx.supabase.rpc("unpublish_site", { sid: id });
  return error ? fail(error.message) : { ok: true };
}

export async function membersAction(id: unknown): Promise<Result<{ members: SiteMembers }>> {
  if (!isId(id)) return INVALID;
  const ctx = await sitesContext();
  if (!ctx) return SESSION;
  const { data, error } = await ctx.supabase.rpc("list_site_members", { sid: id });
  return error ? fail(error.message) : { ok: true, members: data as SiteMembers };
}

export async function inviteAction(id: unknown, email: unknown): Promise<Result> {
  if (!isId(id) || typeof email !== "string" || email.length > 254) return INVALID;
  const ctx = await sitesContext();
  if (!ctx) return SESSION;
  const { error } = await ctx.supabase.rpc("invite_site_member", { sid: id, invite_email: email });
  return error ? fail(error.message) : { ok: true };
}

export async function cancelInviteAction(id: unknown, email: unknown): Promise<Result> {
  if (!isId(id) || typeof email !== "string" || email.length > 254) return INVALID;
  const ctx = await sitesContext();
  if (!ctx) return SESSION;
  const { error } = await ctx.supabase.rpc("cancel_site_invite", { sid: id, invite_email: email });
  return error ? fail(error.message) : { ok: true };
}

export async function removeMemberAction(id: unknown, memberId: unknown): Promise<Result> {
  if (!isId(id) || !isId(memberId)) return INVALID;
  const ctx = await sitesContext();
  if (!ctx) return SESSION;
  const { error } = await ctx.supabase.rpc("remove_site_member", { sid: id, member_id: memberId });
  return error ? fail(error.message) : { ok: true };
}

export async function listImagesAction(id: unknown): Promise<Result<{ images: SiteImage[] }>> {
  if (!isId(id)) return INVALID;
  const ctx = await sitesContext();
  if (!ctx) return SESSION;
  const { data, error } = await ctx.supabase.rpc("list_site_images", { sid: id });
  return error ? fail(error.message) : { ok: true, images: (data ?? []) as SiteImage[] };
}

export async function deleteImageAction(imageId: unknown): Promise<Result> {
  if (!isId(imageId)) return INVALID;
  const ctx = await sitesContext();
  if (!ctx) return SESSION;
  const { data: path, error } = await ctx.supabase.rpc("delete_site_image", { image_id: imageId });
  if (error || typeof path !== "string") return fail(error?.message);
  await ctx.supabase.storage.from(BUCKET).remove([path]);
  return { ok: true };
}

/** Textos com IA (Haiku 5.5): só nome e nicho vão para a IA. Conta no limite do site. */
export async function generateTextAction(id: unknown, notes: unknown, revision: unknown): Promise<Result<{ doc: SiteDoc; revision: number }>> {
  if (!isId(id) || !Number.isInteger(revision)) return INVALID;
  const ctx = await sitesContext();
  if (!ctx) return SESSION;
  const { data: run, error } = await ctx.supabase.rpc("consume_site_ai_text", { sid: id });
  if (error) return fail(error.message);
  try {
    const copy = await generateSiteCopy({ name: String(run.name), label: nicheInfo(run.niche ?? null).label, notes: cleanText(notes, 500) });
    const { data: site, error: readError } = await ctx.supabase.rpc("get_site", { sid: id });
    const current = parseSiteDoc(site?.doc);
    if (readError || !current) return fail(readError?.message);
    const doc = parseSiteDoc(applyAiCopy(current, copy))!;
    const { data: saved, error: saveError } = await ctx.supabase.rpc("save_site_doc", { sid: id, new_doc: doc, expected_revision: revision });
    if (saveError) return fail(saveError.message);
    if (saved?.conflict) return { ok: false, error: "O site mudou enquanto a IA escrevia. Recarregue e tente de novo." };
    return { ok: true, doc, revision: Number(saved.revision) };
  } catch (e) {
    console.error("[sites] IA de texto falhou:", e instanceof Error ? e.message : e);
    return fail(e);
  }
}

/** Imagem com IA: reserva (conta no limite do site) antes de gerar; tamanho e qualidade decididos no servidor. */
export async function generateImageAction(id: unknown, role: unknown, prompt: unknown): Promise<Result<{ path: string }>> {
  const text = cleanText(prompt, 400);
  if (!isId(id) || !["hero", "content", "thumb"].includes(role as string) || text.length < 8) {
    return { ok: false, error: "Descreva a imagem com um pouco mais de detalhe." };
  }
  const ctx = await sitesContext();
  if (!ctx) return SESSION;
  const { data: reserved, error } = await ctx.supabase.rpc("reserve_site_image", { sid: id, image_source: "ai", image_ext: "webp" });
  if (error) return fail(error.message);
  const path = String(reserved.path);
  try {
    const bytes = await generateImage(`${text} Sem texto, letreiros ou logotipos.`, role as ImageRole);
    const info = acceptImage(bytes, IMAGE_LIMITS.ai);
    if (!info) throw new Error("invalid_image");
    const { error: upError } = await ctx.supabase.storage
      .from(BUCKET)
      .upload(path, bytes, { contentType: info.mime, upsert: false, cacheControl: "31536000" });
    if (upError) throw new Error(upError.message);
    return { ok: true, path };
  } catch (e) {
    console.error("[sites] imagem com IA falhou:", e instanceof Error ? e.message : e);
    await ctx.supabase.rpc("release_site_image", { image_path: path });
    return fail(e);
  }
}

/** Moderação: admin tira do ar um site denunciado (o banco confere se é admin). */
export async function adminUnpublishAction(slug: unknown): Promise<Result> {
  if (typeof slug !== "string" || slug.length > 60) return INVALID;
  const ctx = await sitesContext();
  if (!ctx) return SESSION;
  const { data, error } = await ctx.supabase.rpc("admin_unpublish_site", { site_slug: slug });
  if (error) return fail(error.message);
  return data === true ? { ok: true } : { ok: false, error: "Nenhum site publicado com esse endereço." };
}
