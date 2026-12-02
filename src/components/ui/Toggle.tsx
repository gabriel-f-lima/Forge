"use client";

import { useId } from "react";
import { cn } from "@/lib/utils/cn";

/**
 * Interruptor que diz o estado por escrito ("Ligado" / "Desligado"), não só pela cor.
 * Use `onChange` (controlado); o rótulo e a descrição ficam ligados ao botão para leitores de tela.
 */
export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  onText = "Ligado",
  offText = "Desligado",
  className,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  onText?: string;
  offText?: string;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={cn("flex items-center justify-between gap-4", className)}>
      <div className="min-w-0">
        <p id={`${id}-l`} className="text-[0.9375rem] font-medium text-ink-50">
          {label}
        </p>
        {description && (
          <p id={`${id}-d`} className="mt-0.5 text-[0.8125rem] leading-snug text-ink-300">
            {description}
          </p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-l`}
        aria-describedby={description ? `${id}-d` : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className="group flex shrink-0 items-center gap-2.5 rounded-full py-1 pr-1 pl-3 text-[0.75rem] font-medium disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span className={cn("min-w-[4.5rem] text-right", checked ? "text-signal" : "text-ink-300")}>{checked ? onText : offText}</span>
        <span
          aria-hidden="true"
          className={cn(
            "relative h-6 w-11 rounded-full border transition-colors",
            checked ? "border-signal/60 bg-signal/25" : "border-white/15 bg-white/[0.06] group-hover:border-white/25",
          )}
        >
          <span className={cn("absolute top-0.5 size-[18px] rounded-full transition-[left,background-color]", checked ? "left-[22px] bg-signal" : "left-0.5 bg-ink-300")} />
        </span>
      </button>
    </div>
  );
}
