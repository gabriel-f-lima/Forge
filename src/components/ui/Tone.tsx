import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

/**
 * Cores com sentido, iguais em toda a plataforma:
 * ok = deu certo · wait = em andamento · late = problema (atrasado, erro) · off = parado/neutro.
 * Vermelho só aparece em `late`.
 */
export type Tone = "ok" | "wait" | "late" | "off";

export const TONE_CHIP: Record<Tone, string> = {
  ok: "bg-signal/12 text-signal",
  wait: "bg-[#5b8def]/15 text-[#9db8f7]",
  late: "bg-danger/15 text-[#ff8f8f]",
  off: "bg-white/[0.06] text-ink-300",
};

export const TONE_TEXT: Record<Tone, string> = {
  ok: "text-signal",
  wait: "text-[#9db8f7]",
  late: "text-[#ff8f8f]",
  off: "text-ink-300",
};

/** Etiqueta de situação (Recebida, Pendente, Vencida…). */
export function StatusChip({ tone, children, className }: { tone: Tone; children: ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[0.75rem] font-medium", TONE_CHIP[tone], className)}>{children}</span>;
}

/**
 * Variação com rótulo sempre escrito ("▲ 12% vs. mês passado").
 * Subir fica verde; cair fica neutro (cair não é erro).
 */
export function Delta({ value, label, className }: { value: number; label: string; className?: string }) {
  const up = value >= 0;
  return (
    <span className={cn("whitespace-nowrap", className)}>
      <span className={cn("font-medium", up ? "text-signal" : "text-ink-200")}>
        <span aria-hidden="true">{up ? "▲" : "▼"}</span> <span className="sr-only">{up ? "subiu" : "caiu"}</span>
        {Math.abs(value)}%
      </span>{" "}
      {label}
    </span>
  );
}

/** Proporção com o nome do que ela mede ("margem 91%"), nunca uma seta solta. */
export function Ratio({ value, label, className }: { value: number; label: string; className?: string }) {
  return (
    <span className={cn("whitespace-nowrap text-ink-200", className)}>
      {label} <span className="font-medium text-ink-50">{value}%</span>
    </span>
  );
}
