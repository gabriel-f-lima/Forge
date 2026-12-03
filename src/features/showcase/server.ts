import { cache } from "react";
import { parseSiteDoc, type SiteDoc } from "@/features/sites/doc";
import { createClient } from "@/lib/supabase/server";
import { SHOWCASE_SLUG, type ShowcaseConfig } from "./types";

export * from "./types";

/** Configuração da vitrine de quem está logado. */
export async function getShowcase(): Promise<ShowcaseConfig | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("showcase_get");
  return error || !data ? null : (data as ShowcaseConfig);
}

export interface PublicShowcaseSite {
  name: string;
  niche: string | null;
  slug: string;
  published_at: string | null;
  /** Só a abertura da versão publicada, para a miniatura. */
  preview: SiteDoc | null;
}

export interface PublicShowcase {
  name: string;
  bio: string | null;
  city: string | null;
  whatsapp: string | null;
  sites: PublicShowcaseSite[];
}

/** Página pública (lida como visitante: só o que a função pública devolve). */
export const getPublicShowcase = cache(async (slug: string): Promise<PublicShowcase | null> => {
  if (!SHOWCASE_SLUG.test(slug)) return null;
  const supabase = await createClient();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("showcase_public", { p_slug: slug });
  if (error || !data || typeof data.name !== "string") return null;
  const sites = (Array.isArray(data.sites) ? data.sites : []) as Record<string, unknown>[];
  return {
    name: data.name,
    bio: typeof data.bio === "string" ? data.bio : null,
    city: typeof data.city === "string" ? data.city : null,
    whatsapp: typeof data.whatsapp === "string" ? data.whatsapp : null,
    sites: sites
      .filter((s) => typeof s.slug === "string")
      .map((s) => ({
        name: String(s.name ?? ""),
        niche: typeof s.niche === "string" ? s.niche : null,
        slug: String(s.slug),
        published_at: typeof s.published_at === "string" ? s.published_at : null,
        preview: parseSiteDoc({ v: 1, theme: s.theme, business: { name: s.business ?? s.name }, sections: s.hero ? [s.hero] : [] }),
      })),
  };
});
