import Link from "next/link";
import { legalRoutes } from "@/config/legal";
import { Logo } from "@/components/ui/Logo";
import { StatusDot } from "@/components/ui/StatusDot";
import { areas } from "@/config/areas";
import { routes, siteConfig } from "@/config/site";
import { modules } from "@/data/modules";
import { pad } from "@/lib/utils/format";

export function SiteFooter() {
  const platform = areas.filter((a) => a.scope === "platform");
  const site = areas.filter((a) => a.scope === "site");

  return (
    <footer className="relative border-t border-ink-700 bg-void">
      <div className="container-forge grid grid-cols-1 gap-12 py-16 md:grid-cols-12 md:gap-8 md:py-20">
        <div className="md:col-span-5 lg:col-span-4">
          <Logo />
          <p className="mt-6 max-w-xs text-sm leading-relaxed text-ink-300">{siteConfig.tagline}</p>
          <p className="label-sys mt-8 flex items-center gap-2.5 text-ink-400">
            <StatusDot /> Sistema operacional · v{siteConfig.version}
          </p>
        </div>

        <nav aria-label="Rodapé" className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7 lg:col-span-8">
          <div>
            <p className="label-sys mb-4 text-ink-500">Plataforma</p>
            <ul className="space-y-2.5">
              {platform.map((a) => (
                <li key={a.id}>
                  <Link href={a.href} className="group flex items-baseline gap-2 text-sm text-ink-200 transition-colors hover:text-ink-50">
                    <span className="font-mono text-[0.625rem] text-ink-500 group-hover:text-signal">{pad(a.index)}</span>
                    {a.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="label-sys mb-4 text-ink-500">FORGE</p>
            <ul className="space-y-2.5">
              {site.map((a) => (
                <li key={a.id}>
                  <Link href={a.href} className="group flex items-baseline gap-2 text-sm text-ink-200 transition-colors hover:text-ink-50">
                    <span className="font-mono text-[0.625rem] text-ink-500 group-hover:text-signal">{pad(a.index)}</span>
                    {a.title}
                  </Link>
                </li>
              ))}
              <li>
                <Link href={routes.affiliates} className="group flex items-baseline gap-2 text-sm text-ink-200 transition-colors hover:text-ink-50">
                  <span className="font-mono text-[0.625rem] text-ink-500 group-hover:text-signal">%</span>
                  Afiliados
                </Link>
              </li>
              <li>
                <Link href={routes.system} className="group flex items-baseline gap-2 text-sm text-ink-200 transition-colors hover:text-ink-50">
                  <span className="font-mono text-[0.625rem] text-ink-500 group-hover:text-signal">DS</span>
                  Design system
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="label-sys mb-4 text-ink-500">Módulos</p>
            <ul className="space-y-2.5">
              {modules.map((m) => (
                <li key={m.id} className="flex items-baseline gap-2 font-mono text-[0.75rem] tracking-[0.08em] text-ink-300">
                  <span className="text-[0.625rem] text-ink-500">{m.code}</span>
                  {m.name}
                </li>
              ))}
            </ul>
          </div>
        </nav>
      </div>

      <div className="border-t border-ink-700">
        <div className="container-forge label-sys flex flex-col gap-2 py-5 text-ink-500 sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 FORGE · Construído para construir.</span>
          <span className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href={legalRoutes.terms} className="hover:text-ink-50">Termos</Link>
            <Link href={legalRoutes.privacy} className="hover:text-ink-50">Privacidade</Link>
            <Link href={legalRoutes.purchases} className="hover:text-ink-50">Compras e reembolso</Link>
            <Link href={legalRoutes.affiliates} className="hover:text-ink-50">Afiliados</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
