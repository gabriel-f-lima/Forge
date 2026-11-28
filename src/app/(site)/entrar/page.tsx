import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/auth";
import { safeNext } from "@/auth/paths";
import { Corners } from "@/components/matrix/Corners";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { EmailSignIn } from "@/features/auth/EmailSignIn";
import Link from "next/link";
import { legalRoutes } from "@/config/legal";

export const metadata: Metadata = {
  title: "Entrar",
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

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
      : null;

  return (
    <section className="container-forge flex min-h-svh items-center justify-center pt-[calc(var(--header-h)+3rem)] pb-16">
      <div className="relative w-full max-w-md border border-ink-700 bg-ink-950 p-6 sm:p-10">
        <Corners size={6} active />
        <SectionLabel>Acesso</SectionLabel>
        <h1 className="font-display mt-6 text-3xl text-ink-50 sm:text-4xl">Entre na FORGE</h1>
        <p className="mt-3 text-sm leading-relaxed text-pretty text-ink-400">
          Sem senha: use sua conta Google ou receba um código de uso único no seu e-mail.
        </p>

        {notice && (
          <p role="status" className="mt-6 border border-ink-600 bg-ink-900 px-4 py-3 text-[0.8125rem] leading-relaxed text-ink-200">
            {notice}
          </p>
        )}

        {error && (
          <p role="alert" className="mt-6 border border-danger/40 bg-danger/5 px-4 py-3 text-[0.8125rem] text-danger">
            {error}
            {reason && <span className="mt-1 block font-mono text-[0.6875rem] text-danger/80">Código: {reason}</span>}
          </p>
        )}

        {/* link comum (sem prefetch): a rota inicia o fluxo OAuth e sai do site */}
        <a
          href={`/auth/google?next=${encodeURIComponent(next)}`}
          className="mt-8 flex h-12 w-full items-center justify-center gap-3 bg-ink-50 text-[0.9375rem] font-medium text-void transition-colors hover:bg-white"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]">
            <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8Z" />
            <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z" />
            <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z" />
            <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A11.5 11.5 0 0 0 12 0 12 12 0 0 0 1.3 6.6l4 3.1c.9-2.8 3.6-4.9 6.7-4.9Z" />
          </svg>
          Continuar com Google
        </a>

        <div aria-hidden="true" className="label-sys my-6 flex items-center gap-4 text-[0.5625rem] text-ink-500">
          <span className="h-px flex-1 bg-ink-700" />
          ou
          <span className="h-px flex-1 bg-ink-700" />
        </div>

        <EmailSignIn next={next} />

        <p className="mt-6 text-xs leading-relaxed text-ink-500">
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
      </div>
    </section>
  );
}
