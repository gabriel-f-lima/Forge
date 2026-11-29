import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/auth";
import { signInPath } from "@/auth/paths";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { legalRoutes } from "@/config/legal";
import { AffiliateDashboard, type AffiliateData } from "@/features/affiliates/AffiliateDashboard";
import { AffiliateForm } from "@/features/affiliates/AffiliateForm";
import { TIERS } from "@/features/affiliates/config";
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

  return (
    <div className="px-(--gutter) py-8 md:py-12 lg:py-14">
      <div className="mx-auto max-w-5xl">
        <SectionLabel>Afiliados</SectionLabel>
        {affiliate ? (
          <>
            <h1 className="font-display mt-6 text-display-lg text-ink-50">Seu painel</h1>
            <AffiliateDashboard data={affiliate} />
            <p className="mt-8 text-[0.8125rem] text-ink-500">
              Regras do programa:{" "}
              <Link href={legalRoutes.affiliates} className="text-ink-300 underline underline-offset-2 hover:text-signal">
                termos do programa de afiliados
              </Link>
              .
            </p>
          </>
        ) : (
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-12">
            <div>
              <h1 className="font-display mt-6 text-display-lg text-ink-50">Seja afiliado</h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-300">
                Ganhe até 50% de todo lucro gerado pelas assinaturas que vierem do seu link. Preencha com calma: estes dados são usados
                para pagar você por PIX.
              </p>
              <div className="mt-8">
                <AffiliateForm mode="register" defaults={{ email: session.user.email }} />
              </div>
            </div>
            <aside className="grid h-fit gap-px border border-ink-700 bg-ink-700 lg:sticky lg:top-8">
              <div className="bg-ink-950 p-5">
                <p className="label-sys text-[0.5625rem] text-ink-500">Sua porcentagem</p>
                <ul className="mt-3 grid gap-2 text-[0.875rem] text-ink-200">
                  {TIERS.map((t) => (
                    <li key={t.rate} className="flex justify-between">
                      <span>{t.min ? `A partir de ${t.min} assinaturas ativas` : "Desde o início"}</span>
                      <span className="font-mono text-signal">{t.rate}%</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-ink-950 p-5 text-[0.8125rem] leading-relaxed text-ink-300">
                Pagamentos por PIX nos dias <strong className="text-ink-50">1 e 15</strong> de cada mês. Cada comissão fica 7 dias em
                carência (garantia de reembolso) antes de entrar no repasse.
              </div>
              <div className="bg-ink-950 p-5 text-[0.8125rem] leading-relaxed text-ink-300">
                <strong className="text-warn">Proibido:</strong> usar a marca ou as imagens da FORGE como se fosse oficial e prometer
                dinheiro (&quot;dinheiro garantido&quot;, &quot;invista e saia da pobreza&quot;). Isso pode cancelar a conta e barrar
                os pagamentos.{" "}
                <Link href={legalRoutes.affiliates} className="text-signal underline underline-offset-2">
                  Ler os termos
                </Link>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
