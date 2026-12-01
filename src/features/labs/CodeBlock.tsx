"use client";

import { useState } from "react";
import { CopyButton } from "@/features/affiliates/CopyButton";
import { cn } from "@/lib/utils/cn";
import { snippet, type SnippetInput, type SnippetLang } from "./code";

const LANGS: { id: SnippetLang; label: string }[] = [
  { id: "ts", label: "TypeScript" },
  { id: "curl", label: "cURL" },
];

/** Código pronto com a mesma chamada, para levar ao seu projeto. */
export function CodeBlock({ input, className }: { input: SnippetInput; className?: string }) {
  const [lang, setLang] = useState<SnippetLang>("ts");
  const code = snippet(lang, input);
  return (
    <div className={cn("min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-void/70", className)}>
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-3 py-2">
        <div role="tablist" aria-label="Linguagem do código" className="flex gap-1">
          {LANGS.map((l) => (
            <button
              key={l.id}
              type="button"
              role="tab"
              aria-selected={lang === l.id}
              onClick={() => setLang(l.id)}
              className={cn("rounded-full px-3 py-1 text-[0.75rem] transition-colors", lang === l.id ? "bg-white/[0.09] text-ink-50" : "text-ink-400 hover:text-ink-100")}
            >
              {l.label}
            </button>
          ))}
        </div>
        <CopyButton value={code} label="Copiar código" />
      </div>
      <pre className="max-h-80 overflow-auto p-4 font-mono text-[0.75rem] leading-relaxed text-ink-200">
        <code>{code}</code>
      </pre>
    </div>
  );
}
