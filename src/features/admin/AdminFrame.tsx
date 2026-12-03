import Link from "next/link";
import { AreaIcon } from "@/components/ui/AreaIcon";
import { routes } from "@/config/site";
import { ScreenShell } from "@/features/platform/ui";
import { cn } from "@/lib/utils/cn";

const tabs = [
  { href: routes.admin, label: "Panorama", icon: "painel" },
  { href: `${routes.admin}/afiliados`, label: "Afiliados", icon: "afiliados" },
  { href: `${routes.admin}/suporte`, label: "Suporte", icon: "ajuda" },
] as const;

/** Cabeçalho comum do admin. Sem os 2 fatores, as abas não aparecem. */
export function AdminFrame({
  title,
  summary,
  current,
  children,
}: {
  title: string;
  summary?: React.ReactNode;
  current?: (typeof tabs)[number]["href"];
  children: React.ReactNode;
}) {
  return (
    <ScreenShell
      eyebrow="Administração"
      title={title}
      summary={summary}
      aside={
        current && (
          <nav aria-label="Administração" className="flex flex-wrap gap-2">
            {tabs.map((t) => {
              const on = current === t.href;
              return (
                <Link
                  key={t.href}
                  href={t.href}
                  aria-current={on ? "page" : undefined}
                  data-on={on || undefined}
                  className={cn("chip-3d inline-flex h-10 items-center gap-2 rounded-full px-4 text-[0.875rem]", on ? "text-ink-50" : "text-ink-300 hover:text-ink-50")}
                >
                  <AreaIcon name={t.icon} size={15} />
                  {t.label}
                </Link>
              );
            })}
          </nav>
        )
      }
    >
      {children}
    </ScreenShell>
  );
}
