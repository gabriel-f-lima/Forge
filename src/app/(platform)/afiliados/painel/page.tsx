import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/auth";
import { signInPath } from "@/auth/paths";
import { legalRoutes } from "@/config/legal";
import { routes } from "@/config/site";
import { AffiliateDashboard, type AffiliateData } from "@/features/affiliates/AffiliateDashboard";
import { ScreenShell } from "@/features/platform/ui";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Painel do afiliado",
  robots: { index: false, follow: false },
};

const PATH = "/afiliados/painel";

export default async function AffiliatePanelPage() {
  const session = await getSession();
  if (!session) redirect(signInPath(PATH));
  const supabase = await createClient();
  const { data } = supabase ? await supabase.rpc("affiliate_dashboard") : { data: null };
  const affiliate = (data ?? null) as AffiliateData | null;
  if (!affiliate) redirect(routes.affiliateSignup);

  return (
    <ScreenShell eyebrow="Afiliados" title="Seu painel" summary="Seu link, quanto você ganha e quando recebe. Os dados dos seus indicados não aparecem aqui: só os números.">
      <AffiliateDashboard data={affiliate} />
      <p className="mt-8 text-[0.8125rem] text-ink-400">
        Regras do programa:{" "}
        <Link href={legalRoutes.affiliates} className="text-ink-300 underline underline-offset-2 hover:text-signal">
          termos do programa de afiliados
        </Link>
        .
      </p>
    </ScreenShell>
  );
}
