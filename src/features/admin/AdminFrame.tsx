import Link from "next/link";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { routes } from "@/config/site";
import { cn } from "@/lib/utils/cn";

const tabs = [
  { href: routes.admin, label: "Panorama" },
  { href: `${routes.admin}/afiliados`, label: "Afiliados" },
  { href: `${routes.admin}/suporte`, label: "Suporte" },
] as const;

/** Cabeçalho comum do admin. Sem os 2 fatores, as abas não aparecem. */
export function AdminFrame({ title, current, children }: { title: string; current?: (typeof tabs)[number]["href"]; children: React.ReactNode }) {
  return (
    <div className="px-(--gutter) py-8 md:py-12 lg:py-14">
      <div className="mx-auto max-w-6xl">
        <SectionLabel>Administração</SectionLabel>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <h1 className="font-display text-display-lg text-ink-50">{title}</h1>
          {current && (
            <nav aria-label="Administração" className="flex gap-1 border border-ink-700 p-1">
              {tabs.map((t) => (
                <Link
                  key={t.href}
                  href={t.href}
                  aria-current={current === t.href ? "page" : undefined}
                  className={cn("px-4 py-2 text-[0.8125rem] transition-colors", current === t.href ? "bg-ink-800 text-ink-50" : "text-ink-400 hover:text-ink-100")}
                >
                  {t.label}
                </Link>
              ))}
            </nav>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}
