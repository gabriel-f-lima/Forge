import type { CSSProperties } from "react";
import { cn } from "@/lib/utils/cn";

interface MatrixMeterProps {
  total: number;
  value: number;
  size?: number;
  gap?: number;
  /** Anima o preenchimento sequencial quando `value` muda. */
  animated?: boolean;
  label?: string;
  className?: string;
}

/** Medidor de quadrados: complexidade, progresso, capacidade. */
export function MatrixMeter({ total, value, size = 8, gap = 3, animated = true, label, className }: MatrixMeterProps) {
  return (
    <span
      role={label ? "meter" : undefined}
      aria-label={label}
      aria-valuemin={label ? 0 : undefined}
      aria-valuemax={label ? total : undefined}
      aria-valuenow={label ? value : undefined}
      aria-hidden={label ? undefined : true}
      className={cn("inline-flex items-center", className)}
      style={{ gap }}
    >
      {Array.from({ length: total }, (_, i) => {
        const on = i < value;
        return (
          <i
            key={i}
            className={cn(
              "block",
              animated && "transition-[background-color,box-shadow] duration-500 ease-(--ease-forge)",
              on ? "bg-signal shadow-[0_0_6px_rgb(45_255_133/0.45)]" : "bg-ink-600",
            )}
            style={{ width: size, height: size, transitionDelay: animated ? `${i * 70}ms` : undefined } as CSSProperties}
          />
        );
      })}
    </span>
  );
}
