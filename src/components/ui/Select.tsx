"use client";

import { useCallback, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils/cn";
import { focusNext, fold, popupClass, popupHost, triggerClass, usePopupPosition } from "./popup";

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  /** Texto menor ao lado (ex.: "no ar", "em outro cartão"). */
  hint?: string;
  /** Aparece, mas não dá para escolher. */
  disabled?: boolean;
  /** Estilo do texto da opção (ex.: prévia de fonte). */
  style?: CSSProperties;
}

interface SelectProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options?: SelectOption<T>[];
  groups?: { label: string; options: SelectOption<T>[] }[];
  /** Liga com um <label htmlFor>. */
  id?: string;
  /** Nome acessível quando não há rótulo visível. */
  label?: string;
  /** id do rótulo visível: o leitor de tela anuncia o rótulo e a opção escolhida. */
  labelId?: string;
  /** Envia o valor em formulários (input oculto). */
  name?: string;
  placeholder?: string;
  className?: string;
  size?: "sm" | "md";
  /** Cantos retos (editor de sites). */
  square?: boolean;
  disabled?: boolean;
  invalid?: boolean;
}

export function Chevron({ open, className }: { open?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-4 shrink-0 text-ink-400 transition-transform duration-200", open && "rotate-180 text-signal", className)}>
      <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Check({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-4 shrink-0 text-signal", className)}>
      <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Lista de opções com o visual da FORGE (no lugar do <select> nativo, que cada navegador
 * desenha de um jeito). Acessível: botão + listbox, setas, Home/End, Enter/Espaço, Esc e
 * busca pela letra inicial; fecha ao clicar fora ou sair com Tab. A lista flutua por cima
 * da tela (inclusive dentro de janelas), sem criar rolagem interna.
 */
export function Select<T extends string>({
  value,
  onChange,
  options,
  groups,
  id,
  label,
  labelId,
  name,
  placeholder = "Escolha",
  className,
  size = "md",
  square = false,
  disabled = false,
  invalid = false,
}: SelectProps<T>) {
  const uid = useId();
  const listId = `${uid}-list`;
  const buttonId = id ?? `${uid}-btn`;
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [active, setActive] = useState(0);
  const open = !!host;

  const sections = useMemo(() => groups ?? [{ label: "", options: options ?? [] }], [groups, options]);
  const flat = useMemo(() => sections.flatMap((g) => g.options), [sections]);
  const selected = flat.find((o) => o.value === value);
  const optionId = (i: number) => `${uid}-opt-${i}`;
  const enabled = (i: number) => !!flat[i] && !flat[i].disabled;

  const close = useCallback((focusButton = true) => {
    setHost(null);
    if (focusButton) button.current?.focus();
  }, []);
  const dismiss = useCallback(() => setHost(null), []);
  usePopupPosition(open, button, list, { onDismiss: dismiss, maxHeight: 300 });

  const show = () => {
    if (disabled) return;
    const at = flat.findIndex((o) => o.value === value);
    setActive(at >= 0 ? at : Math.max(0, flat.findIndex((o) => !o.disabled)));
    setHost(popupHost(button.current));
  };
  // a lista recebe o foco logo depois de desenhar (antes da próxima tecla)
  useLayoutEffect(() => {
    if (open) list.current?.focus({ preventScroll: true });
  }, [open]);
  const choose = (i: number) => {
    if (!enabled(i)) return;
    onChange(flat[i].value);
    close();
  };
  /** Próxima opção que dá para escolher, na direção `step`. */
  const move = (from: number, step: number) => {
    for (let i = from + step; i >= 0 && i < flat.length; i += step) if (enabled(i)) return i;
    return from;
  };
  const scrollTo = (i: number) => document.getElementById(optionId(i))?.scrollIntoView({ block: "nearest" });

  const onListKey = (e: React.KeyboardEvent) => {
    let next = active;
    if (e.key === "ArrowDown") next = move(active, 1);
    else if (e.key === "ArrowUp") next = move(active, -1);
    else if (e.key === "Home") next = move(-1, 1);
    else if (e.key === "End") next = move(flat.length, -1);
    else if (e.key === "Enter" || e.key === " ") return (e.preventDefault(), choose(active));
    else if (e.key === "Escape") return (e.preventDefault(), e.stopPropagation(), close());
    else if (e.key === "Tab") {
      e.preventDefault();
      setHost(null);
      return focusNext(button.current, e.shiftKey);
    }
    else if (e.key.length === 1 && /\S/.test(e.key)) {
      // busca pela letra inicial, a partir da opção seguinte
      const k = fold(e.key);
      const order = [...flat.slice(active + 1), ...flat.slice(0, active + 1)];
      const hit = order.find((o) => !o.disabled && fold(o.label).startsWith(k));
      if (hit) next = flat.indexOf(hit);
    } else return;
    e.preventDefault();
    setActive(next);
    scrollTo(next);
  };

  let index = -1;
  const popup =
    open && host
      ? createPortal(
          <ul
            ref={list}
            id={listId}
            role="listbox"
            tabIndex={-1}
            aria-label={label}
            aria-labelledby={label ? undefined : (labelId ?? buttonId)}
            aria-activedescendant={optionId(active)}
            onKeyDown={onListKey}
            className={cn(popupClass, square && "rounded-none")}
            style={{ position: "fixed", top: -9999, left: -9999 }}
          >
            {sections.map((g) => {
              const items = g.options.map((o) => {
                index++;
                const i = index;
                const isSelected = o.value === value;
                return (
                  <li
                    key={o.value}
                    id={optionId(i)}
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={o.disabled || undefined}
                    onPointerEnter={() => !o.disabled && setActive(i)}
                    onClick={() => choose(i)}
                    className={cn(
                      "flex min-h-10 items-center justify-between gap-3 px-3 py-2 text-[0.875rem] transition-colors",
                      square ? "rounded-none" : "rounded-xl",
                      o.disabled ? "cursor-not-allowed text-ink-500" : "cursor-pointer",
                      !o.disabled && (i === active ? "bg-white/[0.07] text-ink-50" : "text-ink-200"),
                      isSelected && "font-medium text-ink-50",
                      g.label && "pl-4",
                    )}
                  >
                    <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                      <span className="truncate" style={o.style}>
                        {o.label}
                      </span>
                      {o.hint && <span className={cn("text-[0.75rem]", o.disabled ? "text-ink-500" : "text-ink-400")}>{o.hint}</span>}
                    </span>
                    {isSelected && <Check />}
                  </li>
                );
              });
              return g.label ? (
                <li key={g.label} role="presentation">
                  <p className="px-3 pb-1 pt-2.5 text-[0.6875rem] font-medium uppercase tracking-[0.12em] text-ink-400">{g.label}</p>
                  <ul role="group" aria-label={g.label}>
                    {items}
                  </ul>
                </li>
              ) : (
                items
              );
            })}
          </ul>,
          host,
        )
      : null;

  return (
    <>
      {name && <input type="hidden" name={name} value={value} />}
      <button
        ref={button}
        id={buttonId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-labelledby={labelId ? `${labelId} ${buttonId}` : undefined}
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={label}
        onClick={() => (open ? close() : show())}
        onKeyDown={(e) => {
          if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
            e.preventDefault();
            show();
          }
        }}
        className={cn(
          triggerClass,
          size === "sm" ? "h-9 px-3 text-[0.8125rem]" : "h-11 px-3.5 text-[0.9375rem]",
          square && "rounded-none",
          open && "border-signal/70 ring-[3px] ring-signal/15",
          invalid && "border-danger/70",
          className,
        )}
      >
        <span className={cn("flex min-w-0 items-baseline gap-2", !selected && "text-ink-500")}>
          <span className="truncate" style={selected?.style}>
            {selected?.label ?? placeholder}
          </span>
          {selected?.hint && <span className="shrink-0 text-[0.75rem] text-ink-400">{selected.hint}</span>}
        </span>
        <Chevron open={open} />
      </button>
      {popup}
    </>
  );
}
