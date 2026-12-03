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
    <div className="relative isolate px-(--gutter) py-8 md:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(60%_70%_at_30%_0%,rgb(12_90_50/0.32),transparent_75%)]" />
      <article className="mx-auto max-w-3xl">
        <SectionLabel>
          <Link href="/biblioteca" className="hover:text-signal">
            Biblioteca
          </Link>{" "}
          · {formats[doc.format].label}
        </SectionLabel>
        <h1 className="font-headline mt-5 text-[clamp(2rem,4.4vw,3.25rem)] text-balance text-ink-50">{doc.title}</h1>
        <p className="mt-4 text-[1.0625rem] leading-relaxed text-pretty text-ink-300">{doc.description}</p>
        <p className="mt-4 inline-flex h-7 items-center rounded-full bg-white/[0.06] px-3 text-[0.75rem] text-ink-300">{doc.minutes} min de leitura</p>

        {doc.learn.length > 0 && (
          <section aria-labelledby="aprender" className="card-3d mt-8 rounded-[24px] p-5 md:p-6">
            <h2 id="aprender" className="text-[0.9375rem] font-semibold text-ink-50">
              O que você vai aprender
            </h2>
            <ul className="mt-4 grid gap-2.5">
              {doc.learn.map((item) => (
                <li key={item} className="flex gap-3 text-[0.9375rem] leading-relaxed text-ink-200">
                  <i aria-hidden="true" className="mt-2.5 block size-1.5 shrink-0 rounded-full bg-signal shadow-[0_0_8px_rgb(45_255_133/0.7)]" />
                  <RichText text={item} />
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="assinar" className="panel-forge mt-4 rounded-[24px] p-5 md:p-7">
          <h2 id="assinar" className="font-headline text-[1.5rem] text-white">
            Conteúdo completo nos planos Explorer, Builder e Forge
          </h2>
          <p className="mt-2 text-[0.9375rem] leading-relaxed text-[#d7ffe8]/85">
            {signedIn
              ? "Assine para ler o passo a passo, os exemplos, os erros comuns e o checklist."
              : "Entre na sua conta e assine para ler o passo a passo, os exemplos, os erros comuns e o checklist."}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button href={routes.plans} arrow>
              Ver planos
            </Button>
            {!signedIn && (
              <Button href={signInPath(`/biblioteca/${doc.slug}`)} variant="dark">
                Entrar
              </Button>
            )}
          </div>
        </section>

        {open.length > 0 && (
          <section aria-labelledby="abertos" className="mt-12">
            <h2 id="abertos" className="mb-3 text-[1.125rem] font-semibold text-ink-50">
              Comece pelos guias abertos
            </h2>
            <ul className="grid gap-2">
              {open.map((e) => (
                <li key={e.slug}>
                  <Link href={`/biblioteca/${e.slug}`} className="row-3d flex items-center justify-between gap-4 rounded-2xl px-4 py-3.5 text-ink-100 hover:text-signal">
                    {e.title}
                    <span className="text-[0.75rem] text-ink-400 tabular-nums">{e.minutes} min</span>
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
