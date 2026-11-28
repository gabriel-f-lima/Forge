"use client";

import Link from "next/link";
import { useEffect, type CSSProperties } from "react";
import { Button } from "@/components/ui/Button";
import { areas } from "@/config/areas";
import { routes } from "@/config/site";
import { statusLabels } from "@/domain/areas";
import { seeded } from "@/lib/matrix/painter";
import { cn } from "@/lib/utils/cn";
import { pad } from "@/lib/utils/format";

const CELLS = 8 * 24;
const rand = seeded(42);
const DELAYS = Array.from({ length: CELLS }, () => Math.round(rand() * 260));

/** Ícone 3x3 que se reorganiza em um "X" de quadrados. */
export function MenuToggleIcon({ open }: { open: boolean }) {
  const closed = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const cross = [0, 2, 4, 6, 8];
  return (
    <span aria-hidden="true" className="grid grid-cols-3 gap-[2px]">
      {closed.map((i) => (
        <i
          key={i}
          className={cn(
            "block size-[3px] transition-[opacity,background-color] duration-300",
            open ? (cross.includes(i) ? "bg-signal" : "opacity-0") : i === 4 ? "bg-signal" : "bg-ink-100",
          )}
          style={{ transitionDelay: `${i * 25}ms` }}
        />
      ))}
    </span>
  );
}

/**
 * Menu mobile em tela cheia. Abre com uma transição de quadrados que
 * cobrem a tela e então revelam o índice completo da plataforma.
 */
export function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <div
      id="mobile-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      aria-hidden={!open}
      inert={!open}
      className={cn(
        "fixed inset-x-0 top-(--header-h) bottom-0 z-40 transition-[visibility] lg:hidden",
        open ? "visible delay-0" : "invisible delay-500",
      )}
    >
      <div aria-hidden="true" className="absolute inset-0 grid grid-cols-8 content-start overflow-hidden">
        {DELAYS.map((d, i) => (
          <i
            key={i}
            className={cn(
              "block aspect-square bg-ink-950 transition-opacity duration-200",
              open ? "opacity-100" : "opacity-0",
            )}
            style={{ transitionDelay: `${open ? d : d * 0.6}ms` } as CSSProperties}
          />
        ))}
      </div>

      <div
        className={cn(
          "relative flex h-full flex-col overflow-y-auto transition-[opacity,transform] duration-500 ease-(--ease-forge)",
          open ? "translate-y-0 opacity-100 delay-200" : "translate-y-3 opacity-0",
        )}
      >
        <nav aria-label="Todas as áreas" className="container-forge flex-1 pt-6 pb-8">
          <p className="label-sys mb-4 text-ink-400">Índice do sistema · {areas.length} áreas</p>
          <ul className="border-t border-ink-700">
            {areas.map((area) => (
              <li key={area.id} className="border-b border-ink-700">
                <Link href={area.href} onClick={onClose} className="group flex items-center gap-4 py-3.5">
                  <span className="w-6 font-mono text-[0.6875rem] text-ink-500">{pad(area.index)}</span>
                  <span className="font-display flex-1 text-[1.6rem] leading-none text-ink-50 transition-colors group-hover:text-signal">
                    {area.title}
                  </span>
                  <span
                    className={cn(
                      "label-sys text-[0.5625rem]",
                      area.status === "available" ? "text-signal" : "text-ink-500",
                    )}
                  >
                    {statusLabels[area.status]}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="container-forge sticky bottom-0 border-t border-ink-700 bg-ink-950 py-4">
          <Button href={routes.getStarted} size="lg" arrow className="w-full" onClick={onClose}>
            Começar a construir
          </Button>
        </div>
      </div>
    </div>
  );
}
