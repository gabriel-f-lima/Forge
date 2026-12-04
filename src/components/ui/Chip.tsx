"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

/**
 * Pílula de escolha da FORGE. Um único visual de "selecionado" em toda a plataforma:
 * verde (chip-3d com aria-pressed). Use em filtros, etapas e atalhos.
 */
export function Chip({
  on,
  onClick,
  children,
  size = "md",
  disabled,
  className,
  title,
}: {
  on: boolean;
  onClick: () => void;
  children: ReactNode;
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
  title?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={cn(
        "chip-3d inline-flex shrink-0 items-center gap-1.5 rounded-full font-medium disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "h-8 px-3 text-[0.75rem]" : "h-9 px-3.5 text-[0.8125rem]",
        on ? "text-ink-50" : "text-ink-300 hover:text-ink-100",
        className,
      )}
    >
      {children}
    </button>
  );
}

/**
 * Cor das opções de um seletor em trilho ("6 meses | 12 meses", "Todas | Pagas…"): a escolhida
 * fica verde, como o Chip. Cada tela define só o tamanho.
 */
export const segmentClass = (on: boolean) =>
  cn("rounded-full font-medium transition-colors", on ? "bg-signal/15 text-signal shadow-[inset_0_0_0_1px_rgb(45_255_133/0.35)]" : "text-ink-300 hover:text-ink-50");
