"use client";

import { useState } from "react";
import { RichText } from "@/components/content/RichText";
import { cn } from "@/lib/utils/cn";
import type { Rich, UiElement } from "@/types/library";

interface InterfaceMockProps {
  app: string;
  url: string;
  nav?: { label: string; active?: boolean; marker?: number }[];
  title: string;
  elements: UiElement[];
  markers: { n: number; text: Rich }[];
  caption?: Rich;
}

function Marker({ n, active }: { n?: number; active: number | null }) {
  if (!n) return null;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "absolute -top-2 -right-2 z-10 flex size-5 items-center justify-center bg-signal text-[0.625rem] font-bold text-void shadow-[0_0_0_3px_var(--color-ink-950)] transition-transform duration-300 rounded-md",
        active === n && "scale-125 shadow-[0_0_0_3px_var(--color-ink-950),0_0_16px_rgb(45_255_133/0.9)]",
      )}
    >
      {n}
    </span>
  );
}

/**
 * Representação visual de uma interface externa com marcadores numerados:
 * mostra exatamente onde clicar, sem depender de capturas que envelhecem.
 */
export function InterfaceMock({ app, url, nav, title, elements, markers, caption }: InterfaceMockProps) {
  const [active, setActive] = useState<number | null>(null);

  const ring = (n?: number) => (n && active === n ? "outline outline-2 outline-offset-2 outline-signal" : "");

  const render = (el: UiElement, key: number): React.ReactNode => {
    switch (el.kind) {
      case "row":
        return (
          <div key={key} className="flex flex-wrap items-end justify-between gap-3">
            {el.items.map((it, i) => render(it, i))}
          </div>
        );
      case "text":
        return (
          <p key={key} className={cn("relative text-[0.75rem]", el.muted ? "text-ink-400" : "text-ink-200", ring(el.marker))}>
            {el.text}
            <Marker n={el.marker} active={active} />
          </p>
        );
      case "button":
        return (
          <span
            key={key}
            className={cn(
              "relative inline-flex h-8 items-center px-3 text-[0.75rem] font-medium",
              el.primary ? "bg-ink-50 text-void" : "border border-ink-600 text-ink-200",
              ring(el.marker),
            )}
          >
            {el.label}
            <Marker n={el.marker} active={active} />
          </span>
        );
      case "input":
      case "select":
        return (
          <div key={key} className={cn("relative min-w-[9rem] flex-1", ring(el.marker))}>
            <p className="mb-1 text-[0.625rem] text-ink-400">{el.label}</p>
            <div className="flex h-8 items-center justify-between rounded-lg border border-white/12 bg-ink-900 px-2.5 text-[0.75rem] text-ink-100">
              <span className="truncate">{el.value ?? ""}</span>
              {el.kind === "select" && <span className="text-ink-400">▾</span>}
            </div>
            <Marker n={el.marker} active={active} />
          </div>
        );
      case "toggle":
        return (
          <div key={key} className={cn("relative flex items-center gap-2 text-[0.75rem] text-ink-200", ring(el.marker))}>
            <span className={cn("flex h-4 w-7 items-center p-0.5", el.on ? "justify-end bg-signal" : "bg-ink-600")}>
              <i className="block size-3 bg-ink-950" />
            </span>
            {el.label}
            <Marker n={el.marker} active={active} />
          </div>
        );
      case "secret":
        return (
          <div key={key} className={cn("relative", ring(el.marker))}>
            <p className="mb-1 text-[0.625rem] text-ink-400">{el.label}</p>
            <div className="flex h-8 items-center justify-between gap-3 rounded-lg border border-dashed border-white/20 bg-ink-900 px-2.5">
              <span className="truncate font-mono text-[0.6875rem] text-ink-100">{el.value}</span>
              <span className="shrink-0 text-[0.625rem] text-ink-400">Copiar</span>
            </div>
            <Marker n={el.marker} active={active} />
          </div>
        );
      case "tabs":
        return (
          <div key={key} className={cn("relative flex gap-4 border-b border-white/[0.06]", ring(el.marker))}>
            {el.items.map((t, i) => (
              <span key={t} className={cn("pb-2 text-[0.75rem]", i === el.active ? "border-b border-ink-50 text-ink-50" : "text-ink-400")}>
                {t}
              </span>
            ))}
            <Marker n={el.marker} active={active} />
          </div>
        );
      case "table":
        return (
          <div key={key} className={cn("relative overflow-x-auto rounded-2xl border border-white/[0.08]", ring(el.marker))}>
            <table className="w-full text-left text-[0.6875rem]">
              <thead className="text-ink-400">
                <tr>
                  {el.columns.map((c) => (
                    <th key={c} className="border-b border-white/[0.06] px-2.5 py-1.5 font-normal">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-ink-300">
                {el.rows.map((r, i) => (
                  <tr key={i}>
                    {r.map((c, j) => (
                      <td key={j} className="border-b border-white/[0.05] px-2.5 py-1.5 last:border-b-0">
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <Marker n={el.marker} active={active} />
          </div>
        );
    }
  };

  return (
    <figure className="my-6">
      <div className="grid gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.06] lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        {/* janela */}
        <div className="bg-ink-950 p-3 sm:p-4" aria-hidden="true">
          <div className="rounded-lg border border-white/12 bg-void">
            <div className="flex items-center gap-3 border-b border-white/[0.06] px-3 py-2">
              <span className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <i key={i} className="block size-1.5 bg-ink-600 rounded-full" />
                ))}
              </span>
              <span className="min-w-0 flex-1 truncate bg-ink-900 px-2 py-0.5 font-mono text-[0.625rem] text-ink-400">{url}</span>
              <span className="hidden text-[0.625rem] text-ink-400 sm:inline">{app}</span>
            </div>
            <div className={cn("grid grid-cols-1", nav && "sm:grid-cols-[8.5rem_minmax(0,1fr)]")}>
              {nav && (
                <ul className="no-scrollbar flex gap-1 overflow-x-auto border-b border-white/[0.06] p-2 pt-3 pr-4 sm:flex-col sm:overflow-visible sm:border-r sm:border-b-0 sm:pt-2 sm:pr-2">
                  {nav.map((item) => (
                    <li key={item.label} className={cn("relative shrink-0", ring(item.marker))}>
                      <span className={cn("block px-2 py-1.5 text-[0.6875rem]", item.active ? "bg-ink-800 text-ink-50" : "text-ink-400")}>{item.label}</span>
                      <Marker n={item.marker} active={active} />
                    </li>
                  ))}
                </ul>
              )}
              <div className="min-w-0 space-y-4 py-4 pr-6 pl-4">
                <p className="text-[0.875rem] font-semibold text-ink-50">{title}</p>
                {elements.map((el, i) => render(el, i))}
              </div>
            </div>
          </div>
        </div>
        {/* legenda */}
        <ol className="bg-ink-950 p-2">
          {markers.map((m) => (
            <li key={m.n}>
              <button
                type="button"
                onMouseEnter={() => setActive(m.n)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(m.n)}
                onBlur={() => setActive(null)}
                onClick={() => setActive((v) => (v === m.n ? null : m.n))}
                aria-pressed={active === m.n}
                className={cn("flex w-full gap-3 p-2.5 text-left transition-colors", active === m.n ? "bg-ink-900" : "hover:bg-ink-900/60")}
              >
                <span className="flex size-5 shrink-0 items-center justify-center bg-signal text-[0.625rem] font-bold text-void rounded-md">{m.n}</span>
                <span className="text-[0.8125rem] leading-relaxed text-ink-300">
                  <RichText text={m.text} />
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      {caption && (
        <figcaption className="mt-3 flex items-start gap-2 text-[0.75rem] leading-relaxed text-ink-400">
          <i aria-hidden="true" className="mt-1.5 block size-1 shrink-0 bg-ink-500 rounded-full" />
          <RichText text={caption} />
        </figcaption>
      )}
    </figure>
  );
}
