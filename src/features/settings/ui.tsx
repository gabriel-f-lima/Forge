import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

/** Cabeçalho de uma seção das Configurações. */
export function SectionHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-6">
      <h2 className="text-[1.375rem] font-semibold tracking-tight text-ink-50 md:text-[1.5rem]">{title}</h2>
      {children && <p className="mt-1.5 max-w-2xl text-[0.9375rem] leading-relaxed text-ink-300">{children}</p>}
    </header>
  );
}

/** Cartão de bloco dentro de uma seção. */
export function Panel({ title, id, children, className, tone }: { title?: string; id?: string; children: ReactNode; className?: string; tone?: "danger" }) {
  return (
    <section
      aria-labelledby={title ? id : undefined}
      className={cn(
        "min-w-0 rounded-[22px] border p-5 md:p-6",
        tone === "danger" ? "border-danger/25 bg-danger/[0.04]" : "card-glass border-white/[0.07]",
        className,
      )}
    >
      {title && (
        <h3 id={id} className={cn("mb-4 text-[1.0625rem] font-semibold tracking-tight", tone === "danger" ? "text-danger" : "text-ink-50")}>
          {title}
        </h3>
      )}
      {children}
    </section>
  );
}

/** Aviso curto (resultado de uma ação ou estado). */
export function Notice({ tone = "ok", children }: { tone?: "ok" | "warn" | "error"; children: ReactNode }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-2xl border px-4 py-3 text-[0.875rem] leading-relaxed",
        tone === "ok" && "border-signal/30 bg-signal/[0.07] text-ink-50",
        tone === "warn" && "border-warn/40 bg-warn/[0.06] text-ink-100",
        tone === "error" && "border-danger/40 bg-danger/[0.06] text-ink-50",
      )}
    >
      {children}
    </p>
  );
}

/**
 * Barra de uso (texto sempre junto; a cor não é a única informação). Cheio é amarelo, como no
 * Painel: vermelho fica só para o que está atrasado.
 */
export function UsageBar({ label, used, limit, hint }: { label: string; used: number; limit: number; hint?: string }) {
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const tone = limit > 0 && used >= limit ? "bg-warn" : pct >= 80 ? "bg-warn/70" : "bg-gradient-to-r from-signal-dim to-signal";
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between gap-3 text-[0.875rem]">
        <span className="text-ink-100">{label}</span>
        <span className="shrink-0 tabular-nums text-ink-300">
          {limit > 0 ? `${used.toLocaleString("pt-BR")} de ${limit.toLocaleString("pt-BR")}` : used > 0 ? used.toLocaleString("pt-BR") : "não incluso"}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]" aria-hidden="true">
        <div className={cn("h-full rounded-full", tone)} style={{ width: `${limit > 0 ? Math.max(pct, used > 0 ? 3 : 0) : 0}%` }} />
      </div>
      {hint && <p className="text-[0.75rem] text-ink-400">{hint}</p>}
    </div>
  );
}
