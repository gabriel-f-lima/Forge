import type { ReactNode } from "react";
import { Mascot, type Pose } from "@/components/mascot/Mascot";
import { cn } from "@/lib/utils/cn";

/**
 * Tela vazia padrão: o Bit numa pose, uma frase curta, um texto de apoio e a próxima ação.
 * `inline` deixa lado a lado (para caber dentro de cartões).
 */
export function EmptyState({
  pose = "sleep",
  title,
  children,
  action,
  inline = false,
  className,
}: {
  pose?: Pose;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  inline?: boolean;
  className?: string;
}) {
  return (
    <div
      data-empty-state
      className={cn(
        inline ? "flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6" : "grid justify-items-center gap-3 py-8 text-center",
        className,
      )}
    >
      <Mascot pose={pose} size={inline ? 72 : 96} />
      <div className={cn("grid gap-1.5", inline ? "min-w-0 flex-1" : "max-w-sm justify-items-center")}>
        <p className="text-[1rem] font-semibold text-ink-50">{title}</p>
        {children && <div className="text-[0.875rem] leading-relaxed text-ink-300">{children}</div>}
        {action && <div className={cn("mt-2", inline ? "" : "flex justify-center")}>{action}</div>}
      </div>
    </div>
  );
}
