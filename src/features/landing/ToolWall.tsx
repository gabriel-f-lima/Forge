"use client";

import { type KeyboardEvent, type ReactNode, useRef, useState } from "react";

export type WallItem = { id: string; name: string; meta: string; glyph: ReactNode; forge?: boolean };

const COLS = 8;

/**
 * Mural das ferramentas: só os ícones. Passar o mouse, focar ou tocar num deles acende o ícone,
 * apaga e desfoca os outros e mostra o nome com uma entrada animada. Tocar de novo solta.
 * Um ponto de parada no Tab: as setas andam pelo mural.
 */
export function ToolWall({ items, total }: { items: WallItem[]; total: number }) {
  const [hover, setHover] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const [cursor, setCursor] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const current = hover ?? pinned;
  const item = items.find((i) => i.id === current);

  const move = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLS, ArrowUp: -COLS }[e.key];
    let next = step === undefined ? (e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : -1) : cursor + step;
    if (next === -1 && step === undefined) return;
    e.preventDefault();
    next = Math.max(0, Math.min(items.length - 1, next));
    setCursor(next);
    refs.current[next]?.focus();
  };

  return (
    <div className="relative z-10 grid gap-4">
      <ul
        aria-label="Ferramentas do catálogo"
        className="focus-grid grid grid-cols-8 gap-1 sm:gap-1.5"
        data-active={current ? "" : undefined}
        onPointerLeave={() => setHover(null)}
        onKeyDown={move}
      >
        {items.map((it, i) => (
          <li key={it.id}>
            <button
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              tabIndex={i === cursor ? 0 : -1}
              aria-label={`${it.name}: ${it.meta}`}
              aria-pressed={pinned === it.id}
              data-on={current === it.id || undefined}
              data-forge={it.forge || undefined}
              onPointerEnter={(e) => e.pointerType === "mouse" && setHover(it.id)}
              onFocus={() => {
                setCursor(i);
                setHover(it.id);
              }}
              onBlur={() => setHover(null)}
              onClick={() => setPinned((p) => (p === it.id ? null : it.id))}
              className="focus-item tool-tile grid aspect-square w-full place-items-center rounded-[10px] outline-none sm:rounded-xl"
            >
              {it.glyph}
            </button>
          </li>
        ))}
      </ul>
      <div className="flex min-h-12 items-end justify-between gap-3" aria-live="polite">
        {item ? (
          <p key={item.id} className="name-in min-w-0">
            <span className="font-headline block truncate text-[1.25rem] leading-tight text-ink-50">{item.name}</span>
            <span className="block truncate text-[0.75rem] text-signal">{item.meta}</span>
          </p>
        ) : (
          <p className="min-w-0 text-[0.8125rem] leading-snug text-ink-400">
            Passe o mouse ou toque num ícone para ver o nome.
          </p>
        )}
        <span className="shrink-0 font-mono text-[0.6875rem] text-ink-500">{total} no catálogo</span>
      </div>
    </div>
  );
}
