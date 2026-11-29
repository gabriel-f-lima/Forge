"use client";

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils/cn";

export interface SelectOption<T extends string> {
  value: T;
  label: string;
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
  /** Envia o valor em formulários (input oculto). */
  name?: string;
  placeholder?: string;
  className?: string;
}

/**
 * Lista de opções com o visual da FORGE (substitui o <select> nativo).
 * Acessível: botão + listbox, setas, Home/End, Enter/Espaço, Esc e busca pela
 * letra inicial; fecha ao clicar fora ou sair com Tab.
 */
export function Select<T extends string>({ value, onChange, options, groups, id, label, name, placeholder = "Escolha", className }: SelectProps<T>) {
  const uid = useId();
  const listId = `${uid}-list`;
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const [active, setActive] = useState(0);

  const sections = useMemo(() => groups ?? [{ label: "", options: options ?? [] }], [groups, options]);
  const flat = useMemo(() => sections.flatMap((g) => g.options), [sections]);
  const selected = flat.find((o) => o.value === value);
  const optionId = (i: number) => `${uid}-opt-${i}`;

  const show = () => {
    const rect = button.current?.getBoundingClientRect();
    setUp(!!rect && rect.bottom + 300 > window.innerHeight && rect.top > 300);
    setActive(Math.max(0, flat.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const close = (focusButton = true) => {
    setOpen(false);
    if (focusButton) button.current?.focus();
  };
  const choose = (i: number) => {
    const o = flat[i];
    if (o) onChange(o.value);
    close();
  };

  useEffect(() => {
    if (!open) return;
    list.current?.focus();
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  useEffect(() => {
    if (open) document.getElementById(`${uid}-opt-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [open, active, uid]);

  const onListKey = (e: React.KeyboardEvent) => {
    const last = flat.length - 1;
    if (e.key === "ArrowDown") setActive((a) => Math.min(last, a + 1));
    else if (e.key === "ArrowUp") setActive((a) => Math.max(0, a - 1));
    else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(last);
    else if (e.key === "Enter" || e.key === " ") choose(active);
    else if (e.key === "Escape") close();
    else if (e.key === "Tab") return setOpen(false);
    else if (e.key.length === 1 && /\S/.test(e.key)) {
      // busca pela letra inicial, a partir da opção seguinte
      const k = e.key.toLowerCase();
      const order = [...flat.slice(active + 1), ...flat.slice(0, active + 1)];
      const hit = order.find((o) => o.label.toLowerCase().normalize("NFD").startsWith(k));
      if (hit) setActive(flat.indexOf(hit));
    } else return;
    e.preventDefault();
  };

  let index = -1;
  return (
    <div ref={root} className="relative">
      {name && <input type="hidden" name={name} value={value} />}
      <button
        ref={button}
        id={id}
        type="button"
        aria-haspopup="listbox"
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
          "flex h-11 w-full items-center justify-between gap-3 border border-ink-600 bg-void px-3 text-left text-[0.875rem] text-ink-50 outline-none transition-colors hover:border-ink-400 focus-visible:border-signal",
          open && "border-signal",
          className,
        )}
      >
        <span className={cn("truncate", !selected && "text-ink-500")} style={selected?.style}>
          {selected?.label ?? placeholder}
        </span>
        <span
          aria-hidden="true"
          className={cn("size-1.5 shrink-0 border-r-2 border-b-2 border-ink-400 transition-transform", open ? "translate-y-0.5 -rotate-135" : "-translate-y-0.5 rotate-45")}
        />
      </button>
      {open && (
        <ul
          ref={list}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={optionId(active)}
          onKeyDown={onListKey}
          className={cn(
            "absolute inset-x-0 z-50 max-h-72 min-w-full overflow-y-auto border border-ink-600 bg-ink-950 py-1 shadow-[0_18px_50px_-12px_rgb(0_0_0/0.85)] outline-none",
            up ? "bottom-full mb-1" : "top-full mt-1",
          )}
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
                  onPointerEnter={() => setActive(i)}
                  onClick={() => choose(i)}
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-[0.8125rem]",
                    i === active ? "bg-ink-800 text-ink-50" : "text-ink-200",
                    isSelected && "text-signal",
                    g.label && "pl-5",
                  )}
                >
                  <span style={o.style}>{o.label}</span>
                  {isSelected && <span aria-hidden="true">✓</span>}
                </li>
              );
            });
            return g.label ? (
              <li key={g.label} role="presentation">
                <p className="label-sys px-3 pb-1 pt-2.5 text-[0.5625rem] text-ink-500">{g.label}</p>
                <ul role="group" aria-label={g.label}>
                  {items}
                </ul>
              </li>
            ) : (
              items
            );
          })}
        </ul>
      )}
    </div>
  );
}
