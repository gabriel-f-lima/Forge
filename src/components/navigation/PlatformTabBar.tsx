"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AreaIcon } from "@/components/ui/AreaIcon";
import { getArea } from "@/config/areas";
import { areaHints, mobileTabs, platformNav } from "@/config/navigation";
import { routes } from "@/config/site";
import { signOut } from "@/auth/actions";
import { clearSavedSearches } from "@/features/prospect/saved-search";
import { cn } from "@/lib/utils/cn";

/**
 * Navegação mobile da plataforma: barra flutuante de vidro (alcance do polegar)
 * com 4 destinos fixos e uma folha "Mais": todas as áreas por grupo, com uma
 * linha do que cada uma faz, e os atalhos da conta (inclusive sair).
 */
export function PlatformTabBar() {
  const pathname = usePathname();
  const [sheet, setSheet] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    if (sheet) setSheet(false);
  }

  useEffect(() => {
    if (!sheet) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSheet(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sheet]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const moreActive = !mobileTabs.some((id) => isActive(getArea(id).href));
  const account = [
    { href: routes.account, label: "Configurações", hint: "Perfil, plano, privacidade e suporte", icon: "conta" as const },
    { href: routes.affiliatePanel, label: "Afiliados", hint: "Seu link e comissões", icon: "afiliados" as const },
    { href: routes.plans, label: "Planos", hint: "Compare e assine", icon: "planos" as const },
    { href: routes.explore, label: "Explorar", hint: "Tudo o que a FORGE faz", icon: "explorar" as const },
  ];

  return (
    <>
      <div
        className={cn(
          "fixed inset-0 z-40 bg-void/70 backdrop-blur-sm transition-opacity duration-300 lg:hidden",
          sheet ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={() => setSheet(false)}
        aria-hidden="true"
      />
      <div
        id="platform-more"
        role="dialog"
        aria-label="Todas as áreas"
        aria-hidden={!sheet}
        inert={!sheet}
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 max-h-[82svh] overflow-y-auto rounded-t-[28px] border-t border-white/10 bg-[#0b0e0c] px-4 pt-3 pb-[calc(6.5rem+env(safe-area-inset-bottom))] transition-transform duration-500 ease-(--ease-forge) lg:hidden",
          sheet ? "translate-y-0" : "translate-y-full",
        )}
      >
        <span aria-hidden="true" className="mx-auto mb-4 block h-1 w-10 rounded-full bg-white/15" />
        <div className="mb-5 flex items-center justify-between gap-3 px-1">
          <p className="text-[1.0625rem] font-semibold text-ink-50">Todas as áreas</p>
          <button
            type="button"
            onClick={() => setSheet(false)}
            className="grid size-10 place-items-center rounded-full border border-white/10 text-ink-300 transition-colors hover:text-ink-50"
            aria-label="Fechar"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="m3.5 3.5 9 9m0-9-9 9" />
            </svg>
          </button>
        </div>
        {platformNav.map((g) => (
          <div key={g.label} className="mb-5">
            <p className="mb-2 px-1 text-[0.75rem] font-semibold tracking-[0.14em] text-ink-300 uppercase">{g.label}</p>
            <ul className="grid grid-cols-2 gap-2">
              {g.items.map((id) => {
                const a = getArea(id);
                const active = isActive(a.href);
                return (
                  <li key={id}>
                    <Link
                      href={a.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-[4.25rem] items-start gap-3 rounded-2xl border p-3",
                        active ? "border-signal/40 bg-signal/[0.08]" : "border-white/[0.07] bg-white/[0.03]",
                      )}
                    >
                      <AreaIcon name={id} size={18} className={cn("mt-0.5 shrink-0", active ? "text-signal" : "text-ink-300")} />
                      <span className="min-w-0">
                        <span className="block truncate text-[0.875rem] font-medium text-ink-50">{a.title}</span>
                        {areaHints[id] && <span className="mt-0.5 block text-[0.75rem] leading-snug text-ink-300">{areaHints[id]}</span>}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        <p className="mb-2 px-1 text-[0.75rem] font-semibold tracking-[0.14em] text-ink-300 uppercase">Sua conta</p>
        <ul className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.03]">
          {account.map((l) => (
            <li key={l.href}>
              <Link href={l.href} aria-current={isActive(l.href) ? "page" : undefined} className="flex min-h-12 items-center gap-3 px-3.5 py-2.5">
                <AreaIcon name={l.icon} size={17} className="shrink-0 text-ink-300" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.875rem] text-ink-50">{l.label}</span>
                  <span className="block text-[0.75rem] text-ink-300">{l.hint}</span>
                </span>
                <span aria-hidden="true" className="text-ink-400">
                  ›
                </span>
              </Link>
            </li>
          ))}
          <li>
            <form action={signOut} onSubmit={() => clearSavedSearches()}>
              <button type="submit" className="flex min-h-12 w-full items-center gap-3 px-3.5 py-2.5 text-left text-[0.875rem] text-[#ff8f8f]">
                <AreaIcon name="sair" size={17} className="shrink-0" />
                Sair da conta
              </button>
            </form>
          </li>
        </ul>
        <Link href={routes.home} className="mt-4 flex h-11 items-center justify-center gap-2 text-[0.8125rem] text-ink-300">
          <AreaIcon name="home" size={15} />
          Ir para o site da FORGE
        </Link>
      </div>

      <nav
        aria-label="Plataforma"
        className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-50 rounded-[22px] border border-white/10 bg-[#0d100e]/95 shadow-[0_20px_60px_-20px_rgb(0_0_0/0.9)] backdrop-blur-xl lg:hidden"
      >
        <ul className="grid h-16 grid-cols-5 px-1">
          {mobileTabs.map((id) => {
            const area = getArea(id);
            const active = isActive(area.href);
            return (
              <li key={id}>
                <Link href={area.href} aria-current={active ? "page" : undefined} className="flex h-full flex-col items-center justify-center gap-1">
                  <span className={cn("grid h-7 w-12 place-items-center rounded-full transition-colors", active ? "bg-signal/15 text-signal" : "text-ink-400")}>
                    <AreaIcon name={id} size={19} />
                  </span>
                  <span className={cn("text-[0.6875rem]", active ? "font-medium text-ink-50" : "text-ink-400")}>{area.short}</span>
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setSheet((v) => !v)}
              aria-expanded={sheet}
              aria-controls="platform-more"
              className="flex h-full w-full flex-col items-center justify-center gap-1"
            >
              <span className={cn("grid h-7 w-12 place-items-center rounded-full transition-colors", sheet || moreActive ? "bg-signal/15 text-signal" : "text-ink-400")}>
                <AreaIcon name="mais" size={19} />
              </span>
              <span className={cn("text-[0.6875rem]", sheet || moreActive ? "font-medium text-ink-50" : "text-ink-400")}>Mais</span>
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}
