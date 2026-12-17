"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { AreaIcon } from "@/components/ui/AreaIcon";
import { PixelArrow } from "@/components/ui/PixelArrow";
import { Logo, LogoMark } from "@/components/ui/Logo";
import { getArea } from "@/config/areas";
import { platformNav } from "@/config/navigation";
import { routes } from "@/config/site";
import { MENU_KEY } from "@/features/platform/privacy-boot";
import { cn } from "@/lib/utils/cn";

/** Estado do menu: o atributo no <html> (posto antes de pintar) é a fonte única. */
const root = () => document.documentElement;
function subscribe(onChange: () => void) {
  const mo = new MutationObserver(onChange);
  mo.observe(root(), { attributes: true, attributeFilter: ["data-sb"] });
  return () => mo.disconnect();
}
const isMini = () => root().dataset.sb === "mini";

function setMini(mini: boolean) {
  if (mini) root().dataset.sb = "mini";
  else delete root().dataset.sb;
  try {
    if (mini) localStorage.setItem(MENU_KEY, "mini");
    else localStorage.removeItem(MENU_KEY);
  } catch {
    // sem armazenamento: vale só até recarregar
  }
}

/** Nome que aparece ao lado do ícone com o menu recolhido (o nome acessível continua no link). */
function Tip({ children }: { children: React.ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-1/2 left-full z-50 ml-3 hidden -translate-x-1 -translate-y-1/2 rounded-lg border border-white/10 bg-ink-900 px-2.5 py-1 text-[0.75rem] font-normal tracking-normal whitespace-nowrap text-ink-50 [text-shadow:none] opacity-0 shadow-[0_10px_30px_-10px_rgb(0_0_0/0.9)] transition-[opacity,translate] duration-150 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 sb-mini:block"
    >
      {children}
    </span>
  );
}

/**
 * Menu lateral da plataforma (computador): grupos pelo que a pessoa vai fazer, atalho para criar site e
 * conta no rodapé. Pode ser recolhido para só os ícones (fica lembrado neste navegador).
 */
