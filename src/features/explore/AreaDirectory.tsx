"use client";

import Link from "next/link";
import { useState } from "react";
import { MatrixGlyph } from "@/components/matrix/MatrixGlyph";
import { PixelArrow } from "@/components/ui/PixelArrow";
import { statusLabels } from "@/domain/areas";
import { cn } from "@/lib/utils/cn";
import { pad } from "@/lib/utils/format";
import type { AreaDefinition, ModuleDefinition, ModuleId } from "@/types/forge";

interface AreaDirectoryProps {
  areas: AreaDefinition[];
  modules: Pick<ModuleDefinition, "id" | "name" | "code">[];
}

/** Diretório de áreas no formato de explorador de sistema, filtrável por módulo. */
export function AreaDirectory({ areas, modules }: AreaDirectoryProps) {
  const [filter, setFilter] = useState<ModuleId | "all">("all");
  const visible = filter === "all" ? areas : areas.filter((a) => a.module === filter);
  const byModule = new Map(modules.map((m) => [m.id, m]));

  return (
    <div>
      <div role="toolbar" aria-label="Filtrar por módulo" className="no-scrollbar -mx-(--gutter) flex gap-1.5 overflow-x-auto px-(--gutter) pb-1">
        {[{ id: "all" as const, name: "Todos" }, ...modules].map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setFilter(m.id)}
            aria-pressed={filter === m.id}
            className={cn(
              "label-sys h-9 shrink-0 border px-3 text-[0.625rem] transition-colors",
              filter === m.id ? "border-signal bg-signal-ghost text-signal" : "border-ink-700 text-ink-300 hover:border-ink-500 hover:text-ink-50",
            )}
          >
            {m.name}
          </button>
        ))}
      </div>

      <div className="mt-8 border-t border-ink-700">
        <div className="label-sys hidden grid-cols-[4rem_1fr_9rem_9rem_2rem] gap-6 border-b border-ink-700 py-3 text-[0.5625rem] text-ink-500 md:grid">
          <span>Índice</span>
          <span>Área</span>
          <span>Módulo</span>
          <span>Status</span>
          <span />
        </div>
        <ul>
          {visible.map((a) => {
            const mod = a.module ? byModule.get(a.module) : null;
            return (
              <li key={a.id} className="border-b border-ink-700">
                <Link
                  href={a.href}
                  className="group grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-1 py-5 transition-colors hover:bg-ink-950 md:grid-cols-[4rem_1fr_9rem_9rem_2rem] md:gap-6 md:py-6"
                >
                  <span className="flex items-center gap-3 md:block">
                    <span className="font-mono text-[0.6875rem] text-ink-500">{pad(a.index)}</span>
                  </span>
                  <span className="flex min-w-0 items-center gap-4">
                    <MatrixGlyph glyph={a.glyph} cell={4} gap={1} hover className="hidden sm:grid" />
                    <span className="min-w-0">
                      <span className="font-display block text-[1.5rem] leading-none text-ink-50 transition-colors group-hover:text-signal md:text-[2rem]">
                        {a.title}
                      </span>
                      <span className="mt-2 block max-w-xl text-sm leading-relaxed text-ink-400">{a.summary}</span>
                    </span>
                  </span>
                  <PixelArrow className="size-3 text-ink-500 transition-transform group-hover:translate-x-1 group-hover:text-signal md:hidden" />
                  <span className="label-sys col-start-2 text-[0.625rem] text-ink-400 md:col-start-auto">
                    {mod ? `${mod.code} · ${mod.name}` : "Site"}
                    <span className="md:hidden"> · {statusLabels[a.status]}</span>
                  </span>
                  <span className="label-sys hidden items-center gap-2 text-[0.625rem] md:flex">
                    <i aria-hidden="true" className={cn("block size-1.5", a.status === "available" ? "bg-signal" : "bg-warn")} />
                    <span className={a.status === "available" ? "text-ink-100" : "text-ink-400"}>{statusLabels[a.status]}</span>
                  </span>
                  <PixelArrow className="hidden size-3 text-ink-500 transition-transform group-hover:translate-x-1 group-hover:text-signal md:block" />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
