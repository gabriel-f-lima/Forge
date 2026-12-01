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
        "btn-forge btn-line h-8 shrink-0 px-3.5 text-[0.75rem] font-medium [--cut:6px]",
        copied && "text-signal",
        className,
      )}
    >
      {copied ? "Copiado" : label}
    </button>
  );
}
