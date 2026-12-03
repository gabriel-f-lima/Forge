"use client";

import { useEffect, useState } from "react";
import { phases, type PhaseId } from "@/content/taxonomy";
import { cn } from "@/lib/utils/cn";
import { pad } from "@/lib/utils/format";

export interface TocItem {
  id: string;
  title: string;
  phase?: PhaseId;
  index?: number;
}

/**
 * Sumário com acompanhamento de leitura: destaca a seção atual e mostra o
 * progresso em quadrados. No mobile vira uma barra recolhível fixa no topo.
 */
export function DocToc({ items, variant }: { items: TocItem[]; variant: "desktop" | "mobile" }) {
  const [current, setCurrent] = useState(items[0]?.id);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => !!e);
    if (!els.length) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = window.innerHeight * 0.3;
      let active = els[0].id;
      for (const el of els) if (el.getBoundingClientRect().top <= line) active = el.id;
      setCurrent(active);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [items]);

  const idx = Math.max(0, items.findIndex((i) => i.id === current));
  const currentItem = items[idx];

  const list = (
    <ol className="space-y-px">
      {items.map((item, i) => {
        const on = item.id === current;
        return (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              onClick={() => setOpen(false)}
              aria-current={on ? "location" : undefined}
              className={cn(
                "group flex items-baseline gap-3 rounded-xl py-2 pr-2 pl-3 text-[0.8125rem] leading-snug transition-colors",
                on ? "bg-signal/[0.08] text-ink-50" : "text-ink-400 hover:bg-white/[0.04] hover:text-ink-100",
              )}
            >
              <span aria-hidden="true" className={cn("relative top-[-1px] block size-1.5 shrink-0 rounded-full transition-colors", on ? "bg-signal shadow-[0_0_8px_rgb(45_255_133/0.8)]" : i < idx ? "bg-signal-deep" : "bg-ink-700")} />
              <span className="min-w-0 flex-1">{item.title}</span>
              {item.phase && <span className="text-[0.6875rem] text-ink-500">{phases[item.phase].label}</span>}
            </a>
          </li>
        );
      })}
    </ol>
  );

  const progress = (
    <span aria-hidden="true" className="flex gap-[3px]">
      {items.map((item, i) => (
        <i key={item.id} className={cn("block h-1 flex-1 rounded-full transition-colors duration-300", i <= idx ? "bg-signal" : "bg-ink-700")} />
      ))}
    </span>
  );

  if (variant === "desktop") {
    return (
      <nav aria-label="Nesta página" className="card-3d sticky top-[calc(var(--header-h)+1.5rem)] hidden rounded-[22px] p-3 lg:block">
        <p className="mb-3 flex items-center justify-between px-3 pt-1 text-[0.8125rem] font-medium text-ink-200">
          <span>Nesta página</span>
          <span className="text-[0.75rem] font-normal text-ink-400 tabular-nums">
            {pad(idx + 1)}/{pad(items.length)}
          </span>
        </p>
        <div className="mb-4 px-3">{progress}</div>
        {list}
      </nav>
    );
  }

  return (
      <div className="sticky top-(--header-h) z-20 -mx-(--gutter) mb-6 border-b border-white/[0.06] bg-void/90 backdrop-blur-xl lg:hidden">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex w-full items-center gap-3 px-(--gutter) py-3 text-left"
        >
          <span className="shrink-0 text-[0.75rem] text-ink-400 tabular-nums">
            {pad(idx + 1)}/{pad(items.length)}
          </span>
          <span className="min-w-0 flex-1 truncate text-[0.8125rem] text-ink-100">{currentItem?.title}</span>
          <span aria-hidden="true" className={cn("text-ink-400 transition-transform", open && "rotate-180")}>
            ▾
          </span>
        </button>
        <div className="px-(--gutter) pb-2">{progress}</div>
        {open && <div className="max-h-[60svh] overflow-y-auto border-t border-white/[0.06] px-(--gutter) py-3">{list}</div>}
      </div>
  );
}
