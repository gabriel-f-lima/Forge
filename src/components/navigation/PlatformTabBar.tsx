"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { MatrixGlyph } from "@/components/matrix/MatrixGlyph";
import { areas, getArea } from "@/config/areas";
import { mobileTabs } from "@/config/navigation";
import { cn } from "@/lib/utils/cn";
import { pad } from "@/lib/utils/format";

/**
 * Navegação mobile da plataforma: tab bar inferior (alcance do polegar)
 * com 4 destinos fixos e uma folha "Mais" com o índice completo.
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
          "fixed inset-x-0 bottom-0 z-50 max-h-[80svh] overflow-y-auto border-t border-ink-600 bg-ink-950 pb-[calc(4.5rem+env(safe-area-inset-bottom))] transition-transform duration-500 ease-(--ease-forge) lg:hidden",
          sheet ? "translate-y-0" : "translate-y-full",
        )}
      >
        <div className="mx-auto mt-3 mb-4 flex justify-center gap-1" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <i key={i} className={cn("block size-1", i === 2 ? "bg-signal" : "bg-ink-600")} />
          ))}
        </div>
        <ul className="grid grid-cols-2 gap-px bg-ink-700 px-0">
          {areas.map((a) => (
            <li key={a.id} className="bg-ink-950">
              <Link href={a.href} className="flex items-center gap-3 px-4 py-3.5">
                <MatrixGlyph glyph={a.glyph} cell={3} gap={1} active={isActive(a.href) && a.href !== "/"} />
                <span className="min-w-0">
                  <span className="block font-mono text-[0.5625rem] text-ink-500">{pad(a.index)}</span>
                  <span className="block truncate text-sm text-ink-100">{a.title}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <nav
        aria-label="Plataforma"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-ink-700 bg-ink-950/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        <ul className="grid h-16 grid-cols-5">
          {mobileTabs.map((id) => {
            const area = getArea(id);
            const active = isActive(area.href);
            return (
              <li key={id}>
                <Link
                  href={area.href}
                  aria-current={active ? "page" : undefined}
                  className="flex h-full flex-col items-center justify-center gap-1.5"
                >
                  <MatrixGlyph glyph={area.glyph} cell={3} gap={1} active={active} />
                  <span className={cn("text-[0.6875rem]", active ? "text-ink-50" : "text-ink-400")}>{area.short}</span>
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
              className="flex h-full w-full flex-col items-center justify-center gap-1.5"
            >
              <span aria-hidden="true" className="grid grid-cols-3 gap-[2px] p-[2px]">
                {Array.from({ length: 9 }, (_, i) => (
                  <i
                    key={i}
                    className={cn("block size-[4px]", sheet || moreActive ? (i === 4 ? "bg-signal" : "bg-ink-100") : "bg-ink-500")}
                  />
                ))}
              </span>
              <span className={cn("text-[0.6875rem]", sheet || moreActive ? "text-ink-50" : "text-ink-400")}>Mais</span>
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}
