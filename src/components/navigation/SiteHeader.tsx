"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/ui/Logo";
import { routes } from "@/config/site";
import { PixelArrow } from "@/components/ui/PixelArrow";
import { CtaLink } from "@/features/landing/ui";
import { cn } from "@/lib/utils/cn";

/** Links do cabeçalho público: o caminho da venda primeiro, depois o resto. */
const NAV = [
  { href: "/#como-funciona", label: "Como funciona" },
  { href: "/#plataforma", label: "Plataforma" },
  { href: "/#sites", label: "Sites" },
  { href: routes.plans, label: "Planos" },
  { href: routes.affiliates, label: "Afiliados" },
  { href: "/biblioteca", label: "Biblioteca" },
];

/** Cabeçalho flutuante (vidro escuro, cantos arredondados) com menu em tela cheia no celular. */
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

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // "/#seção" na própria página inicial só rola até a seção: nada de baixar a página de novo
  const samePage = (href: string) => href.startsWith("/#") && pathname === "/";
  const isActive = (href: string) => !href.includes("#") && (pathname === href || pathname.startsWith(`${href}/`));

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 md:px-6 md:pt-4">
        <div
          className={cn(
            "mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 rounded-2xl border pr-2 pl-4 backdrop-blur-xl transition-[background-color,border-color,box-shadow] duration-500 md:h-15 md:pl-5",
            scrolled || open ? "border-white/10 bg-void/80 shadow-[0_20px_60px_-25px_rgb(0_0_0/0.9)]" : "border-white/[0.07] bg-void/35",
          )}
        >
          <Logo />

          <nav aria-label="Principal" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {NAV.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    prefetch={samePage(item.href) ? false : undefined}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className={cn(
                      "rounded-full px-3.5 py-2 text-[0.875rem] transition-colors",
                      isActive(item.href) ? "bg-white/[0.07] text-ink-50" : "text-ink-300 hover:bg-white/[0.04] hover:text-ink-50",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-2">
            <Link href={routes.signIn} className="hidden rounded-full px-4 py-2 text-[0.875rem] text-ink-200 transition-colors hover:text-ink-50 md:inline-block">
              Entrar
            </Link>
            <span className="hidden sm:block">
              <CtaLink href={routes.getStarted} size="sm">
                Começar
              </CtaLink>
            </span>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="menu-site"
              aria-label={open ? "Fechar menu" : "Abrir menu"}
              className="grid size-10 place-items-center rounded-full bg-ink-50 text-void transition-transform active:scale-95 lg:hidden"
            >
              <span aria-hidden="true" className="relative block h-3 w-4">
                <i className={cn("absolute left-0 block h-0.5 w-4 rounded-full bg-current transition-all duration-300", open ? "top-1.25 rotate-45" : "top-0")} />
                <i className={cn("absolute left-0 block h-0.5 w-4 rounded-full bg-current transition-all duration-300", open ? "top-1.25 -rotate-45" : "top-2.5")} />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* menu do celular: tela cheia, links grandes */}
      <div
        id="menu-site"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        aria-hidden={!open}
        inert={!open}
        className={cn(
          "bg-glow grain fixed inset-0 z-40 flex flex-col bg-void px-6 pt-28 pb-10 transition-[opacity,visibility] duration-500 lg:hidden",
          open ? "visible opacity-100" : "invisible opacity-0",
        )}
      >
        <nav aria-label="Menu" className="relative z-10">
          <ul className="grid gap-1">
            {NAV.map((item, i) => (
              <li
                key={item.href}
                className={cn("transition-[opacity,transform] duration-500 ease-(--ease-forge)", open ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0")}
                style={{ transitionDelay: open ? `${80 + i * 45}ms` : "0ms" }}
              >
                <Link href={item.href} prefetch={samePage(item.href) ? false : undefined} onClick={() => setOpen(false)} className="font-headline flex items-center justify-between border-b border-white/8 py-4 text-[2rem] text-ink-50">
                  {item.label}
                  <PixelArrow className="size-[15px] text-ink-400" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="relative z-10 mt-auto grid gap-3">
          <CtaLink href={routes.getStarted} size="lg" className="w-full">
            Começar agora
          </CtaLink>
          <Link href={routes.signIn} className="rounded-full border border-white/12 py-4 text-center text-[0.9375rem] text-ink-100">
            Já tenho conta · Entrar
          </Link>
        </div>
      </div>
    </>
  );
}
