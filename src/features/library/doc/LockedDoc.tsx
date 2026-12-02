import Link from "next/link";
import { signInPath } from "@/auth/paths";
import { Button } from "@/components/ui/Button";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { routes } from "@/config/site";
import { formats } from "@/content/taxonomy";
import type { LibraryDoc, LibraryIndexEntry } from "@/types/library";
import { RichText } from "@/components/content/RichText";

/** Prévia de um conteúdo dos planos: título, resumo e o que se aprende. O resto fica no servidor. */
export function LockedDoc({ doc, signedIn, open }: { doc: LibraryDoc; signedIn: boolean; open: LibraryIndexEntry[] }) {
  return (
    <div className="px-(--gutter) py-8 md:py-12">
      <article className="mx-auto max-w-3xl">
        <SectionLabel>
          <Link href="/biblioteca" className="hover:text-signal">
            Biblioteca
          </Link>{" "}
          · {formats[doc.format].label}
        </SectionLabel>
        <h1 className="font-display mt-6 text-[clamp(2rem,5vw,3.25rem)] leading-[1.05] text-ink-50">{doc.title}</h1>
        <p className="mt-5 text-lg leading-relaxed text-pretty text-ink-300">{doc.description}</p>
        <p className="mt-4 font-mono text-[0.75rem] text-ink-400">{doc.minutes} min de leitura</p>

        {doc.learn.length > 0 && (
          <section aria-labelledby="aprender" className="mt-10 border border-ink-700 bg-ink-950 p-5 md:p-6">
            <h2 id="aprender" className="label-sys text-[0.625rem] text-ink-400">
              O que você vai aprender
            </h2>
            <ul className="mt-4 grid gap-2.5">
              {doc.learn.map((item) => (
                <li key={item} className="flex gap-3 text-[0.9375rem] leading-relaxed text-ink-200">
                  <i aria-hidden="true" className="mt-2.5 block size-1.5 shrink-0 bg-signal" />
                  <RichText text={item} />
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="assinar" className="mt-6 border border-signal/40 bg-signal-ghost p-5 md:p-6">
          <h2 id="assinar" className="text-lg font-medium text-ink-50">
            Conteúdo completo nos planos Builder e Forge
          </h2>
          <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-300">
            {signedIn
              ? "Assine para ler o passo a passo, os exemplos, os erros comuns e o checklist."
              : "Entre na sua conta e assine para ler o passo a passo, os exemplos, os erros comuns e o checklist."}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button href={routes.plans} arrow>
              Ver planos
            </Button>
            {!signedIn && (
              <Button href={signInPath(`/biblioteca/${doc.slug}`)} variant="secondary">
                Entrar
              </Button>
            )}
          </div>
        </section>

        {open.length > 0 && (
          <section aria-labelledby="abertos" className="mt-12">
            <h2 id="abertos" className="label-sys mb-4 text-ink-400">
              Comece pelos guias abertos
            </h2>
            <ul className="border-t border-ink-700">
              {open.map((e) => (
                <li key={e.slug} className="border-b border-ink-700">
                  <Link href={`/biblioteca/${e.slug}`} className="flex items-center justify-between gap-4 py-3.5 text-ink-100 hover:text-signal">
                    {e.title}
                    <span className="font-mono text-[0.6875rem] text-ink-400">{e.minutes} min</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>
    </div>
  );
}
