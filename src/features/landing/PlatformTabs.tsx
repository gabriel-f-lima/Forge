"use client";

import { type ReactNode, useState } from "react";
import { cn } from "@/lib/utils/cn";

export interface PlatformPanel {
  id: string;
  label: string;
  title: string;
  text: string;
  node: ReactNode;
}

/** Abas da vitrine: todas as telas vêm prontas do servidor; a aba só escolhe qual aparece. */
export function PlatformTabs({ panels }: { panels: PlatformPanel[] }) {
  const [active, setActive] = useState(panels[0].id);
  const current = panels.find((p) => p.id === active) ?? panels[0];
  return (
    <div className="grid min-w-0 grid-cols-1 gap-8">
      <div role="tablist" aria-label="Telas da plataforma" className="mx-auto grid w-full max-w-sm grid-cols-2 gap-1.5 rounded-3xl border border-white/10 bg-white/[0.03] p-1.5 sm:flex sm:w-auto sm:max-w-full sm:justify-center sm:rounded-full">
        {panels.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            id={`aba-${p.id}`}
            aria-selected={p.id === active}
            aria-controls={`tela-${p.id}`}
            onClick={() => setActive(p.id)}
            className={cn(
              "rounded-full px-4 py-2.5 text-[0.875rem] transition-colors sm:py-2 md:px-5",
              p.id === active ? "bg-ink-50 font-semibold text-void" : "text-ink-300 hover:text-ink-50",
            )}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="mx-auto grid max-w-2xl gap-2 text-center">
        <p className="text-[1.25rem] font-semibold tracking-tight text-ink-50 md:text-[1.5rem]">{current.title}</p>
        <p className="text-[0.9375rem] leading-relaxed text-ink-300">{current.text}</p>
      </div>

      <div className="relative min-w-0">
        <div aria-hidden="true" className="absolute inset-x-[15%] -top-6 -z-10 h-2/3 rounded-full bg-signal/20 blur-[100px]" />
        {panels.map((p) => (
          <div key={p.id} role="tabpanel" id={`tela-${p.id}`} aria-labelledby={`aba-${p.id}`} hidden={p.id !== active}>
            {p.node}
          </div>
        ))}
      </div>
    </div>
  );
}
