"use client";

import { useRef, type CSSProperties, type ElementType, type ReactNode } from "react";
import { useInView } from "@/lib/hooks/useInView";

interface RevealProps {
  as?: ElementType;
  children: ReactNode;
  className?: string;
  delay?: number;
  /** "up" (padrão) sobe e aparece; "fade" apenas aparece. */
  variant?: "up" | "fade";
  id?: string;
}

/** Revela o conteúdo quando entra na viewport. Sem JS, o conteúdo fica visível. */
export function Reveal({ as: Tag = "div", children, className, delay = 0, variant = "up", id }: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref);
  return (
    <Tag
      ref={ref}
      id={id}
      className={className}
      data-reveal={variant === "fade" ? "fade" : ""}
      data-inview={inView}
      style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}
    >
      {children}
    </Tag>
  );
}

interface RevealWordsProps {
  as?: ElementType;
  lines: string[];
  /** Palavras (sem pontuação) destacadas em verde. */
  accent?: string[];
  /** Classes aplicadas a cada linha (ex.: cores diferentes por linha). */
  lineClassNames?: string[];
  className?: string;
  delay?: number;
  /** Ativa imediatamente, sem esperar a viewport (hero). */
  immediate?: boolean;
  id?: string;
}

/** Título que sobe palavra por palavra de dentro de uma máscara. */
export function RevealWords({
  as: Tag = "h2",
  lines,
  accent = [],
  lineClassNames = [],
  className,
  delay = 0,
  immediate = false,
  id,
}: RevealWordsProps) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref);
  const accentSet = new Set(accent.map((w) => w.toLowerCase()));
  let i = 0;

  return (
    <Tag
      ref={ref}
      id={id}
      className={className}
      data-words={immediate ? "auto" : ""}
      data-inview={immediate ? undefined : inView}
      style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}
    >
      {lines.map((line, li) => (
        <span key={li} className={`block ${lineClassNames[li] ?? ""}`}>
          {line.split(" ").map((word, wi, arr) => {
            const bare = word.replace(/[.,!?:;]/g, "").toLowerCase();
            const idx = i++;
            return (
              <span key={wi}>
                <span className="-mb-[0.12em] inline-block overflow-hidden pb-[0.12em] align-bottom">
                  <span
                    className={`word-inner ${accentSet.has(bare) ? "text-signal" : ""}`}
                    style={{ "--i": idx } as CSSProperties}
                  >
                    {word}
                  </span>
                </span>
                {wi < arr.length - 1 ? " " : null}
              </span>
            );
          })}
        </span>
      ))}
    </Tag>
  );
}
