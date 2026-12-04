"use client";

import { useCallback, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils/cn";
import { fold, popupClass, popupHost, usePopupPosition } from "./popup";
import { Check, Chevron } from "./Select";

/**
 * Campo de texto livre com sugestões (no lugar do <datalist>, que cada navegador desenha
 * de um jeito). Digitar filtra a lista; setas, Enter e Esc funcionam; dá para escrever algo
 * que não está na lista.
 */
export function Combobox({
  value,
  onChange,
  suggestions,
  id,
  label,
  name,
  placeholder,
  maxLength,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  suggestions: string[];
  id?: string;
  label?: string;
  name?: string;
  placeholder?: string;
  maxLength?: number;
  className?: string;
}) {
  const uid = useId();
  const listId = `${uid}-list`;
  const wrap = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [active, setActive] = useState(-1);
  const [typed, setTyped] = useState(false);
  const open = !!host;

  // ao abrir pela seta mostra tudo; digitando, filtra
  const items = useMemo(() => {
    const q = fold(value.trim());
    if (!typed || !q) return suggestions;
    const starts = suggestions.filter((s) => fold(s).startsWith(q));
    const has = suggestions.filter((s) => !fold(s).startsWith(q) && fold(s).includes(q));
    return [...starts, ...has];
  }, [suggestions, value, typed]);
  const visible = open && items.length > 0;

  const dismiss = useCallback(() => setHost(null), []);
  usePopupPosition(visible, wrap, list, { onDismiss: dismiss, maxHeight: 280 });

  const show = (filter: boolean) => {
    setTyped(filter);
    setActive(-1);
    setHost(popupHost(wrap.current));
  };
  const pick = (s: string) => {
    onChange(s);
    setHost(null);
    input.current?.focus();
  };
  const optionId = (i: number) => `${uid}-opt-${i}`;
  const go = (i: number) => {
    setActive(i);
    document.getElementById(optionId(i))?.scrollIntoView({ block: "nearest" });
  };

  return (
    <div ref={wrap} className={cn("relative flex h-11 w-full items-center rounded-xl border border-white/12 bg-void/60 transition-colors focus-within:border-signal/70 focus-within:ring-[3px] focus-within:ring-signal/15 hover:border-white/25", className)}>
      <input
        ref={input}
        id={id}
        name={name}
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-label={label}
        aria-autocomplete="list"
        aria-expanded={visible}
        aria-controls={visible ? listId : undefined}
        aria-activedescendant={visible && active >= 0 ? optionId(active) : undefined}
        onChange={(e) => {
          onChange(e.target.value);
          if (!open) show(true);
          else {
            setTyped(true);
            setActive(-1);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            if (!open) show(false);
            else if (items.length) go(Math.min(items.length - 1, active + 1));
          } else if (e.key === "ArrowUp" && visible) {
            e.preventDefault();
            go(Math.max(0, active - 1));
          } else if (e.key === "Enter" && visible && active >= 0) {
            e.preventDefault();
            pick(items[active]);
          } else if (e.key === "Escape" && open) {
            e.preventDefault();
            e.stopPropagation();
            setHost(null);
          } else if (e.key === "Tab") setHost(null);
        }}
        className="h-full min-w-0 flex-1 bg-transparent pl-3.5 text-[0.9375rem] text-ink-50 outline-none placeholder:text-ink-500"
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label={open ? "Fechar sugestões" : "Ver sugestões"}
        onClick={() => {
          if (open) setHost(null);
          else show(false);
          input.current?.focus();
        }}
        className="grid h-full w-10 shrink-0 place-items-center rounded-r-xl"
      >
        <Chevron open={visible} />
      </button>
      {visible &&
        host &&
        createPortal(
          <ul ref={list} id={listId} role="listbox" aria-label={label ?? "Sugestões"} className={popupClass} style={{ position: "fixed", top: -9999, left: -9999 }}>
            {items.map((s, i) => {
              const chosen = fold(s) === fold(value.trim());
              return (
                <li
                  key={s}
                  id={optionId(i)}
                  role="option"
                  aria-selected={chosen}
                  onPointerEnter={() => setActive(i)}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => pick(s)}
                  className={cn("flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-[0.875rem] transition-colors", i === active ? "bg-white/[0.07] text-ink-50" : "text-ink-200", chosen && "font-medium text-ink-50")}
                >
                  <span className="truncate">{s}</span>
                  {chosen && <Check />}
                </li>
              );
            })}
          </ul>,
          host,
        )}
    </div>
  );
}
