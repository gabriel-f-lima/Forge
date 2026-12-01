"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AreaIcon } from "@/components/ui/AreaIcon";
import { Logo } from "@/components/ui/Logo";
import { getArea } from "@/config/areas";
import { platformNav } from "@/config/navigation";
import { routes } from "@/config/site";
import { cn } from "@/lib/utils/cn";

/** Menu lateral da plataforma (desktop): grupos pelo que a pessoa vai fazer, atalho para criar site e conta no rodapé. */
export function PlatformSidebar() {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-white/[0.06] bg-[#060807] lg:flex">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(80%_60%_at_20%_0%,rgb(12_90_50/0.28),transparent)]" />
      <div className="relative flex h-(--header-h) shrink-0 items-center px-5">
        <Logo />
      </div>

      <div className="relative px-3 pt-2">
        <Link
          href={`${routes.projects}#novo-site`}
          className="group flex h-11 items-center justify-between rounded-full bg-signal pr-1.5 pl-4 text-[0.875rem] font-semibold text-void shadow-[0_0_0_1px_rgb(45_255_133/0.35),0_14px_40px_-16px_rgb(45_255_133/0.7)] transition-colors hover:bg-signal-bright"
        >
          Novo site
          <span className="grid size-8 place-items-center rounded-full bg-void text-signal transition-transform duration-500 ease-(--ease-forge) group-hover:rotate-90">
            <AreaIcon name="novo" size={16} />
          </span>
        </Link>
      </div>

      <nav aria-label="Plataforma" className="relative flex-1 overflow-y-auto px-3 pt-6 pb-4">
        {platformNav.map((group) => (
          <div key={group.label} className="mb-6">
            <p className="mb-2 px-3 text-[0.6875rem] font-semibold tracking-[0.16em] text-ink-500 uppercase">{group.label}</p>
            <ul className="grid gap-0.5">
              {group.items.map((id) => {
                const area = getArea(id);
                const active = isActive(area.href);
                return (
                  <li key={id}>
                    <Link
                      href={area.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group flex h-10 items-center gap-3 rounded-xl px-3 text-[0.875rem] transition-colors",
                        active ? "bg-white/[0.07] text-ink-50 shadow-[inset_0_1px_0_rgb(255_255_255/0.06)]" : "text-ink-300 hover:bg-white/[0.04] hover:text-ink-50",
                      )}
                    >
                      <AreaIcon name={id} size={18} className={cn("transition-colors", active ? "text-signal" : "text-ink-400 group-hover:text-ink-100")} />
                      <span className="flex-1 truncate">{area.title}</span>
                      {area.status !== "available" && (
                        <span className="rounded-full border border-white/10 px-1.5 py-px text-[0.625rem] font-medium text-ink-400">Beta</span>
                      )}
                      {active && <span aria-hidden="true" className="size-1.5 rounded-full bg-signal shadow-[0_0_10px_2px_rgb(45_255_133/0.6)]" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="relative shrink-0 border-t border-white/[0.06] p-3">
        <ul className="mb-2 flex flex-wrap gap-x-3 gap-y-1 px-3 text-[0.75rem] text-ink-400">
          {[
            { href: routes.plans, label: "Planos" },
            { href: routes.affiliatePanel, label: "Afiliados" },
            { href: routes.explore, label: "Explorar" },
            { href: routes.home, label: "Site" },
          ].map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="transition-colors hover:text-ink-50">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href={routes.account}
          aria-current={pathname === routes.account ? "page" : undefined}
          className={cn(
            "group flex items-center gap-3 rounded-2xl border p-2.5 transition-colors",
            pathname === routes.account ? "border-white/15 bg-white/[0.07]" : "border-white/[0.07] bg-white/[0.03] hover:border-white/15",
          )}
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-ink-800 text-ink-200 transition-colors group-hover:text-signal">
            <AreaIcon name="conta" size={18} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[0.875rem] text-ink-50">Sua conta</span>
            <span className="block text-[0.75rem] text-ink-500">Plano, pagamentos e sair</span>
          </span>
        </Link>
      </div>
    </aside>
  );
}
