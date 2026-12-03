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
  tint = "tint-green",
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
  /** Tom do cartão (verde aceso ou verde-claro, da marca). */
  tint?: Tint;
  className?: string;
}) {
  const n = typeof value === "number" ? value : 0;
  const pct = max ? Math.min(100, Math.round((n / max) * 100)) : max === 0 ? 0 : null;
  return (
    <div className={cn("card-3d flex min-w-0 flex-col gap-3 rounded-[22px] p-4 sm:gap-4 sm:rounded-[24px] sm:p-5", tint, className)}>
      <div className="flex items-center gap-2.5 sm:gap-3">
        {icon && (
          <span className="tile-3d size-8 shrink-0 rounded-xl sm:size-9">
            <AreaIcon name={icon} size={16} />
          </span>
        )}
        <p className="text-[0.75rem] leading-snug text-ink-300 sm:text-[0.8125rem]">{label}</p>
      </div>
      <p className="font-headline text-[1.875rem] text-ink-50 sm:text-[2.5rem]">
        <span data-money={money ? "" : undefined}>{value}</span>
        {max !== undefined && <span className="text-[1.125rem] text-ink-400 sm:text-[1.375rem]"> / {max}</span>}
      </p>
      {pct !== null && (
        <span aria-hidden="true" className={cn("bar-3d block h-2 overflow-hidden rounded-full", pct >= 100 && "[--tint:255_201_77]")}>
          <span
            className="block h-full rounded-full"
            style={{ width: `${pct === 0 ? 0 : Math.max(pct, 3)}%` }}
          />
        </span>
      )}
      {(hint || link) && (
        <p className="mt-auto text-[0.75rem] leading-snug text-ink-400 sm:text-[0.8125rem]">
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

export type Tint = "tint-green" | "tint-mint";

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

/**
 * Moldura das telas fora das áreas (admin, painel do afiliado): brilho verde no topo,
 * rótulo aceso, título e resumo; `aside` fica à direita do título (abas, ações).
 */
export function ScreenShell({
  eyebrow,
  title,
  summary,
  aside,
  children,
  className,
}: {
  eyebrow: string;
  title: ReactNode;
  summary?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className="relative isolate px-(--gutter) py-8 md:py-12 lg:py-14">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(60%_70%_at_30%_0%,rgb(12_90_50/0.32),transparent_75%)]" />
      <div className={cn("mx-auto max-w-6xl", className)}>
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
          <div className="min-w-0">
            <Eyebrow>{eyebrow}</Eyebrow>
            <h1 className="font-headline mt-4 text-[clamp(2.1rem,4.2vw,3.25rem)] break-words text-ink-50">{title}</h1>
            {summary && <div className="mt-3 max-w-2xl text-[1rem] leading-relaxed text-pretty text-ink-300">{summary}</div>}
          </div>
          {aside}
        </header>
        {children}
      </div>
    </div>
  );
}

/** Bloco com relevo e título (cartão padrão das telas). */
export function Panel({
  title,
  id,
  action,
  children,
  className,
  tint,
}: {
  title?: ReactNode;
  id?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  tint?: Tint;
}) {
  return (
    <section aria-labelledby={title && id ? id : undefined} className={cn("card-3d min-w-0 rounded-[24px] p-5 md:p-6", tint, className)}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {title && <BlockTitle id={id}>{title}</BlockTitle>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** Linha "rótulo · valor" dentro de um Panel. */
export function KeyValue({ label, value, className }: { label: ReactNode; value: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-baseline justify-between gap-4 border-b border-white/[0.06] py-2.5 last:border-0", className)}>
      <dt className="min-w-0 text-[0.875rem] text-ink-300">{label}</dt>
      <dd className="shrink-0 text-[0.9375rem] font-medium text-ink-50 tabular-nums">{value}</dd>
    </div>
  );
}
