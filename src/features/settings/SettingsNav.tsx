"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AreaIcon } from "@/components/ui/AreaIcon";
import { cn } from "@/lib/utils/cn";
import { SECTIONS, SETTINGS, settingsPath } from "./sections";

/**
 * Moldura das Configurações. Na entrada, os cartões já são o menu (sem lista repetida ao lado
 * nem botões em cima no celular); dentro de uma seção, o menu aparece para trocar de seção.
 */
export function SettingsFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === SETTINGS) return <div className="mt-8">{children}</div>;
  return (
    <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:gap-10">
      <SettingsNav />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Menu das Configurações: lista ao lado no computador; botões que quebram linha no celular (sem rolagem lateral). */
export function SettingsNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Seções das configurações" className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:self-start">
      <ul className="flex flex-wrap gap-2 lg:grid lg:gap-1">
        {SECTIONS.map((s) => {
          const href = settingsPath(s.id);
          const active = pathname === href;
          return (
            <li key={s.id}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-full border px-3.5 py-2 text-[0.8125rem] transition-colors lg:gap-3 lg:rounded-xl lg:border-transparent lg:px-3 lg:py-2.5 lg:text-[0.875rem]",
                  active ? "border-signal/40 bg-signal/10 text-ink-50 lg:border-white/10 lg:bg-white/[0.06]" : "border-white/10 text-ink-300 hover:text-ink-50 lg:hover:bg-white/[0.03]",
                )}
              >
                <span className={cn("hidden lg:inline-flex", active ? "text-signal" : "text-ink-400")}>
                  <AreaIcon name={s.icon} size={17} />
                </span>
                <span className="min-w-0">
                  <span className="block">{s.label}</span>
                  <span className="hidden text-[0.75rem] text-ink-400 lg:block">{s.hint}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
