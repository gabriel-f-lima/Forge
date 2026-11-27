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
    <div className="border border-ink-700 bg-ink-950">
      <div className="flex items-center justify-between gap-4 border-b border-ink-700 px-4 py-3">
        <p className="label-sys text-[0.5625rem] text-ink-400" aria-live="polite">
          {done}/{items.length} concluídos
        </p>
        <span aria-hidden="true" className="flex gap-[3px]">
          {items.map((_, i) => (
            <i key={i} className={cn("block size-2 transition-colors duration-300", i < done ? "bg-signal" : "bg-ink-700")} />
          ))}
        </span>
      </div>
      <ul>
        {items.map((item, i) => {
          const on = state.has(String(i));
          return (
            <li key={i} className="border-b border-ink-800 last:border-b-0">
              <label className="flex cursor-pointer items-start gap-3.5 px-4 py-3.5 transition-colors hover:bg-ink-900/60">
                <input type="checkbox" checked={on} onChange={() => state.toggle(String(i))} className="peer sr-only" />
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-0.5 flex size-4 shrink-0 items-center justify-center border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-signal",
                    on ? "border-signal bg-signal" : "border-ink-500",
                  )}
                >
                  {on && <i className="block size-1.5 bg-void" />}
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
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-signal/40 bg-signal/[0.06] px-4 py-3">
          <p className="text-[0.875rem] text-signal">Tudo pronto. Você concluiu este conteúdo.</p>
          <button type="button" onClick={state.clear} className="label-sys text-[0.5625rem] text-ink-400 hover:text-ink-50">
            Recomeçar
          </button>
        </div>
      )}
    </div>
  );
}
