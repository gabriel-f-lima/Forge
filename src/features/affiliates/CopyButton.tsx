"use client";

import { useState } from "react";
import { cn } from "@/lib/utils/cn";

export function CopyButton({ value, label = "Copiar", className }: { value: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          window.prompt("Copie:", value);
        }
      }}
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border px-3.5 py-1.5 text-[0.75rem] transition-colors",
        copied ? "border-signal/60 text-signal" : "border-white/12 text-ink-100 hover:border-white/25",
        className,
      )}
    >
      {copied ? "Copiado" : label}
    </button>
  );
}
