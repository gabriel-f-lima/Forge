import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { areas } from "@/config/areas";
import { legal, legalRoutes } from "@/config/legal";
import { routes, siteConfig } from "@/config/site";
import { CtaLink } from "@/features/landing/ui";

/** Rodapé do site público: chamada, colunas por assunto e a marca grande no fim. */
export function SiteFooter() {
  const platform = areas.filter((a) => a.scope === "platform" && a.status === "available");
  const columns: { title: string; links: { href: string; label: string }[] }[] = [
    {
      title: "Produto",
      links: [
        { href: "/#como-funciona", label: "Como funciona" },
        { href: "/#plataforma", label: "Plataforma" },
        { href: "/#sites", label: "Sites de exemplo" },
        { href: routes.plans, label: "Planos" },
        { href: routes.explore, label: "Explorar" },
      ],
    },
    { title: "Plataforma", links: platform.map((a) => ({ href: a.href, label: a.title })) },
    {
      title: "FORGE",
      links: [
        { href: routes.affiliates, label: "Programa de afiliados" },
        { href: legalRoutes.terms, label: "Termos de uso" },
        { href: legalRoutes.privacy, label: "Privacidade" },
        { href: legalRoutes.purchases, label: "Compras e reembolso" },
        { href: `mailto:${legal.contactEmail}`, label: legal.contactEmail },
      ],
    },
  ];

  return (
    <footer className="relative overflow-hidden border-t border-white/[0.06] bg-void px-(--gutter) pt-20 md:pt-28">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-14 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <Logo />
            <p className="mt-6 max-w-sm text-[1.0625rem] leading-relaxed text-ink-300">
              Ache o cliente, crie o site com IA e feche a venda. Tudo num lugar só.
            </p>
            <div className="mt-8">
              <CtaLink href={routes.getStarted} size="md">
                Começar agora
              </CtaLink>
            </div>
          </div>
          <nav aria-label="Rodapé" className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            {columns.map((c) => (
              <div key={c.title}>
                <p className="eyebrow mb-5 text-ink-400">{c.title}</p>
                <ul className="grid gap-3">
                  {c.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} prefetch={l.href.startsWith("/#") ? false : undefined} className="text-[0.9375rem] break-words text-ink-200 transition-colors hover:text-signal">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-16 flex flex-col gap-3 border-t border-white/[0.06] py-6 text-[0.8125rem] text-ink-400 sm:flex-row sm:items-center sm:justify-between">
          <span>
            © {new Date().getFullYear()} {siteConfig.name} · {legal.company}
            {legal.document ? ` · ${legal.document}` : ""}
            {legal.address ? ` · ${legal.address}` : ""}
          </span>
          <span>Feito no Brasil, para quem constrói.</span>
        </div>
      </div>

      {/* marca grande cortada no fim da página */}
      <p aria-hidden="true" className="font-headline pointer-events-none -mb-[0.2em] text-center text-[24vw] leading-none text-white/[0.035] select-none">
        FORGE
      </p>
    </footer>
  );
}
