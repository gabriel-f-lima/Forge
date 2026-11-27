"use client";

import { useRef, type CSSProperties } from "react";
import { seeded } from "@/lib/matrix/painter";
import { useInView } from "@/lib/hooks/useInView";
import { cn } from "@/lib/utils/cn";

interface MatrixDividerProps {
  index?: string;
  label?: string;
  /** Semente do padrão (cada divisor tem seu próprio desenho). */
  seed?: number;
  className?: string;
}

const COUNT = 96;

/**
 * Separador de seção: uma linha de quadrados que se acende da esquerda
 * para a direita ao entrar na tela, deixando um padrão único.
 */
export function MatrixDivider({ index, label, seed = 1, className }: MatrixDividerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { rootMargin: "0px 0px -15% 0px" });
  const rand = seeded(seed);
  const cells = Array.from({ length: COUNT }, () => {
    const r = rand();
    return r < 0.07 ? "signal" : r < 0.3 ? "lit" : "dim";
  });

  return (
    <div ref={ref} className={cn("container-forge", className)} data-inview={inView}>
      <div className="flex items-center gap-4 md:gap-6">
        {(index || label) && (
          <div className="label-sys flex shrink-0 items-center gap-3 text-ink-300">
            {index && <span className="text-signal">{index}</span>}
            {label && <span>{label}</span>}
          </div>
        )}
        <div className="flex min-w-0 flex-1 items-center gap-[3px] overflow-hidden" aria-hidden="true">
          {cells.map((kind, i) => (
            <i
              key={i}
              className={cn(
                "block size-[5px] shrink-0 transition-[background-color,opacity,box-shadow] duration-700",
                !inView && "bg-ink-700 opacity-40",
                inView && kind === "dim" && "bg-ink-700",
                inView && kind === "lit" && "bg-ink-400",
                inView && kind === "signal" && "bg-signal shadow-[0_0_6px_rgb(45_255_133/0.6)]",
              )}
              style={{ transitionDelay: `${i * 9}ms` } as CSSProperties}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
