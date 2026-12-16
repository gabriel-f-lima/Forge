import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { legal } from "@/config/legal";
import { siteConfig } from "@/config/site";
import { parseSiteDoc, type SiteDoc } from "@/features/sites/doc";
import { imageBase } from "@/features/sites/server";
import { SiteView } from "@/features/sites/SiteView";
import { createClient } from "@/lib/supabase/server";

const SLUG = /^[a-z0-9][a-z0-9-]{1,46}[a-z0-9]$/;

/** Só a versão publicada (nunca o rascunho), lida como visitante anônimo. */
const loadSite = cache(async (slug: string): Promise<SiteDoc | null> => {
  if (!SLUG.test(slug)) return null;
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.rpc("public_site", { site_slug: slug });
  return parseSiteDoc(data?.doc);
});

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const doc = await loadSite((await params).slug);
  if (!doc) return { title: "Site não encontrado", robots: { index: false } };
  const hero = doc.sections.find((s) => s.type === "hero" && !s.hidden);
  const subtitle = hero?.nodes.find((n) => n.kind === "text" && n.role === "subtitle" && !n.draft);
  return {
    title: { absolute: doc.business.name },
    description: subtitle?.kind === "text" ? subtitle.text.slice(0, 160) : undefined,
    openGraph: { title: doc.business.name, type: "website", locale: "pt_BR" },
  };
}

export async function generateViewport({ params }: Props): Promise<Viewport> {
  const doc = await loadSite((await params).slug);
  const bg = doc?.theme.colors.bg ?? "#ffffff";
  const dark = parseInt(bg.slice(1, 3), 16) + parseInt(bg.slice(3, 5), 16) + parseInt(bg.slice(5, 7), 16) < 300;
  return { themeColor: bg, colorScheme: dark ? "dark" : "light", width: "device-width", initialScale: 1 };
}

export default async function PublicSite({ params }: Props) {
  const doc = await loadSite((await params).slug);
  if (!doc) notFound();
  const report = `mailto:${legal.contactEmail}?subject=${encodeURIComponent(`Denúncia: ${siteConfig.url}/sites/${(await params).slug}`)}`;
  return (
    <div className="min-h-svh" style={{ background: doc.theme.colors.bg }}>
      {/* animações: o editor e a geração só deixam ligar nos planos Builder e Forge */}
      <SiteView doc={doc} imageBase={imageBase()} animate />
      <p className="px-4 py-3 text-center text-[11px]" style={{ background: doc.theme.colors.bg, color: doc.theme.colors.muted }}>
        Site criado com{" "}
        <a href={siteConfig.url} className="underline underline-offset-2">
          FORGE
        </a>{" "}
        ·{" "}
        <a href={report} className="underline underline-offset-2">
          Denunciar
        </a>
      </p>
    </div>
  );
}
