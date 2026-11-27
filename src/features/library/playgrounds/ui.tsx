"use client";

import { cn } from "@/lib/utils/cn";

/** Primitivas visuais compartilhadas pelos playgrounds. */

export const fieldClass =
  "w-full border border-ink-600 bg-ink-900 px-3 py-2 text-[0.8125rem] text-ink-50 outline-none transition-colors placeholder:text-ink-600 focus:border-signal";

export function Field({ label, hint, htmlFor, children }: { label: string; hint?: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="label-sys mb-1.5 flex items-center justify-between gap-3 text-[0.5625rem] text-ink-400">
        <span>{label}</span>
        {hint && <span className="normal-case tracking-normal text-ink-600">{hint}</span>}
      </label>
      {children}
    </div>
  );
}

export function Panel({ title, aside, children, className }: { title: string; aside?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("flex min-w-0 flex-col border border-ink-700 bg-ink-950", className)}>
      <header className="flex min-h-10 items-center justify-between gap-3 border-b border-ink-700 px-4">
        <h4 className="label-sys text-[0.5625rem] text-ink-400">{title}</h4>
        {aside}
      </header>
      <div className="min-w-0 flex-1">{children}</div>
    </section>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="no-scrollbar flex overflow-x-auto">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            "relative h-10 shrink-0 px-3 font-mono text-[0.6875rem] transition-colors",
            value === o.id ? "text-ink-50" : "text-ink-500 hover:text-ink-200",
          )}
        >
          {o.label}
          {value === o.id && <span aria-hidden="true" className="absolute inset-x-2 bottom-0 h-px bg-signal" />}
        </button>
      ))}
    </div>
  );
}

/** Indicador de processamento feito de quadrados. */
export function Working({ label }: { label: string }) {
  return (
    <div className="flex h-full min-h-48 flex-col items-center justify-center gap-4" role="status">
      <span aria-hidden="true" className="grid grid-cols-5 gap-1">
        {Array.from({ length: 15 }, (_, i) => (
          <i key={i} className="block size-2 animate-pulse bg-signal" style={{ animationDelay: `${(i % 5) * 120 + Math.floor(i / 5) * 60}ms` }} />
        ))}
      </span>
      <span className="label-sys text-[0.5625rem] text-ink-400">{label}</span>
    </div>
  );
}
