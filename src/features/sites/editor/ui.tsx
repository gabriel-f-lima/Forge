"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { segmentClass } from "@/components/ui/Chip";
import { cn } from "@/lib/utils/cn";
import { COLOR_LABELS, COLOR_TOKENS, type ColorToken, type ThemeColors } from "../doc";

/** Peças de interface do editor: as mesmas da plataforma (cantos arredondados, botões com relevo). */

export const inputClass =
  "w-full rounded-xl border border-white/12 bg-void/60 px-3 py-2 text-[0.875rem] text-ink-50 outline-none transition-colors placeholder:text-ink-500 hover:border-white/25 focus:border-signal/70 focus:ring-[3px] focus:ring-signal/15";

const PATHS = {
  back: <path d="M15 18l-6-6 6-6" />,
  undo: <path d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />,
  redo: <path d="m15 14 5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />,
  desktop: (
    <>
      <rect x="3" y="4" width="18" height="12" rx="1.5" />
      <path d="M8 20h8M12 16v4" />
    </>
  ),
  tablet: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M11 18h2" />
    </>
  ),
  mobile: (
    <>
      <rect x="7" y="3" width="10" height="18" rx="2" />
      <path d="M11 18h2" />
    </>
  ),
  sparkles: <path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15ZM5 14l.6 1.4L7 16l-1.4.6L5 18l-.6-1.4L3 16l1.4-.6L5 14Z" />,
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  eyeOff: <path d="M3 3l18 18M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2" />,
  up: <path d="m6 15 6-6 6 6" />,
  down: <path d="m6 9 6 6 6-6" />,
  copy: (
    <>
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
    </>
  ),
  trash: <path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="10" r="2" />
      <path d="m3 18 6-6 4 4 3-3 5 5" />
    </>
  ),
  upload: <path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />,
  download: <path d="M12 4v12M7 11l5 5 5-5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />,
  external: <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />,
  check: <path d="m5 12 5 5 9-10" />,
  alert: <path d="M12 9v4M12 17h.01M10.3 3.9 2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />,
  layers: <path d="m12 3 9 5-9 5-9-5 9-5ZM3 13l9 5 9-5M3 17.5l9 5 9-5" />,
  palette: (
    <>
      <path d="M12 3a9 9 0 0 0 0 18c1 0 1.5-.8 1.5-1.6 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5c0-4-4-7.4-9-7.4Z" />
      <circle cx="7.5" cy="11" r="1" fill="currentColor" />
      <circle cx="10.5" cy="7.5" r="1" fill="currentColor" />
      <circle cx="15" cy="7.5" r="1" fill="currentColor" />
    </>
  ),
  pencil: <path d="M4 20h4L19 9l-4-4L4 16v4ZM14 6l4 4" />,
  more: (
    <>
      <circle cx="5" cy="12" r="1.2" fill="currentColor" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" />
      <circle cx="19" cy="12" r="1.2" fill="currentColor" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </>
  ),
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 16, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("shrink-0", className)}>
      {PATHS[name]}
    </svg>
  );
}

/** Botão só com ícone (barra superior, barra flutuante). */
export function IconButton({
  icon,
  label,
  onClick,
  disabled,
  active,
  className,
  tone = "default",
}: {
  icon: IconName;
  label: string;
  onClick?: () => void;
  disabled?: boolean;
  active?: boolean;
  className?: string;
  tone?: "default" | "danger";
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={cn(
        "grid size-9 place-items-center rounded-xl transition-colors disabled:cursor-not-allowed disabled:opacity-30",
        active ? "bg-white/[0.1] text-ink-50 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]" : tone === "danger" ? "text-ink-300 hover:bg-danger/15 hover:text-danger" : "text-ink-300 hover:bg-white/[0.06] hover:text-ink-50",
        className,
      )}
    >
      <Icon name={icon} size={17} />
    </button>
  );
}

export function Button({
  children,
  onClick,
  disabled,
  tone = "default",
  size = "md",
  className,
  type = "button",
  icon,
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  tone?: "default" | "primary" | "danger" | "ghost";
  size?: "sm" | "md";
  className?: string;
  type?: "button" | "submit";
  icon?: IconName;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 font-medium disabled:cursor-not-allowed disabled:opacity-40",
        size === "sm" ? "h-8 px-3 text-[0.75rem] [--cut:6px]" : "h-10 px-4 text-[0.8125rem] [--cut:8px]",
        // botões com relevo da plataforma (verde, vidro escuro e perigo)
        tone === "primary" && "btn-forge",
        tone === "default" && "btn-forge btn-line",
        tone === "danger" && "btn-forge btn-danger",
        tone === "ghost" && "rounded-full text-ink-300 transition-colors hover:bg-white/[0.06] hover:text-ink-50",
        className,
      )}
    >
      {icon && <Icon name={icon} size={15} />}
      {children}
    </button>
  );
}

