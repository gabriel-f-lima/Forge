import Link from "next/link";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { legal, legalRoutes } from "@/config/legal";

const docs = [
  { href: legalRoutes.terms, label: "Termos de uso" },
  { href: legalRoutes.privacy, label: "Política de privacidade" },
  { href: legalRoutes.purchases, label: "Compras e reembolso" },
  { href: legalRoutes.affiliates, label: "Programa de afiliados" },
];

/** Moldura dos documentos legais: título, data de atualização e navegação entre eles. */
export function LegalPage({ title, current, children }: { title: string; current: string; children: React.ReactNode }) {
  return (
    <article className="container-forge pt-[calc(var(--header-h)+4rem)] pb-20 md:pt-[calc(var(--header-h)+6rem)]">
      <div className="mx-auto max-w-3xl">
        <SectionLabel>Documentos</SectionLabel>
        <h1 className="font-display mt-6 text-display-lg text-ink-50">{title}</h1>
        <p className="label-sys mt-4 text-ink-400">Atualizado em {legal.updatedAt}</p>

        <nav aria-label="Documentos legais" className="mt-8 flex flex-wrap gap-2">
          {docs.map((d) => (
            <Link
              key={d.href}
              href={d.href}
              aria-current={d.href === current ? "page" : undefined}
              className="border border-ink-700 px-3 py-1.5 text-[0.8125rem] text-ink-300 hover:text-ink-50 aria-[current=page]:border-signal aria-[current=page]:text-ink-50"
            >
              {d.label}
            </Link>
          ))}
        </nav>

        <div className="legal mt-12">{children}</div>
      </div>
    </article>
  );
}
