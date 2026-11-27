"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MatrixGlyph } from "@/components/matrix/MatrixGlyph";
import { Logo } from "@/components/ui/Logo";
import { StatusDot } from "@/components/ui/StatusDot";
import { getArea } from "@/config/areas";
import { platformNav } from "@/config/navigation";
import { routes } from "@/config/site";
import { modules } from "@/data/modules";
import { cn } from "@/lib/utils/cn";

interface PlatformSidebarProps {
  userName: string | null;
}

export function PlatformSidebar({ userName }: PlatformSidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-ink-700 bg-ink-950 lg:flex">
      <div className="flex h-(--header-h) shrink-0 items-center border-b border-ink-700 px-5">
        <Logo />
      </div>

      <nav aria-label="Plataforma" className="flex-1 overflow-y-auto px-3 py-5">
        {platformNav.map((group) => {
          const mod = modules.find((m) => m.id === group.module);
          return (
            <div key={group.label} className="mb-6">
              <p className="label-sys mb-2 flex items-center justify-between px-2 text-[0.5625rem] text-ink-500">
                <span>{group.label}</span>
                {mod && <span>{mod.code}</span>}
              </p>
              <ul>
                {group.items.map((id) => {
                  const area = getArea(id);
                  const active = pathname === area.href || pathname.startsWith(`${area.href}/`);
                  return (
                    <li key={id}>
                      <Link
                        href={area.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "group relative flex h-9 items-center gap-3 px-2 text-[0.8125rem] transition-colors",
                          active ? "bg-ink-850 text-ink-50" : "text-ink-300 hover:bg-ink-900 hover:text-ink-50",
                        )}
                      >
                        {active && <span aria-hidden="true" className="absolute inset-y-2 left-0 w-0.5 bg-signal" />}
                        <MatrixGlyph glyph={area.glyph} cell={2} gap={1} active={active} hover />
                        <span className="flex-1">{area.title}</span>
                        {area.status !== "available" && (
                          <span className="font-mono text-[0.5625rem] tracking-wider text-ink-500">BETA</span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="shrink-0 border-t border-ink-700 p-3">
        <div className="mb-3 flex gap-1">
          <Link href={routes.explore} className="label-sys flex-1 px-2 py-2 text-[0.5625rem] text-ink-400 hover:text-ink-50">
            Explorar
          </Link>
          <Link href={routes.plans} className="label-sys flex-1 px-2 py-2 text-[0.5625rem] text-ink-400 hover:text-ink-50">
            Planos
          </Link>
          <Link href={routes.home} className="label-sys flex-1 px-2 py-2 text-[0.5625rem] text-ink-400 hover:text-ink-50">
            Site
          </Link>
        </div>
        <div className="flex items-center gap-3 border border-ink-700 bg-ink-900 p-3">
          <span aria-hidden="true" className="grid size-8 shrink-0 grid-cols-2 gap-0.5 p-1.5 ring-1 ring-ink-600">
            <i className="bg-ink-400" />
            <i className="bg-ink-600" />
            <i className="bg-ink-600" />
            <i className={userName ? "bg-signal" : "bg-ink-500"} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[0.8125rem] text-ink-100">{userName ?? "Modo visitante"}</p>
            <p className="label-sys flex items-center gap-1.5 text-[0.5625rem] text-ink-500">
              <StatusDot status={userName ? "online" : "idle"} />
              {userName ? "Conectado" : "Login em breve"}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
