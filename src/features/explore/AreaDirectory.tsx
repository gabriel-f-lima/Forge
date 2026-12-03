"use client";

import Link from "next/link";
import { useState } from "react";
import { AreaIcon } from "@/components/ui/AreaIcon";
import { SlideArrow } from "@/components/ui/PixelArrow";
import { statusLabels } from "@/domain/areas";
import { cn } from "@/lib/utils/cn";
import { pad } from "@/lib/utils/format";
import type { AreaDefinition, ModuleDefinition, ModuleId } from "@/types/forge";

interface AreaDirectoryProps {
  areas: AreaDefinition[];
  modules: Pick<ModuleDefinition, "id" | "name" | "code">[];
}

/** Diretório das áreas em cartões, filtrável por módulo. */
export function AreaDirectory({ areas, modules }: AreaDirectoryProps) {
  const [filter, setFilter] = useState<ModuleId | "all">("all");
  const visible = filter === "all" ? areas : areas.filter((a) => a.module === filter);
  const byModule = new Map(modules.map((m) => [m.id, m]));

  return (
    <div>
      <div role="toolbar" aria-label="Filtrar por módulo" className="no-scrollbar -mx-(--gutter) flex gap-2 overflow-x-auto px-(--gutter) py-1">
        {[{ id: "all" as const, name: "Todos" }, ...modules].map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setFilter(m.id)}
            aria-pressed={filter === m.id}
            className="chip-3d h-10 shrink-0 rounded-full px-4 text-[0.8125rem] text-ink-200 hover:text-ink-50"
          >
            {m.name}
          </button>
        ))}
      </div>

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((a) => {
          const mod = a.module ? byModule.get(a.module) : null;
          const on = a.status === "available";
          return (
            <li key={a.id} className="min-w-0">
              <Link href={a.href} className={cn("card-3d group flex h-full flex-col gap-5 rounded-[26px] p-5 md:p-6", !on && "[--tint:255_201_77]")}>
                <span className="flex items-start justify-between gap-3">
                  <span aria-hidden="true" className="tile-3d grid size-12 place-items-center rounded-2xl">
                    <AreaIcon name={a.id} size={20} />
                  </span>
                  <span className="font-headline text-[1.5rem] leading-none text-white/[0.08]">{pad(a.index)}</span>
                </span>
                <span className="min-w-0">
                  <span className="font-headline block text-[1.5rem] leading-tight text-ink-50 transition-colors group-hover:text-signal">{a.title}</span>
                  <span className="mt-2 block text-[0.875rem] leading-relaxed text-ink-400">{a.summary}</span>
                </span>
                <span className="mt-auto flex flex-wrap items-center gap-2 text-[0.75rem]">
                  <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-ink-300">{mod ? mod.name : "Site"}</span>
                  <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1", on ? "bg-signal/10 text-signal" : "bg-warn/10 text-warn")}>
                    <span aria-hidden="true" className={cn("size-1.5 rounded-full", on ? "bg-signal" : "bg-warn")} />
                    {statusLabels[a.status]}
                  </span>
                  <span className="ml-auto text-ink-500 transition-[color,transform] group-hover:translate-x-0.5 group-hover:text-signal">
                    <SlideArrow />
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
