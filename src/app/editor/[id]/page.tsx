import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/auth";
import { signInPath } from "@/auth/paths";
import { cleanText, MOTION_PLANS, parseSiteDoc, stripVideos, VIDEO_PLANS } from "@/features/sites/doc";
import { SiteEditor } from "@/features/sites/editor/SiteEditor";
import { imageBase } from "@/features/sites/server";
import { parseStyleChoice } from "@/features/sites/styles";
import { starterDoc } from "@/features/sites/templates";
import { anthropicConfigured } from "@/integrations/anthropic";
import { falConfigured } from "@/integrations/fal";
import { openaiConfigured } from "@/integrations/openai-images";
import { UUID } from "@/lib/http/same-origin";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Editor de site", robots: { index: false, follow: false } };

/** Editor em tela cheia. Só dono e colaboradores abrem (o banco confere). */
type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function EditorPage({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const gerar = sp.gerar === "1";
  if (!UUID.test(id)) notFound();
  const session = await getSession();
  if (!session) redirect(signInPath(`/editor/${id}`));
  const supabase = await createClient();
  if (!supabase) notFound();
  const { data, error } = await supabase.rpc("get_site", { sid: id });
  if (error || !data) notFound();

  const doc = parseSiteDoc(data.doc) ?? starterDoc(String(data.name), data.niche ?? null);
  // plano do dono do site (o mesmo dos limites): sem Builder ou Forge, o site fica sem animações
  const plan = typeof data.limits?.plan === "string" ? data.limits.plan : null;
  if (!MOTION_PLANS.includes(String(plan))) doc.theme.motion = "none";
  if (!VIDEO_PLANS.includes(String(plan))) stripVideos(doc);
  // vídeo da abertura: cota do mês de quem edita e o último pedido do site (para retomar)
  const video = VIDEO_PLANS.includes(String(plan)) ? (await supabase.rpc("site_video_state", { sid: id })).data : null;
  return (
    <SiteEditor
      site={{
        id,
        role: data.role === "owner" ? "owner" : "editor",
        plan,
        userId: session.user.id,
        niche: data.niche ?? null,
        slug: data.slug ?? null,
        publishedAt: data.published_at ?? null,
        publishedNumber: data.published_number ?? null,
        revision: Number(data.revision),
        aiTextRuns: Number(data.ai_text_runs ?? 0),
        aiImages: Number(data.ai_images ?? 0),
        imagesToday: { used: Number(data.images_today?.used ?? 0), limit: Number(data.images_today?.limit ?? 0) },
        limits: {
          ai_images_per_site: Number(data.limits?.ai_images_per_site ?? 0),
          ai_text_per_site: Number(data.limits?.ai_text_per_site ?? 0),
          max_published: Number(data.limits?.max_published ?? 0),
        },
        video: video ? { used: Number(video.used ?? 0), limit: Number(video.limit ?? 0), latest: video.latest ?? null } : null,
      }}
      initialDoc={doc}
      imageBase={imageBase()}
      ai={{ text: anthropicConfigured(), images: openaiConfigured(), video: falConfigured() }}
      // site recém-criado: a IA monta sozinha (só na primeira vez)
      autoGenerate={gerar && Number(data.ai_text_runs ?? 0) === 0 ? { style: parseStyleChoice(sp.estilo), notes: cleanText(sp.notas, 500) } : null}
    />
  );
}
