"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils/cn";

/**
 * Janela por cima da tela (dialog nativo: prende o foco, fecha no Esc e no clique fora).
 * No celular vira uma folha que sobe de baixo.
 */
export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby="sheet-title"
      className={cn(
        "sheet m-auto max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] overflow-hidden rounded-[28px] border border-white/10 bg-transparent p-0 text-ink-50 shadow-[0_40px_120px_-30px_rgb(0_0_0/0.9)]",
        wide ? "max-w-3xl" : "max-w-xl",
        "max-sm:mb-0 max-sm:max-h-[92dvh] max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none",
      )}
    >
      <div className="grid max-h-[inherit] grid-rows-[auto_minmax(0,1fr)] bg-[linear-gradient(180deg,#141a16,#090b0a)]">
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.07] px-5 py-4 md:px-7 md:py-5">
          <div className="grid gap-1">
            <h2 id="sheet-title" className="text-[1.125rem] font-semibold tracking-tight">
              {title}
            </h2>
            {description && <p className="text-[0.8125rem] leading-relaxed text-ink-400">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="grid size-9 shrink-0 place-items-center rounded-full border border-white/10 text-ink-300 transition-colors hover:border-white/25 hover:text-ink-50"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5">
              <path d="m4 4 8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 py-5 md:px-7 md:py-6">{open && children}</div>
      </div>
    </dialog>
  );
}
