"use client";

import { useState } from "react";
import { cn } from "@/lib/utils/cn";

/** Copia um texto e confirma por 2 s (o leitor de tela ouve “Copiado”). */
export function CopyButton({ text, label = "Copiar", className }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        } catch {
          /* sem área de transferência (ex.: http): a pessoa copia na mão */
        }
      }}
      className={cn(
        "inline-flex h-9 shrink-0 items-center rounded-xl border border-white/12 px-3 text-[0.8125rem] text-ink-200 transition-colors hover:border-white/25 hover:text-ink-50",
        done && "border-signal/50 text-signal",
        className,
      )}
    >
      <span aria-live="polite">{done ? "Copiado" : label}</span>
    </button>
  );
}
