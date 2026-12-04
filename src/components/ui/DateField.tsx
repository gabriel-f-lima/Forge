"use client";

import { useCallback, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils/cn";
import { focusNext, popupClass, popupHost, triggerClass, usePopupPosition } from "./popup";

/**
 * Data com calendário da FORGE em português (no lugar do <input type="date">, que abre o
 * calendário do sistema, em inglês e com outro visual). Valor no formato AAAA-MM-DD.
 * Teclado: setas mudam o dia, PageUp/PageDown o mês, Home/End a semana, Enter escolhe, Esc fecha.
 */

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const WEEK = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const WEEK_LONG = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

const utc = (iso: string) => {
  const m = ISO.exec(iso);
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
};
const iso = (d: Date) => d.toISOString().slice(0, 10);
const shift = (value: string, days: number) => {
  const d = utc(value)!;
  d.setUTCDate(d.getUTCDate() + days);
  return iso(d);
};
const shiftMonth = (value: string, months: number) => {
  const d = utc(value)!;
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return iso(d);
};
/** Hoje no horário de Brasília. */
export const todayBr = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
/** "04/12/2026". */
export const dateLabel = (value: string) => (ISO.test(value) ? value.split("-").reverse().join("/") : "");

function Arrow({ dir }: { dir: "left" | "right" }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
      <path d={dir === "left" ? "M10 4 6 8l4 4" : "m6 4 4 4-4 4"} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function DateField({
  value,
  defaultValue = "",
  onChange,
  name,
  id,
  label,
  labelId,
  min,
  max,
  placeholder = "Escolha a data",
  size = "md",
  invalid = false,
  clearable = false,
  className,
}: {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Envia o valor em formulários (input oculto). */
  name?: string;
  id?: string;
  /** Nome acessível quando não há rótulo visível. */
  label?: string;
  /** id do rótulo visível: o leitor de tela anuncia o rótulo e a data escolhida. */
  labelId?: string;
  min?: string;
  max?: string;
  placeholder?: string;
  size?: "sm" | "md";
  invalid?: boolean;
  clearable?: boolean;
  className?: string;
}) {
  const uid = useId();
  const buttonId = id ?? `${uid}-btn`;
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [focus, setFocus] = useState(""); // dia com o foco do teclado (define o mês mostrado)
  const open = !!host;
  const today = todayBr();

  const allowed = (d: string) => (!min || d >= min) && (!max || d <= max);
  const clamp = (d: string) => (min && d < min ? min : max && d > max ? max : d);

  const dismiss = useCallback(() => setHost(null), []);
  usePopupPosition(open, button, panel, { onDismiss: dismiss, maxHeight: 420, minWidth: 316, matchWidth: false });

  // o foco do teclado vai para o dia logo depois de desenhar (antes da próxima tecla)
  const wantFocus = useRef(false);
  const focusDay = (d: string) => {
    wantFocus.current = true;
    setFocus(d);
  };
  useLayoutEffect(() => {
    if (!open || !wantFocus.current) return;
    const el = panel.current?.querySelector<HTMLButtonElement>(`[data-day="${focus}"]`);
    if (!el) return;
    wantFocus.current = false;
    el.focus({ preventScroll: true });
  }, [focus, open, host]);
  const show = () => {
    setHost(popupHost(button.current));
    focusDay(clamp(ISO.test(current) ? current : today));
  };
  const close = (back = true) => {
    setHost(null);
    if (back) button.current?.focus();
  };
  const choose = (d: string) => {
    if (!allowed(d)) return;
    if (value === undefined) setInner(d);
    onChange?.(d);
    close();
  };

  // mês mostrado: o do dia em foco
  const f = utc(focus) ?? utc(today)!;
  const year = f.getUTCFullYear();
  const month = f.getUTCMonth();
  const first = new Date(Date.UTC(year, month, 1));
  const start = shift(iso(first), -first.getUTCDay());
  const days = Array.from({ length: 42 }, (_, i) => shift(start, i));
  const weeks = [0, 1, 2, 3, 4, 5].map((w) => days.slice(w * 7, w * 7 + 7)).filter((w, i) => i < 5 || w.some((d) => utc(d)!.getUTCMonth() === month));
  const prevMonthEnd = shift(iso(first), -1);
  const nextMonthStart = iso(new Date(Date.UTC(year, month + 1, 1)));
  const canPrev = !min || prevMonthEnd >= min;
  const canNext = !max || nextMonthStart <= max;

  const onGridKey = (e: React.KeyboardEvent) => {
    const moves: Record<string, () => string> = {
      ArrowLeft: () => shift(focus, -1),
      ArrowRight: () => shift(focus, 1),
      ArrowUp: () => shift(focus, -7),
      ArrowDown: () => shift(focus, 7),
      PageUp: () => shiftMonth(focus, -1),
      PageDown: () => shiftMonth(focus, 1),
      Home: () => shift(focus, -utc(focus)!.getUTCDay()),
      End: () => shift(focus, 6 - utc(focus)!.getUTCDay()),
    };
    if (moves[e.key]) {
      e.preventDefault();
      focusDay(clamp(moves[e.key]()));
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (e.key === "Tab") {
      // sai do calendário pelo primeiro ou pelo último botão: fecha e segue o formulário
      const items = [...(panel.current?.querySelectorAll<HTMLButtonElement>("button:not([disabled])") ?? [])].filter((b) => b.tabIndex !== -1);
      const edge = e.shiftKey ? items[0] : items[items.length - 1];
      if (document.activeElement === edge) {
        e.preventDefault();
        setHost(null);
        focusNext(button.current, e.shiftKey);
      }
    }
  };

  const shown = utc(current);
  const titleId = `${uid}-mes`;

  return (
    <>
      {name && <input type="hidden" name={name} value={current} />}
      <button
        ref={button}
        id={buttonId}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby={labelId && !label ? `${labelId} ${buttonId}` : undefined}
        aria-label={label ? `${label}${shown ? `: ${dateLabel(current)}` : ""}` : undefined}
        onClick={() => (open ? close() : show())}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            show();
          }
        }}
        className={cn(
          triggerClass,
          size === "sm" ? "h-9 px-3 text-[0.8125rem]" : "h-11 px-3.5 text-[0.9375rem]",
          open && "border-signal/70 ring-[3px] ring-signal/15",
          invalid && "border-danger/70",
          className,
        )}
      >
        <span className={cn("flex min-w-0 items-baseline gap-2", !shown && "text-ink-500")}>
          <span className="tabular-nums">{shown ? dateLabel(current) : placeholder}</span>
          {shown && <span className="truncate text-[0.75rem] text-ink-400">{WEEK_LONG[shown.getUTCDay()]}</span>}
        </span>
        <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-4 shrink-0", open ? "text-signal" : "text-ink-400")}>
          <rect x="2.5" y="3.5" width="11" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </button>
      {open &&
        host &&
        createPortal(
          <div
            ref={panel}
            role="dialog"
            aria-modal="false"
            aria-labelledby={titleId}
            onKeyDown={onGridKey}
            className={cn(popupClass, "p-3")}
            style={{ position: "fixed", top: -9999, left: -9999 }}
          >
            <div className="flex items-center justify-between gap-2 px-1 pb-2">
              <button type="button" aria-label="Mês anterior" disabled={!canPrev} onClick={() => focusDay(clamp(shiftMonth(focus, -1)))} className="grid size-9 place-items-center rounded-full text-ink-300 transition-colors hover:bg-white/[0.07] hover:text-ink-50 disabled:pointer-events-none disabled:opacity-30">
                <Arrow dir="left" />
              </button>
              <p id={titleId} aria-live="polite" className="text-[0.9375rem] font-semibold capitalize text-ink-50">
                {MONTHS[month]} <span className="font-normal text-ink-300">{year}</span>
              </p>
              <button type="button" aria-label="Próximo mês" disabled={!canNext} onClick={() => focusDay(clamp(shiftMonth(focus, 1)))} className="grid size-9 place-items-center rounded-full text-ink-300 transition-colors hover:bg-white/[0.07] hover:text-ink-50 disabled:pointer-events-none disabled:opacity-30">
                <Arrow dir="right" />
              </button>
            </div>
            <table role="grid" aria-labelledby={titleId} className="w-full border-separate border-spacing-0.5">
              <thead>
                <tr>
                  {WEEK.map((w, i) => (
                    <th key={w} scope="col" abbr={WEEK_LONG[i]} className="h-8 text-[0.6875rem] font-medium uppercase tracking-wider text-ink-500">
                      {w}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {weeks.map((week) => (
                  <tr key={week[0]}>
                    {week.map((d) => {
                      const dt = utc(d)!;
                      const out = dt.getUTCMonth() !== month;
                      const ok = allowed(d);
                      const selected = d === current;
                      const isToday = d === today;
                      return (
                        <td key={d} className="p-0 text-center">
                          <button
                            type="button"
                            data-day={d}
                            tabIndex={d === focus ? 0 : -1}
                            disabled={!ok}
                            aria-pressed={selected}
                            aria-current={isToday ? "date" : undefined}
                            aria-label={`${dt.getUTCDate()} de ${MONTHS[dt.getUTCMonth()]} de ${dt.getUTCFullYear()}, ${WEEK_LONG[dt.getUTCDay()]}${isToday ? " (hoje)" : ""}`}
                            onClick={() => choose(d)}
                            onFocus={() => setFocus(d)}
                            className={cn(
                              "relative mx-auto grid size-10 place-items-center rounded-xl text-[0.875rem] tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-signal/70",
                              selected
                                ? "bg-[linear-gradient(180deg,#6dffb0,var(--color-signal))] font-semibold text-[#04170c] shadow-[inset_0_1px_0_rgb(255_255_255/0.5),0_0_14px_rgb(45_255_133/0.35)]"
                                : out
                                  ? "text-ink-500 hover:bg-white/[0.05]"
                                  : "text-ink-100 hover:bg-white/[0.08]",
                              isToday && !selected && "text-signal ring-1 ring-inset ring-signal/45",
                              !ok && "cursor-not-allowed opacity-25 hover:bg-transparent",
                            )}
                          >
                            {dt.getUTCDate()}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/[0.07] px-1 pt-2.5">
              {clearable && current ? (
                <button
                  type="button"
                  onClick={() => {
                    if (value === undefined) setInner("");
                    onChange?.("");
                    close();
                  }}
                  className="h-8 rounded-full px-3 text-[0.8125rem] text-ink-300 transition-colors hover:bg-white/[0.07] hover:text-ink-50"
                >
                  Limpar
                </button>
              ) : (
                <span />
              )}
              <button type="button" disabled={!allowed(today)} onClick={() => choose(today)} className="h-8 rounded-full px-3 text-[0.8125rem] font-medium text-signal transition-colors hover:bg-signal/10 disabled:pointer-events-none disabled:opacity-30">
                Hoje
              </button>
            </div>
          </div>,
          host,
        )}
    </>
  );
}
