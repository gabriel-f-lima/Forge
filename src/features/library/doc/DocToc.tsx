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
                "group flex items-baseline gap-3 py-1.5 pr-2 pl-3 text-[0.8125rem] leading-snug transition-colors",
                on ? "text-ink-50" : i < idx ? "text-ink-400 hover:text-ink-100" : "text-ink-500 hover:text-ink-100",
              )}
            >
              <span aria-hidden="true" className={cn("relative top-[-1px] block size-1.5 shrink-0 transition-colors", on ? "bg-signal" : i < idx ? "bg-signal-deep" : "bg-ink-700")} />
              <span className="min-w-0 flex-1">{item.title}</span>
              {item.phase && <span className="font-mono text-[0.5625rem] tracking-wider text-ink-600 uppercase">{phases[item.phase].label}</span>}
            </a>
          </li>
        );
      })}
    </ol>
  );

  const progress = (
    <span aria-hidden="true" className="flex gap-[3px]">
      {items.map((item, i) => (
        <i key={item.id} className={cn("block h-1 flex-1 transition-colors duration-300", i <= idx ? "bg-signal" : "bg-ink-700")} />
      ))}
    </span>
  );

  if (variant === "desktop") {
    return (
      <nav aria-label="Nesta página" className="sticky top-[calc(var(--header-h)+2rem)] hidden lg:block">
        <p className="label-sys mb-3 flex items-center justify-between text-[0.5625rem] text-ink-500">
          <span>Nesta página</span>
          <span>
            {pad(idx + 1)}/{pad(items.length)}
          </span>
        </p>
        <div className="mb-4 px-3">{progress}</div>
        {list}
      </nav>
    );
  }

  return (
      <div className="sticky top-(--header-h) z-20 -mx-(--gutter) mb-6 border-b border-ink-700 bg-void/90 backdrop-blur-xl lg:hidden">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex w-full items-center gap-3 px-(--gutter) py-3 text-left"
        >
          <span className="label-sys shrink-0 text-[0.5625rem] text-ink-500">
            {pad(idx + 1)}/{pad(items.length)}
          </span>
          <span className="min-w-0 flex-1 truncate text-[0.8125rem] text-ink-100">{currentItem?.title}</span>
          <span aria-hidden="true" className={cn("font-mono text-ink-400 transition-transform", open && "rotate-180")}>
            ▾
          </span>
        </button>
        <div className="px-(--gutter) pb-2">{progress}</div>
        {open && <div className="max-h-[60svh] overflow-y-auto border-t border-ink-800 px-(--gutter) py-3">{list}</div>}
      </div>
  );
}
