"use client";

import { useEffect, useLayoutEffect, type RefObject } from "react";

/**
 * Onde a janelinha (lista, calendário) é desenhada: dentro do <dialog> aberto, se o campo
 * estiver num (o dialog nativo deixa o resto da página inerte), ou no <body>. Assim ela
 * flutua por cima de tudo e não cria barra de rolagem dentro da janela.
 */
export function popupHost(anchor: HTMLElement | null): HTMLElement | null {
  if (!anchor || typeof document === "undefined") return null;
  return (anchor.closest("dialog") as HTMLElement | null) ?? document.body;
}

/**
 * Posiciona a janelinha colada ao campo (embaixo; em cima quando não cabe), acompanha a
 * rolagem e o redimensionamento e fecha ao clicar fora. Mexe direto no estilo do elemento
 * (sem estado) para não renderizar de novo a cada rolagem.
 */
export function usePopupPosition(
  open: boolean,
  anchor: RefObject<HTMLElement | null>,
  popup: RefObject<HTMLElement | null>,
  { onDismiss, maxHeight = 320, minWidth = 0, matchWidth = true }: { onDismiss: () => void; maxHeight?: number; minWidth?: number; matchWidth?: boolean },
) {
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const a = anchor.current;
      const p = popup.current;
      if (!a || !p) return;
      const r = a.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const width = Math.min(vw - 16, Math.max(matchWidth ? r.width : 0, minWidth));
      const below = vh - r.bottom - 12;
      const above = r.top - 12;
      const natural = Math.min(p.scrollHeight, maxHeight);
      const up = below < natural && above > below;
      const left = Math.max(8, Math.min(r.left, vw - width - 8));
      const height = Math.max(120, Math.min(maxHeight, up ? above : below));
      const edge = up ? `bottom:${vh - r.top + 6}px` : `top:${r.bottom + 6}px`;
      p.setAttribute("style", `position:fixed;width:${width}px;left:${left}px;max-height:${height}px;${edge}`);
      p.setAttribute("data-side", up ? "top" : "bottom");
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, anchor, popup, maxHeight, minWidth, matchWidth]);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      const t = e.target as Node;
      if (anchor.current?.contains(t) || popup.current?.contains(t)) return;
      onDismiss();
    };
    document.addEventListener("pointerdown", outside, true);
    return () => document.removeEventListener("pointerdown", outside, true);
  }, [open, anchor, popup, onDismiss]);
}

/** Classes da janelinha flutuante (lista e calendário). */
export const popupClass =
  "z-[200] overflow-y-auto overscroll-contain rounded-2xl border border-white/10 bg-[linear-gradient(180deg,#151b18,#0b0e0d)] p-1.5 text-ink-100 shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_24px_60px_-18px_rgb(0_0_0/0.95)] outline-none";

/** Campo fechado (gatilho da lista/calendário), igual aos campos de texto da plataforma. */
export const triggerClass =
  "flex w-full items-center justify-between gap-3 rounded-xl border border-white/12 bg-void/60 text-left text-ink-50 outline-none transition-colors hover:border-white/25 focus-visible:border-signal/70 focus-visible:ring-[3px] focus-visible:ring-signal/15 disabled:cursor-not-allowed disabled:opacity-50";

/** Sem acento e em minúsculas (busca e letra inicial). */
export const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

const TABBABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Tab com a janelinha aberta: fecha e segue para o campo seguinte (ou anterior) ao gatilho. */
export function focusNext(from: HTMLElement | null, backwards = false) {
  if (!from) return;
  const scope = (from.closest("dialog") as HTMLElement | null) ?? document.body;
  const all = [...scope.querySelectorAll<HTMLElement>(TABBABLE)].filter((el) => el.offsetParent !== null || el === from);
  const i = all.indexOf(from);
  (all[i + (backwards ? -1 : 1)] ?? from).focus();
}
