"use server";

import { prospectCategories } from "@/features/prospect/config";
import { generateImage, type ImageRole } from "@/integrations/openai-images";
import { UUID } from "@/lib/http/same-origin";
import { cleanText, parseSiteDoc, type SiteDoc } from "./doc";
import { acceptImage, IMAGE_LIMITS } from "./image-bytes";
import { BUCKET, siteError, sitesContext } from "./server";
import { starterDoc } from "./templates";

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

/**
 * Novo site a partir de um nome e um nicho. Da prospecção vem só o nome. Com `lead` (um cartão
 * do Funil), o site nasce ligado a esse cartão em vez de criar outro: se a ligação falhar, o site
 * fica criado do mesmo jeito (com o cartão automático de sempre).
 */
export async function createSiteAction(input: { name: unknown; niche: unknown; lead?: unknown }): Promise<Result<{ id: string; linked: boolean }>> {
  const ctx = await sitesContext();
  if (!ctx) return SESSION;
  const name = cleanText(input.name, 120);
  if (!name) return { ok: false, error: "Informe o nome do estabelecimento." };
  const niche = prospectCategories.some((c) => c.id === input.niche) ? (input.niche as string) : null;
  const { data, error } = await ctx.supabase.rpc("create_site", { site_name: name, site_niche: niche, site_doc: starterDoc(name, niche) });
  if (error || typeof data !== "string") return fail(error?.message);
  let linked = false;
  if (isId(input.lead)) {
    const r = await ctx.supabase.rpc("crm_lead_take_site", { p_lead: input.lead, p_site: data });
    linked = !r.error;
  }
  return { ok: true, id: data, linked };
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
    const bytes = await generateImage(`${text} Photorealistic. No text, letters, signage, watermarks or logos.`, role as ImageRole);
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

export interface HostingStatus {
  maxPublished: number;
  publishedTotal: number;
  includedPublished: number;
  hostingPackage: "essencial" | "crescimento" | "negocios" | null;
}

/** Vagas de sites no ar da conta (plano + pacote de hospedagem). */
export async function hostingStatusAction(): Promise<Result<{ hosting: HostingStatus }>> {
  const ctx = await sitesContext();
  if (!ctx) return SESSION;
  const { data, error } = await ctx.supabase.rpc("site_limits");
  if (error || !data) return fail(error?.message);
  return {
    ok: true,
    hosting: {
      maxPublished: Number(data.max_published ?? 0),
      publishedTotal: Number(data.published_total ?? 0),
      includedPublished: Number(data.included_published ?? 0),
      hostingPackage: data.hosting_package ?? null,
    },
  };
}