export function PlatformSidebar() {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const mini = useSyncExternalStore(subscribe, isMini, () => false);
  const accountOn = pathname.startsWith(routes.account);

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-(--sb-w) flex-col border-r border-white/[0.06] bg-[#060807] transition-[width] duration-200 ease-out motion-reduce:transition-none lg:flex">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-64 overflow-hidden bg-[radial-gradient(80%_60%_at_20%_0%,rgb(12_90_50/0.28),transparent)]" />
      <div className="relative flex h-(--header-h) shrink-0 items-center px-5 sb-mini:justify-center sb-mini:px-0">
        <Logo className="sb-mini:hidden" />
        <Link href="/" aria-label="FORGE — início" className="group hidden sb-mini:inline-flex">
          <LogoMark size={22} />
        </Link>
        {/* puxador na borda: recolhe/abre o menu */}
        <button
          type="button"
          onClick={() => setMini(!mini)}
          aria-expanded={!mini}
          aria-label={mini ? "Expandir menu" : "Recolher menu"}
          title={mini ? "Expandir menu" : "Recolher menu"}
          className="absolute top-1/2 -right-3.5 z-10 grid size-7 -translate-y-1/2 place-items-center rounded-full border border-white/12 bg-[#0b0f0c] text-ink-300 shadow-[0_6px_16px_-6px_rgb(0_0_0/0.9)] transition-colors hover:border-signal/50 hover:text-signal"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className={cn("size-3.5 transition-transform duration-200", mini && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 3.5 5.5 8l4.5 4.5" />
          </svg>
        </button>
      </div>

      <div className="relative px-3 pt-2 sb-mini:px-0">
        <Link
          href={`${routes.projects}#novo-site`}
          className="btn-forge group relative h-11 w-full justify-between px-4 text-[0.875rem] [--cut:9px] sb-mini:mx-auto sb-mini:flex sb-mini:w-11 sb-mini:justify-center sb-mini:px-0"
        >
          <span className="sb-mini:sr-only">Novo site</span>
          <PixelArrow shape="plus" className="size-[10px]" />
          <Tip>Novo site</Tip>
        </Link>
      </div>

      {/* recolhido, o menu não rola: o nome de cada item sai para fora, ao lado do ícone */}
      <nav aria-label="Plataforma" className="relative flex-1 overflow-y-auto px-3 pt-6 pb-4 sb-mini:overflow-visible sb-mini:px-0 sb-mini:pt-4">
        {platformNav.map((group, i) => (
          <div key={group.label} className={cn("mb-6 sb-mini:mb-3", i > 0 && "sb-mini:border-t sb-mini:border-white/[0.06] sb-mini:pt-3")}>
            <p className="mb-2 px-3 text-[0.6875rem] font-semibold tracking-[0.16em] text-ink-400 uppercase sb-mini:sr-only">{group.label}</p>
            <ul className="grid gap-1 sb-mini:justify-items-center sb-mini:gap-1.5">
              {group.items.map((id) => {
                const area = getArea(id);
                const active = isActive(area.href);
                return (
                  <li key={id}>
                    <Link
                      href={area.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex h-11 items-center gap-3 rounded-xl px-1.5 text-[0.875rem] transition-colors sb-mini:size-11 sb-mini:bg-transparent sb-mini:p-0",
                        active ? "bg-white/[0.05] text-ink-50" : "text-ink-300 hover:bg-white/[0.03] hover:text-ink-50",
                      )}
                    >
                      {/* cada ícone é um botão com relevo, como os da plataforma; o ativo fica aceso em verde */}
                      <span
                        aria-hidden="true"
                        className={cn(active ? "btn-forge" : "btn-forge btn-line", "size-8 shrink-0 [--cut:5px] sb-mini:size-11 sb-mini:[--cut:9px]")}
                      >
                        <AreaIcon name={id} size={17} className={cn("transition-colors", !active && "text-ink-300 group-hover:text-ink-50")} />
                      </span>
                      <span className="flex-1 truncate sb-mini:sr-only">{area.title}</span>
                      {area.status !== "available" && (
                        <span className="mr-1.5 rounded-full border border-white/10 px-1.5 py-px text-[0.625rem] font-medium text-ink-400 sb-mini:hidden">Beta</span>
                      )}
                      <Tip>
                        {area.title}
                        {area.status !== "available" && " · Beta"}
                      </Tip>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="relative shrink-0 border-t border-white/[0.06] p-3 sb-mini:px-0">
        <ul className="mb-2 flex flex-wrap gap-x-3 gap-y-1 px-3 text-[0.75rem] text-ink-400 sb-mini:hidden">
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
          aria-current={accountOn ? "page" : undefined}
          className={cn(
            "group relative flex items-center gap-3 rounded-2xl border p-2.5 transition-colors sb-mini:mx-auto sb-mini:w-max sb-mini:border-transparent sb-mini:bg-transparent sb-mini:p-0",
            accountOn ? "border-white/15 bg-white/[0.07]" : "border-white/[0.07] bg-white/[0.03] hover:border-white/15",
          )}
        >
          <span aria-hidden="true" className={cn(accountOn ? "btn-forge" : "btn-forge btn-line", "size-9 shrink-0 [--cut:7px] sb-mini:size-11 sb-mini:[--cut:9px]")}>
            <AreaIcon name="conta" size={18} className={cn("transition-colors", !accountOn && "text-ink-300 group-hover:text-ink-50")} />
          </span>
          <span className="min-w-0 flex-1 sb-mini:sr-only">
            <span className="block text-[0.875rem] text-ink-50">Configurações</span>
            <span className="block text-[0.75rem] text-ink-400">Perfil, plano, privacidade e suporte</span>
          </span>
          <Tip>Configurações</Tip>
        </Link>
      </div>
    </aside>
  );
}
