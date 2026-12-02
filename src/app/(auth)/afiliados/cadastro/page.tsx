import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/auth";
import { signInPath } from "@/auth/paths";
import { routes, siteConfig } from "@/config/site";
import { AffiliateSignup } from "@/features/affiliates/signup/AffiliateSignup";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Cadastro de afiliado",
  robots: { index: false, follow: false },
};

/** Cadastro do afiliado em tela cheia: 4 etapas à esquerda, cartão ao vivo à direita. */
export default async function AffiliateSignupPage() {
  const session = await getSession();
  if (!session) redirect(signInPath(routes.affiliateSignup));
  const supabase = await createClient();
  const { data } = supabase ? await supabase.rpc("affiliate_dashboard") : { data: null };
  if (data) redirect(routes.affiliatePanel);

  return (
    <div className="relative isolate min-h-svh overflow-clip">
      <div aria-hidden="true" className="bg-lines absolute inset-0 -z-10 opacity-50 [mask-image:radial-gradient(80%_70%_at_30%_40%,#000,transparent)]" />
      <div aria-hidden="true" className="absolute -right-40 -bottom-40 -z-10 size-[42rem] rounded-full bg-[radial-gradient(circle,rgb(12_90_50/0.4),transparent_65%)]" />
      <div aria-hidden="true" className="grain absolute inset-0 -z-10" />
      <AffiliateSignup userId={session.user.id} email={session.user.email} name={session.user.name} base={siteConfig.url} />
    </div>
  );
}
