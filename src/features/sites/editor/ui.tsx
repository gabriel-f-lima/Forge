"use client";

import { cn } from "@/lib/utils/cn";
import { COLOR_LABELS, COLOR_TOKENS, type ColorToken, type ThemeColors } from "../doc";

export const inputClass =
  "w-full border border-ink-600 bg-void px-3 py-2 text-[0.875rem] text-ink-50 outline-none transition-colors placeholder:text-ink-500 focus:border-signal";

export function PanelTitle({ children, hint }: { children: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <div className="border-b border-ink-700 px-4 py-3">
      <h2 className="label-sys text-[0.6875rem] text-ink-200">{children}</h2>
      {hint && <p className="mt-1 text-[0.75rem] leading-relaxed text-ink-500">{hint}</p>}
    </div>
  );
}

export function Group({ label, children, className }: { label?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("border-b border-ink-800 px-4 py-3", className)}>
      {label && <p className="label-sys mb-2 text-[0.5625rem] text-ink-500">{label}</p>}
      {children}
    </div>
  );
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T | null;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "min-w-9 border px-2 py-1.5 text-[0.75rem] transition-colors",
            value === o.value ? "border-signal bg-signal-ghost text-signal" : "border-ink-600 text-ink-200 hover:border-ink-400",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Swatches({
  value,
  colors,
  onChange,
  label,
}: {
  value: ColorToken;
  colors: ThemeColors;
  onChange: (t: ColorToken) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {COLOR_TOKENS.map((t) => (
        <button
          key={t}
          type="button"
          role="radio"
          aria-checked={value === t}
          title={COLOR_LABELS[t]}
          aria-label={COLOR_LABELS[t]}
          onClick={() => onChange(t)}
          className={cn("size-7 border-2 transition-transform hover:scale-110", value === t ? "border-signal" : "border-ink-600")}
          style={{ background: colors[t] }}
        />
      ))}
    </div>
  );
}

/** Controle livre (2ª versão): valor numérico dentro de limites. */
export function Range({
  value,
  min,
  max,
  onChange,
  suffix,
  label,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  suffix: string;
  label: string;
}) {
  return (
    <div className="mt-2 flex items-center gap-3">
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
        className="flex-1 accent-[#2dff85]"
      />
      <span className="w-14 text-right font-mono text-[0.6875rem] text-ink-300">
        {value}
        {suffix}
      </span>
    </div>
  );
}

export function ToolButton({
  children,
  onClick,
  disabled,
  tone = "default",
  className,
  title,
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  tone?: "default" | "primary" | "danger";
  className?: string;
  title?: string;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 border px-3 py-1.5 text-[0.75rem] transition-colors disabled:cursor-not-allowed disabled:opacity-40",
        tone === "primary" && "border-signal bg-signal text-void hover:bg-signal-bright",
        tone === "danger" && "border-ink-600 text-ink-300 hover:border-danger hover:text-danger",
        tone === "default" && "border-ink-600 text-ink-100 hover:border-ink-400",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Note({ children, tone = "default" }: { children: React.ReactNode; tone?: "default" | "warn" | "error" | "ok" }) {
  return (
    <p
      className={cn(
        "border px-3 py-2 text-[0.75rem] leading-relaxed",
        tone === "warn" && "border-warn/40 bg-warn/5 text-ink-200",
        tone === "error" && "border-danger/50 bg-danger/5 text-ink-100",
        tone === "ok" && "border-signal/40 bg-signal-ghost text-ink-100",
        tone === "default" && "border-ink-700 bg-ink-950 text-ink-300",
      )}
    >
      {children}
    </p>
  );
}
