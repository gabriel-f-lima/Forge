"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AreaIcon } from "@/components/ui/AreaIcon";
import { LogoMark } from "@/components/ui/Logo";
import { navGroupOf } from "@/config/navigation";
import { routes } from "@/config/site";
import { areaFromPath } from "@/domain/areas";
import { cn } from "@/lib/utils/cn";

export function PlatformTopbar() {
  const pathname = usePathname();
  const area = areaFromPath(pathname);
  const group = area ? navGroupOf(area.id) : null;
  const title = area?.title ?? (pathname === routes.account ? "Conta" : pathname.startsWith(routes.admin) ? "Administração" : "Plataforma");

  return (
    <div className="sticky top-0 z-30 flex h-(--header-h) items-center justify-between gap-4 border-b border-white/[0.05] bg-void/75 px-(--gutter) backdrop-blur-xl">
      <div className="flex min-w-0 items-center gap-3">
        <Link href="/" aria-label="FORGE — início" className="group lg:hidden">
          <LogoMark />
        </Link>
        <nav aria-label="Você está em" className="flex min-w-0 items-center gap-2 text-[0.875rem]">
          {group && (
            <>
              <span className="hidden text-ink-500 sm:inline">{group}</span>
              <svg viewBox="0 0 16 16" aria-hidden="true" className="hidden size-3 text-ink-600 sm:block">
                <path d="m6 4 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </>
          )}
          <span className="truncate font-medium text-ink-50">{title}</span>
        </nav>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-warn/25 bg-warn/[0.07] px-2.5 text-[0.75rem] font-medium text-warn">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-warn" />
          Beta
        </span>
        <Link
          href={routes.account}
          aria-label="Sua conta"
          className={cn(
            "grid size-9 place-items-center rounded-full border transition-colors lg:hidden",
            pathname === routes.account ? "border-signal/50 text-signal" : "border-white/10 text-ink-200 hover:text-ink-50",
          )}
        >
          <AreaIcon name="conta" size={17} />
        </Link>
      </div>
    </div>
  );
}
