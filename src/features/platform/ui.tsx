import Link from "next/link";
import type { ReactNode } from "react";
import { AreaIcon, type AreaIconName } from "@/components/ui/AreaIcon";
import { cn } from "@/lib/utils/cn";

/** Cartão de uso: rótulo, número grande, barra de progresso e dica/link. */
export function StatCard({
  icon,
  label,
  value,
  max,
  hint,
  link,
  money = false,
  className,
}: {
  icon?: AreaIconName;
  label: string;
  value: string | number;
  max?: number;
  hint?: string;
  link?: { label: string; to: string };
  /** Valor em dinheiro (some no modo privado). */
  money?: boolean;
  className?: string;
}) {
  const n = typeof value === "number" ? value : 0;
  const pct = max ? Math.min(100, Math.round((n / max) * 100)) : max === 0 ? 0 : null;
  return (
    <div className={cn("card-glass flex flex-col gap-4 rounded-[24px] p-5", className)}>
      <div className="flex items-center gap-3">
        {icon && (
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-ink-200">
            <AreaIcon name={icon} size={17} />
          </span>
        )}
        <p className="text-[0.8125rem] text-ink-300">{label}</p>
      </div>
      <p className="font-headline text-[2.5rem] text-ink-50">
        <span data-money={money ? "" : undefined}>{value}</span>
        {max !== undefined && <span className="text-[1.375rem] text-ink-400"> / {max}</span>}
      </p>
      {pct !== null && (
        <span aria-hidden="true" className="block h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
          <span
            className={cn("block h-full rounded-full", pct >= 100 ? "bg-warn" : "bg-gradient-to-r from-signal-dim to-signal")}
            style={{ width: `${pct === 0 ? 0 : Math.max(pct, 3)}%` }}
          />
        </span>
      )}
      {(hint || link) && (
        <p className="mt-auto text-[0.8125rem] text-ink-400">
          {hint}
          {link && (
            <>
              {hint && " · "}
              <Link href={link.to} className="text-signal underline-offset-2 hover:underline">
                {link.label}
              </Link>
            </>
          )}
        </p>
      )}
    </div>
  );
}

/** Título de bloco dentro das telas da plataforma. */
export function BlockTitle({ id, children, className }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <h2 id={id} className={cn("text-[1.125rem] font-semibold tracking-tight text-ink-50", className)}>
      {children}
    </h2>
  );
}

/** Rótulo com o ponto aceso (mesmo do site). */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("eyebrow inline-flex items-center gap-3 text-signal", className)}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-signal shadow-[0_0_14px_2px_rgb(45_255_133/0.7)]" />
      {children}
    </p>
  );
}

/** Classe dos campos de texto da plataforma. */
export const fieldClass =
  "h-11 w-full rounded-xl border border-white/12 bg-void/60 px-3.5 text-[0.9375rem] text-ink-50 outline-none transition-colors placeholder:text-ink-500 focus:border-signal/70";
