"use client";

import { RichText } from "@/components/content/RichText";
import { cn } from "@/lib/utils/cn";
import type { Rich } from "@/types/library";
import { useChecklist } from "../state/local-store";

/** Checklist final com progresso salvo no navegador. */
export function FinalChecklist({ slug, items }: { slug: string; items: Rich[] }) {
  const state = useChecklist(slug);
  const keys = items.map((_, i) => String(i));
  const done = keys.filter((k) => state.has(k)).length;
  const complete = done === items.length;

  return (
    <div className="card-3d overflow-hidden rounded-[24px]">
      <div className="flex items-center justify-between gap-4 border-b border-white/[0.06] px-5 py-4">
        <p className="text-[0.875rem] text-ink-300 tabular-nums" aria-live="polite">
          {done}/{items.length} concluídos
        </p>
        <span aria-hidden="true" className="flex gap-1">
          {items.map((_, i) => (
            <i key={i} className={cn("block h-2 w-3 rounded-full transition-colors duration-300", i < done ? "bg-signal shadow-[0_0_8px_rgb(45_255_133/0.6)]" : "bg-ink-700")} />
          ))}
        </span>
      </div>
      <ul className="grid gap-2 p-3">
        {items.map((item, i) => {
          const on = state.has(String(i));
          return (
            <li key={i}>
              <label className="row-3d flex cursor-pointer items-start gap-3.5 rounded-2xl px-4 py-3.5" data-hover data-on={on || undefined}>
                <input type="checkbox" checked={on} onChange={() => state.toggle(String(i))} className="peer sr-only" />
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-md border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-signal",
                    on ? "border-signal bg-signal shadow-[0_0_10px_rgb(45_255_133/0.45)]" : "border-white/20 bg-black/30 shadow-[inset_0_1px_2px_rgb(0_0_0/0.6)]",
                  )}
                >
                  {on && (
                    <svg viewBox="0 0 12 12" className="size-3 text-void">
                      <path d="m2.5 6.2 2.3 2.3 4.7-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
                <span className={cn("text-[0.875rem] leading-relaxed transition-colors", on ? "text-ink-400 line-through decoration-ink-600" : "text-ink-100")}>
                  <RichText text={item} />
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {complete && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-signal/30 bg-signal/[0.08] px-5 py-3.5">
          <p className="text-[0.875rem] text-signal">Tudo pronto. Você concluiu este conteúdo.</p>
          <button type="button" onClick={state.clear} className="text-[0.8125rem] text-ink-300 underline-offset-2 hover:text-ink-50 hover:underline">
            Recomeçar
          </button>
        </div>
      )}
    </div>
  );
}
