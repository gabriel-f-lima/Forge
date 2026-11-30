import { cache } from "react";
import { parseSiteDoc, type SiteDoc } from "../doc";
import { sitesContext } from "../server";

export interface SiteRow {
  id: string;
  name: string;
  niche: string | null;
  slug: string | null;
  published: boolean;
  /** Publicado e dentro das vagas da conta (aparece para o público). */
  live: boolean;
  updated_at: string;
  role: "owner" | "editor";
  confirmed: boolean;
  /** Só a abertura, para a miniatura. */
  preview: SiteDoc | null;
}

export interface SiteLimits {
  plan: string | null;
  sitesPerDay: number;
  sitesToday: number;
  sitesTotal: number;
  maxSites: number;
  imagesTotal: number;
  maxImages: number;
  maxPublished: number;
  publishedTotal: number;
  includedPublished: number;
  hostingPackage: "essencial" | "crescimento" | "negocios" | null;
}

/** Sites e limites da conta (Projetos e Painel). Os convites para o e-mail viram acesso. */
export const getSitesOverview = cache(async (): Promise<{ rows: SiteRow[]; limits: SiteLimits } | null> => {
  const ctx = await sitesContext();
  if (!ctx) return null;
  await ctx.supabase.rpc("claim_site_invites");
  const [{ data: sites }, { data: l }] = await Promise.all([ctx.supabase.rpc("list_sites"), ctx.supabase.rpc("site_limits")]);
  const rows = ((sites ?? []) as Record<string, unknown>[]).map((s) => {
    const p = (s.preview ?? {}) as Record<string, unknown>;
    return {
      id: String(s.id),
      name: String(s.name),
      niche: typeof s.niche === "string" ? s.niche : null,
      slug: typeof s.slug === "string" ? s.slug : null,
      published: s.published === true,
      live: s.live === true,
      updated_at: String(s.updated_at),
      role: s.role === "owner" ? "owner" : "editor",
      confirmed: p.confirmed === true,
      preview: parseSiteDoc({ v: 1, theme: p.theme, business: { name: p.name ?? s.name }, sections: p.hero ? [p.hero] : [] }),
    } satisfies SiteRow;
  });
  const n = (v: unknown) => Number(v ?? 0);
  return {
    rows,
    limits: {
      plan: typeof l?.plan === "string" ? l.plan : null,
      sitesPerDay: n(l?.sites_per_day),
      sitesToday: n(l?.sites_today),
      sitesTotal: n(l?.sites_total),
      maxSites: n(l?.max_sites),
      imagesTotal: n(l?.images_total),
      maxImages: n(l?.max_images),
      maxPublished: n(l?.max_published),
      publishedTotal: n(l?.published_total),
      includedPublished: n(l?.included_published),
      hostingPackage: l?.hosting_package ?? null,
    },
  };
});
