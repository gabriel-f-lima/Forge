"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { getArea } from "@/config/areas";
import { primaryNav } from "@/config/navigation";
import { routes } from "@/config/site";
import { cn } from "@/lib/utils/cn";
import { pad } from "@/lib/utils/format";
import { MenuToggleIcon, MobileMenu } from "./MobileMenu";

export function SiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);

  // fecha o menu ao navegar
  if (lastPath !== pathname) {
    setLastPath(pathname);
    if (open) setOpen(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 h-(--header-h) transition-[background-color,border-color,backdrop-filter] duration-500",
          scrolled || open ? "border-b border-ink-700/80 bg-void/75 backdrop-blur-xl" : "border-b border-transparent",
        )}
      >
        <div className="container-forge flex h-full items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <Logo />
            <span className="label-sys hidden text-ink-400 xl:inline">build {"0.1"}</span>
          </div>

          <nav aria-label="Principal" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {primaryNav.map((id) => {
                const area = getArea(id);
                const active = pathname === area.href || pathname.startsWith(`${area.href}/`);
                return (
                  <li key={id}>
                    <Link
                      href={area.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex h-9 items-center gap-2 px-3 text-[0.8125rem] transition-colors",
                        active ? "text-ink-50" : "text-ink-300 hover:text-ink-50",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "block size-1 transition-all duration-300",
                          active ? "bg-signal" : "bg-ink-600 group-hover:bg-signal",
                        )}
                      />
                      <span className="font-mono text-[0.625rem] text-ink-500">{pad(area.index)}</span>
                      {area.title}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-2 sm:gap-4">
            <Link href={routes.signIn} className="hidden text-[0.8125rem] text-ink-300 transition-colors hover:text-ink-50 md:inline">
              Entrar
            </Link>
            <span className="hidden sm:block">
              <Button href={routes.getStarted} size="sm" arrow>
                Começar
              </Button>
            </span>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              className="label-sys flex h-10 items-center gap-3 border border-ink-600 px-3 text-ink-100 lg:hidden"
            >
              <MenuToggleIcon open={open} />
              <span>{open ? "Fechar" : "Menu"}</span>
            </button>
          </div>
        </div>
      </header>
      <MobileMenu open={open} onClose={() => setOpen(false)} />
    </>
  );
}
