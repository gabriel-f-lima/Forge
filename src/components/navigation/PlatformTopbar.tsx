"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "@/components/ui/Logo";
import { StatusDot } from "@/components/ui/StatusDot";
import { modules } from "@/data/modules";
import { routes } from "@/config/site";
import { areaFromPath } from "@/domain/areas";

export function PlatformTopbar() {
  const pathname = usePathname();
  const area = areaFromPath(pathname);
  const mod = modules.find((m) => m.id === area?.module);

  return (
    <div className="sticky top-0 z-30 flex h-(--header-h) items-center justify-between gap-4 border-b border-ink-700 bg-void/80 px-(--gutter) backdrop-blur-xl">
      <div className="flex min-w-0 items-center gap-3">
        <Link href="/" aria-label="FORGE — início" className="group lg:hidden">
          <LogoMark />
        </Link>
        <nav aria-label="Você está em" className="label-sys flex min-w-0 items-center gap-2 text-ink-500">
          <span className="hidden sm:inline">FORGE</span>
          <span aria-hidden="true" className="hidden sm:inline">
            /
          </span>
          {mod && (
            <>
              <span className="text-ink-300">{mod.name}</span>
              <span aria-hidden="true">/</span>
            </>
          )}
          <span className="truncate text-ink-50">{area?.title ?? (pathname === routes.account ? "Conta" : pathname === routes.admin ? "Administração" : "Plataforma")}</span>
        </nav>
      </div>
      <div className="flex shrink-0 items-center gap-4">
        <p className="label-sys flex items-center gap-2 text-ink-500">
          <StatusDot status="building" />
          <span className="hidden sm:inline">Plataforma em construção</span>
          <span className="sm:hidden">Beta</span>
        </p>
        <Link href={routes.account} className="label-sys border border-ink-600 px-2.5 py-1.5 text-ink-200 hover:text-ink-50 lg:hidden">
          Conta
        </Link>
      </div>
    </div>
  );
}
