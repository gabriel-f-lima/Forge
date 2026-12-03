import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/auth";
import { safeNext } from "@/auth/paths";
import { Logo } from "@/components/ui/Logo";
import { legalRoutes } from "@/config/legal";
import { EmailSignIn } from "@/features/auth/EmailSignIn";
import { MoltenPanel } from "@/features/auth/MoltenPanel";
import { turnstileEnabled, turnstileSiteKey } from "@/lib/security/turnstile";

export const metadata: Metadata = {
  title: "Entrar",
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Saudação pela hora de Brasília (a página é renderizada no servidor). */
function greeting(now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hourCycle: "h23", timeZone: "America/Sao_Paulo" }).format(now));
  return hour < 5 ? "Boa noite" : hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
}

export default async function SignInPage({ searchParams }: Props) {
  const params = await searchParams;
  const next = safeNext(params.next);
  if (await getSession()) redirect(next);

  const error =
    params.erro === "google"
      ? "Não foi possível entrar com o Google. Tente de novo ou use o código por e-mail."
      : params.erro === "indisponivel"
        ? "O login ainda não está disponível. Tente novamente mais tarde."
        : null;
  // código técnico já filtrado no retorno do Google (só [a-z_])
  const reason = typeof params.motivo === "string" && /^[a-z_]{1,40}$/.test(params.motivo) ? params.motivo : null;
  const notice =
    params.aviso === "exclusao"
      ? "Sua conta foi desativada e será excluída em 15 dias. Para cancelar a exclusão, basta entrar novamente."
      : params.aviso === "saiu"
        ? "Pronto: você saiu da conta em todos os aparelhos."
        : null;
  const siteKey = turnstileEnabled() ? turnstileSiteKey() : null;

  return (
    <div className="relative isolate min-h-svh overflow-clip">
      {/* fundo: grade fina, brilho de brasa e grão */}
      <div aria-hidden="true" className="bg-lines absolute inset-0 -z-10 opacity-50 [mask-image:radial-gradient(80%_70%_at_30%_40%,#000,transparent)]" />
      <div aria-hidden="true" className="absolute -bottom-40 -left-40 -z-10 size-[42rem] rounded-full bg-[radial-gradient(circle,rgb(12_90_50/0.45),transparent_65%)]" />
      <div aria-hidden="true" className="grain absolute inset-0 -z-10" />

      <div className="mx-auto grid min-h-svh max-w-[1520px] grid-cols-1 gap-3 p-3 sm:p-4 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-4 lg:p-5 lg:short:gap-3 lg:short:p-3">
        <section className="relative flex min-w-0 flex-col overflow-hidden rounded-[34px] border border-white/[0.08] bg-[linear-gradient(180deg,#0f1411,#070908)] px-5 py-5 shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_40px_100px_-50px_rgb(0_0_0/0.9)] sm:px-10 sm:py-7 lg:px-14 lg:py-9 lg:short:py-5 lg:shorter:py-3">
          {/* pontos de malha e o canto aceso (marca de forja) */}
          <div aria-hidden="true" className="bg-matrix pointer-events-none absolute inset-0 opacity-40 [--m-size:22px] [mask-image:linear-gradient(180deg,#000,transparent_45%)]" />
          <svg aria-hidden="true" viewBox="0 0 64 64" className="pointer-events-none absolute top-0 left-0 size-16 text-signal">
            <path d="M1 34V14L14 1h20" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M1 14 14 1" stroke="currentColor" strokeWidth="1.5" className="drop-shadow-[0_0_6px_rgb(45_255_133/0.9)]" />
          </svg>
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-signal/0 via-signal/50 to-signal/0" />

          <div className="relative flex items-center justify-between gap-4">
            <Logo />
            <Link href="/" className="group inline-flex items-center gap-2 rounded-full border border-white/10 px-3.5 py-1.5 text-[0.8125rem] text-ink-300 transition-colors hover:border-white/20 hover:text-ink-50">
              <span aria-hidden="true" className="transition-transform group-hover:-translate-x-0.5">
                ←
              </span>
              Voltar ao site
            </Link>
          </div>

          <div className="relative mt-5 h-40 lg:hidden">
            <MoltenPanel protectedBy={Boolean(siteKey)} compact />
          </div>

          <div className="relative flex flex-1 items-center justify-center py-8 lg:py-14 lg:short:py-4 lg:shorter:py-2">
            <div className="w-full max-w-[27rem]">
              <EmailSignIn
                next={next}
                greeting={greeting()}
                googleHref={`/auth/google?next=${encodeURIComponent(next)}`}
                turnstileSiteKey={siteKey}
                notice={notice}
                error={error}
                reason={reason}
              />
            </div>
          </div>

          <p className="relative mx-auto max-w-[27rem] text-center lg:shorter:max-w-[34rem] text-[0.75rem] leading-relaxed text-ink-400">
            Ao entrar, você concorda com os{" "}
            <Link href={legalRoutes.terms} className="text-ink-300 underline underline-offset-2 hover:text-ink-50">
              Termos de uso
            </Link>{" "}
            e a{" "}
            <Link href={legalRoutes.privacy} className="text-ink-300 underline underline-offset-2 hover:text-ink-50">
              Política de privacidade
            </Link>
            .
          </p>
        </section>

        <aside aria-label="Sobre a FORGE" className="hidden min-h-[calc(100svh-2.5rem)] lg:block lg:short:min-h-[calc(100svh-1.5rem)]">
          <MoltenPanel protectedBy={Boolean(siteKey)} />
        </aside>
      </div>
    </div>
  );
}
