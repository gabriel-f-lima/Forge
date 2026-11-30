"use client";

import Link from "next/link";
import { useState } from "react";
import { agentHref } from "@/features/agent/link";
import { PixelArrow } from "@/components/ui/PixelArrow";
import { track } from "@/integrations/analytics";
import { cn } from "@/lib/utils/cn";
import { useFavorites } from "../state/local-store";

interface DocActionsProps {
  slug: string;
  title?: string;
  askAgent?: boolean;
  playgroundAnchor?: string;
  docsUrl?: string;
  docsLabel?: string;
}

const base = "group inline-flex h-9 items-center gap-2.5 border px-3 text-[0.8125rem] transition-colors";

export function FavoriteButton({ slug, compact = false }: { slug: string; compact?: boolean }) {
  const fav = useFavorites();
  const on = fav.has(slug);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={compact ? (on ? "Remover dos favoritos" : "Adicionar aos favoritos") : undefined}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        fav.toggle(slug);
        track({ name: "doc_favorite", props: { slug, on: !on } });
      }}
      className={cn(
        compact ? "flex size-8 items-center justify-center" : cn(base, on ? "border-signal/60 text-signal" : "border-ink-600 text-ink-200 hover:border-ink-400"),
      )}
    >
      <span aria-hidden="true" className="grid grid-cols-3 gap-px">
        {[0, 1, 0, 1, 1, 1, 0, 1, 0].map((cell, i) => (
          <i key={i} className={cn("block size-[3px] transition-colors", cell ? (on ? "bg-signal" : "bg-ink-400 group-hover:bg-ink-100") : "bg-transparent")} />
        ))}
      </span>
      {!compact && (on ? "Nos favoritos" : "Adicionar aos favoritos")}
    </button>
  );
}

export function DocActions({ slug, title, askAgent = false, playgroundAnchor, docsUrl, docsLabel }: DocActionsProps) {
  const [copied, setCopied] = useState(false);
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href.split("#")[0]);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* sem permissão de área de transferência */
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      {playgroundAnchor && (
        <a href={`#${playgroundAnchor}`} className={cn(base, "border-signal bg-signal font-medium text-void hover:bg-signal-bright")}>
          Testar agora
          <PixelArrow className="size-2.5 rotate-90" />
        </a>
      )}
      {askAgent && title && (
        <Link
          href={agentHref(`Estou lendo o guia "${title}" na Biblioteca da FORGE. Minha dúvida: [escreva sua dúvida]`)}
          className={cn(base, "border-signal/60 text-signal hover:bg-signal-ghost/40")}
        >
          Perguntar ao Agente
        </Link>
      )}
      <FavoriteButton slug={slug} />
      <button type="button" onClick={copyLink} className={cn(base, "border-ink-600 text-ink-200 hover:border-ink-400")} aria-live="polite">
        {copied ? "Link copiado" : "Copiar link"}
      </button>
      {docsUrl && (
        <a href={docsUrl} target="_blank" rel="noopener noreferrer" className={cn(base, "border-ink-600 text-ink-200 hover:border-ink-400")}>
          {docsLabel ?? "Abrir documentação"}
          <PixelArrow diagonal className="size-2.5" />
          <span className="sr-only">(abre em nova aba)</span>
        </a>
      )}
    </div>
  );
}
