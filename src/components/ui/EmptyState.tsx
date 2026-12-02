import type { ReactNode } from "react";
import { AreaIcon, type AreaIconName } from "@/components/ui/AreaIcon";
import { cn } from "@/lib/utils/cn";

/**
 * Tela vazia padrão: ícone da área, uma frase curta, um texto de apoio e a próxima ação.
 * `inline` deixa lado a lado (para caber dentro de cartões).
 */
export function EmptyState({
  icon,
  title,
  children,
  action,
  inline = false,
  className,
}: {
  icon?: AreaIconName;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  inline?: boolean;
  className?: string;
}) {
  return (
    <div
      data-empty-state
      className={cn(inline ? "flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-5" : "grid justify-items-center gap-3 py-6 text-center", className)}
    >
      {icon && (
        <span aria-hidden="true" className={cn("grid shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/[0.04] text-ink-200", inline ? "size-11" : "mb-1 size-12")}>
          <AreaIcon name={icon} size={inline ? 19 : 21} />
        </span>
      )}
      <div className={cn("grid gap-1.5", inline ? "min-w-0 flex-1" : "max-w-sm justify-items-center")}>
        <p className="text-[1rem] font-semibold text-ink-50">{title}</p>
        {children && <div className="text-[0.875rem] leading-relaxed text-ink-300">{children}</div>}
        {action && <div className={cn("mt-2", inline ? "" : "flex justify-center")}>{action}</div>}
      </div>
    </div>
  );
}
