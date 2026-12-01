"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AreaIcon } from "@/components/ui/AreaIcon";
import { getArea } from "@/config/areas";
import { mobileTabs, platformNav } from "@/config/navigation";
import { routes } from "@/config/site";
import { cn } from "@/lib/utils/cn";

/**
 * Navegação mobile da plataforma: barra flutuante de vidro (alcance do polegar)
 * com 4 destinos fixos e uma folha "Mais" com todas as áreas.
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
  const extra = [
    { href: routes.account, label: "Sua conta", icon: "conta" as const },
    { href: routes.plans, label: "Planos", icon: "planos" as const },
    { href: routes.explore, label: "Explorar", icon: "explorar" as const },
    { href: routes.home, label: "Site da FORGE", icon: "home" as const },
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
        <span aria-hidden="true" className="mx-auto mb-5 block h-1 w-10 rounded-full bg-white/15" />
        {platformNav.map((g) => (
          <div key={g.label} className="mb-5">
            <p className="mb-2 px-1 text-[0.6875rem] font-semibold tracking-[0.16em] text-ink-500 uppercase">{g.label}</p>
            <ul className="grid grid-cols-2 gap-2">
              {g.items.map((id) => {
                const a = getArea(id);
                const active = isActive(a.href);
                return (
                  <li key={id}>
                    <Link
                      href={a.href}
                      aria-current={active ? "page" : undefined}
                      className={cn("flex h-14 items-center gap-3 rounded-2xl border px-3.5", active ? "border-signal/40 bg-signal/[0.08]" : "border-white/[0.07] bg-white/[0.03]")}
                    >
                      <AreaIcon name={id} size={18} className={active ? "text-signal" : "text-ink-300"} />
                      <span className="min-w-0 truncate text-[0.875rem] text-ink-50">{a.title}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        <ul className="grid grid-cols-2 gap-2 border-t border-white/[0.06] pt-4">
          {extra.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="flex h-11 items-center gap-2.5 rounded-xl px-3 text-[0.8125rem] text-ink-300">
                <AreaIcon name={l.icon} size={16} />
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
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
