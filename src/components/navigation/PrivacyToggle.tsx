"use client";

import { setPrivate, usePrivate } from "@/features/platform/privacy";
import { cn } from "@/lib/utils/cn";

/** Olho do topo: esconde ou mostra os valores em dinheiro (modo privado). */
export function PrivacyToggle({ className }: { className?: string }) {
  const on = usePrivate();
  return (
    <button
      type="button"
      onClick={() => setPrivate(!on)}
      aria-pressed={on}
      title={on ? "Mostrar valores" : "Ocultar valores"}
      className={cn(
        "grid size-9 place-items-center rounded-full border transition-colors",
        on ? "border-signal/50 bg-signal/10 text-signal" : "border-white/10 text-ink-200 hover:text-ink-50",
        className,
      )}
    >
      <span className="sr-only">{on ? "Mostrar valores" : "Ocultar valores"}</span>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
        <circle cx="12" cy="12" r="3" />
        {on && <path d="M4 4l16 16" />}
      </svg>
    </button>
  );
}