/** Bloco de um painel: título pequeno + conteúdo. */
export function Field({ label, hint, children, className }: { label?: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("px-4 py-4", className)}>
      {label && <p className="mb-2.5 text-[0.75rem] font-medium text-ink-300">{label}</p>}
      {children}
      {hint && <p className="mt-2 text-[0.6875rem] leading-relaxed text-ink-400">{hint}</p>}
    </div>
  );
}

export function Divider() {
  return <div className="mx-4 border-t border-white/[0.06]" />;
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
  className,
}: {
  value: T | null;
  options: { value: T; label: ReactNode; title?: string }[];
  onChange: (v: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("well-3d flex rounded-full p-1", className)}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          title={o.title}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex min-h-8 flex-1 items-center justify-center px-2 text-[0.75rem]",
            segmentClass(value === o.value),
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Swatches({ value, colors, onChange, label }: { value: ColorToken; colors: ThemeColors; onChange: (t: ColorToken) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {COLOR_TOKENS.map((t) => (
        <button
          key={t}
          type="button"
          role="radio"
          aria-checked={value === t}
          title={COLOR_LABELS[t]}
          aria-label={COLOR_LABELS[t]}
          onClick={() => onChange(t)}
          className={cn("size-8 rounded-full ring-offset-2 ring-offset-ink-950 transition-transform hover:scale-110", value === t ? "ring-2 ring-signal" : "ring-1 ring-ink-600")}
          style={{ background: colors[t] }}
        />
      ))}
    </div>
  );
}

export function Range({ value, min, max, onChange, suffix, label }: { value: number; min: number; max: number; onChange: (v: number) => void; suffix: string; label: string }) {
  return (
    <div className="mt-3 flex items-center gap-3">
      <input type="range" min={min} max={max} value={value} aria-label={label} onChange={(e) => onChange(Number(e.target.value))} className="flex-1 accent-[#2dff85]" />
      <span className="w-14 text-right font-mono text-[0.6875rem] text-ink-300">
        {value}
        {suffix}
      </span>
    </div>
  );
}

export function Note({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "warn" | "error" | "ok" }) {
  return (
    <div
      className={cn(
        "flex gap-2.5 rounded-xl border px-3 py-2.5 text-[0.75rem] leading-relaxed",
        tone === "warn" && "border-warn/40 bg-warn/5 text-ink-100",
        tone === "error" && "border-danger/50 bg-danger/5 text-ink-100",
        tone === "ok" && "border-signal/40 bg-signal-ghost text-ink-100",
        tone === "default" && "border-white/[0.07] bg-white/[0.03] text-ink-300",
      )}
    >
      {tone !== "default" && <Icon name={tone === "ok" ? "check" : "alert"} size={15} className={cn("mt-px", tone === "ok" ? "text-signal" : tone === "warn" ? "text-warn" : "text-danger")} />}
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Diálogo modal acessível (Esc fecha, foco preso, volta o foco ao fechar). */
export function Dialog({ title, onClose, children, width = "max-w-lg", footer }: { title: string; onClose: () => void; children: ReactNode; width?: string; footer?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("input, textarea, button:not([data-close])")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab" || !ref.current) return;
      const items = [...ref.current.querySelectorAll<HTMLElement>('button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])')].filter((el) => !el.hasAttribute("disabled"));
      if (!items.length) return;
      const [first, last] = [items[0], items[items.length - 1]];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-void/75 p-0 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={cn("flex max-h-[92svh] w-full flex-col overflow-hidden rounded-t-[24px] border border-white/10 bg-[#080b09] shadow-[0_30px_100px_-20px_rgb(0_0_0/0.9)] sm:rounded-[24px]", width)}>
        <div className="flex items-center justify-between gap-4 border-b border-white/[0.06] px-5 py-3.5">
          <h2 className="text-[0.9375rem] font-semibold text-ink-50">{title}</h2>
          <button type="button" data-close="" aria-label="Fechar" onClick={onClose} className="grid size-8 place-items-center rounded-full text-ink-400 hover:bg-white/[0.06] hover:text-ink-50">
            <Icon name="close" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-white/[0.06] px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}
