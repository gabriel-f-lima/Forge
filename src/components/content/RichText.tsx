import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import type { Rich } from "@/types/library";

/**
 * Renderiza texto com marcação inline mínima, sem HTML bruto:
 *   **negrito** · `código` · [rótulo](url)
 * Links internos usam o roteador; externos abrem em nova aba.
 */
const PATTERN = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g;

export function RichText({ text, className }: { text: Rich; className?: string }) {
  const parts = text.split(PATTERN).filter(Boolean);
  const nodes: ReactNode[] = parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-ink-50">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={i} className="border border-ink-700 bg-ink-850 px-1.5 py-px font-mono text-[0.86em] text-ink-50">
          {part.slice(1, -1)}
        </code>
      );
    }
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
    if (link) {
      const [, label, href] = link;
      const cls = "text-signal underline decoration-signal/40 underline-offset-4 transition-colors hover:decoration-signal";
      // só caminhos internos e https: bloqueia javascript:, data: e afins
      if (!/^(\/(?![\/\\])|#|https:\/\/)/.test(href)) return <Fragment key={i}>{label}</Fragment>;
      return href.startsWith("/") || href.startsWith("#") ? (
        <Link key={i} href={href} className={cls}>
          {label}
        </Link>
      ) : (
        <a key={i} href={href} target="_blank" rel="noopener noreferrer" className={cls}>
          {label}
          <span className="sr-only"> (abre em nova aba)</span>
        </a>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
  return className ? <span className={className}>{nodes}</span> : <>{nodes}</>;
}

/** Versão em texto puro (para buscas, metadados e atributos). */
export function plainText(text: Rich): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1");
}
