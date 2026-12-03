"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { RichText } from "@/components/content/RichText";
import { track } from "@/integrations/analytics";
import { tokenClass, tokenizeLines, type Token } from "@/lib/code/highlight";
import { cn } from "@/lib/utils/cn";
import type { CodeAnnotation, CodeLanguage, Rich } from "@/types/library";

const languageLabel: Record<CodeLanguage, string> = {
  bash: "bash",
  powershell: "powershell",
  json: "json",
  typescript: "typescript",
  javascript: "javascript",
  python: "python",
  env: ".env",
  sql: "sql",
  text: "texto",
};

export function CopyButton({ text, label = "Copiar", id }: { text: string; label?: string; id?: string }) {
  const [state, setState] = useState<"idle" | "ok" | "fail">("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("ok");
      track({ name: "code_copied", props: { id: id ?? "code" } });
    } catch {
      setState("fail");
    }
    setTimeout(() => setState("idle"), 1600);
  };
  return (
    <button
      type="button"
      onClick={copy}
      className={cn(
        "flex h-7 items-center gap-2 px-2 text-[0.75rem] transition-colors font-medium",
        state === "ok" ? "text-signal" : state === "fail" ? "text-danger" : "text-ink-400 hover:text-ink-50",
      )}
    >
      <span aria-hidden="true" className="grid grid-cols-2 gap-px">
        {[0, 1, 2, 3].map((i) => (
          <i key={i} className={cn("block size-[3px]", state === "ok" ? "bg-signal" : i === 3 ? "bg-transparent" : "bg-current")} />
        ))}
      </span>
      <span aria-live="polite">{state === "ok" ? "Copiado" : state === "fail" ? "Falhou" : label}</span>
    </button>
  );
}

interface SurfaceProps {
  lines: Token[][];
  active?: [number, number] | null;
  markers?: Map<number, number>;
  onMarker?: (n: number | null) => void;
  numbered?: boolean;
}

/** Superfície de código com numeração, destaque de linhas e marcadores de anotação. */
export function CodeSurface({ lines, active, markers, onMarker, numbered = true }: SurfaceProps) {
  return (
    <div className="overflow-x-auto">
      <pre className="min-w-fit py-3 font-mono text-[0.8125rem] leading-6">
        <code className="block">
          {lines.map((line, i) => {
            const n = i + 1;
            const lit = active ? n >= active[0] && n <= active[1] : false;
            const marker = markers?.get(n);
            return (
              <span
                key={i}
                className={cn(
                  "relative flex pr-4 transition-colors duration-200",
                  lit && "bg-signal/[0.08]",
                  active && !lit && "opacity-45",
                )}
              >
                {lit && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-0.5 bg-signal" />}
                {numbered && (
                  <span className="sticky left-0 flex w-11 shrink-0 select-none items-center justify-end bg-ink-950 pr-3 text-[0.6875rem] text-ink-600">
                    {marker ? (
                      <button
                        type="button"
                        aria-label={`Anotação ${marker}`}
                        onMouseEnter={() => onMarker?.(marker)}
                        onMouseLeave={() => onMarker?.(null)}
                        onFocus={() => onMarker?.(marker)}
                        onBlur={() => onMarker?.(null)}
                        className="flex size-4 items-center justify-center bg-signal font-sans text-[0.625rem] font-semibold text-void rounded-md"
                      >
                        {marker}
                      </button>
                    ) : (
                      n
                    )}
                  </span>
                )}
                <span className={cn("whitespace-pre", !numbered && "pl-4")}>
                  {line.length ? line.map((t, j) => (
                    <span key={j} className={tokenClass[t.kind]}>
                      {t.value}
                    </span>
                  )) : " "}
                </span>
              </span>
            );
          })}
        </code>
      </pre>
    </div>
  );
}

function Frame({ title, copyText, children, id }: { title: React.ReactNode; copyText: string; children: React.ReactNode; id?: string }) {
  return (
    <div className="my-6 doc-box">
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] pl-4">
        <div className="min-w-0 truncate font-mono text-[0.6875rem] text-ink-400">{title}</div>
        <CopyButton text={copyText} label="Copiar código" id={id} />
      </div>
      {children}
    </div>
  );
}

interface CodeBlockProps {
  language: CodeLanguage;
  code: string;
  filename?: string;
  caption?: Rich;
  annotations?: CodeAnnotation[];
}

export function CodeBlock({ language, code, filename, caption, annotations }: CodeBlockProps) {
  const lines = useMemo(() => tokenizeLines(code, language), [code, language]);
  const [active, setActive] = useState<number | null>(null);
  const markers = useMemo(() => new Map((annotations ?? []).map((a, i) => [a.lines[0], i + 1])), [annotations]);
  const range = active ? annotations?.[active - 1]?.lines ?? null : null;

  return (
    <figure className="my-6">
      <Frame title={filename ?? languageLabel[language]} copyText={code} id={filename}>
        <CodeSurface lines={lines} active={range} markers={markers} onMarker={setActive} numbered={lines.length > 3 || !!annotations} />
      </Frame>
      {annotations && (
        <ol className="-mt-3 grid gap-px overflow-hidden rounded-b-2xl border border-t-0 border-white/[0.08] bg-white/[0.06] sm:grid-cols-2">
          {annotations.map((a, i) => (
            <li key={a.label} className="bg-ink-950">
              <button
                type="button"
                onMouseEnter={() => setActive(i + 1)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(i + 1)}
                onBlur={() => setActive(null)}
                onClick={() => setActive((v) => (v === i + 1 ? null : i + 1))}
                aria-pressed={active === i + 1}
                className={cn("flex h-full w-full gap-3 p-3.5 text-left transition-colors", active === i + 1 ? "bg-ink-900" : "hover:bg-ink-900/60")}
              >
                <span className={cn("flex size-4 shrink-0 items-center justify-center text-[0.625rem] font-semibold", active === i + 1 ? "bg-signal text-void" : "bg-ink-700 text-ink-200")}>
                  {i + 1}
                </span>
                <span className="text-[0.8125rem] leading-relaxed text-ink-300">
                  <span className="mb-0.5 block font-medium text-ink-50">{a.label}</span>
                  <RichText text={a.text} />
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
      {caption && (
        <figcaption className="mt-3 text-[0.8125rem] leading-relaxed text-ink-400">
          <RichText text={caption} />
        </figcaption>
      )}
    </figure>
  );
}

interface CodeTabsProps {
  tabs: { label: string; language: CodeLanguage; code: string; filename?: string }[];
  caption?: Rich;
}

export function CodeTabs({ tabs, caption }: CodeTabsProps) {
  const [index, setIndex] = useState(0);
  const tab = tabs[index];
  const lines = useMemo(() => tokenizeLines(tab.code, tab.language), [tab]);

  return (
    <figure className="my-6">
      <div className="doc-box">
        <div className="flex items-center justify-between gap-2 border-b border-white/[0.06]">
          <div role="tablist" aria-label="Variações" className="no-scrollbar flex min-w-0 overflow-x-auto">
            {tabs.map((t, i) => (
              <button
                key={t.label}
                type="button"
                role="tab"
                aria-selected={i === index}
                onClick={() => setIndex(i)}
                className={cn(
                  "relative h-9 shrink-0 px-4 font-mono text-[0.6875rem] transition-colors",
                  i === index ? "text-ink-50" : "text-ink-400 hover:text-ink-200",
                )}
                style={{} as CSSProperties}
              >
                {t.label}
                {i === index && <span aria-hidden="true" className="absolute inset-x-3 bottom-0 h-px bg-signal" />}
              </button>
            ))}
          </div>
          <CopyButton text={tab.code} label="Copiar código" id={tab.filename} />
        </div>
        {tab.filename && <p className="border-b border-white/[0.05] px-4 py-1.5 font-mono text-[0.625rem] text-ink-400">{tab.filename}</p>}
        <div role="tabpanel">
          <CodeSurface lines={lines} numbered={lines.length > 3} />
        </div>
      </div>
      {caption && (
        <figcaption className="mt-3 text-[0.8125rem] leading-relaxed text-ink-400">
          <RichText text={caption} />
        </figcaption>
      )}
    </figure>
  );
}

interface ConfigBlockProps {
  title?: string;
  filename?: string;
  entries: { key: string; value: string; description: Rich; secret?: boolean }[];
}

export function ConfigBlock({ title, filename, entries }: ConfigBlockProps) {
  const text = entries.map((e) => `${e.key}=${e.value}`).join("\n");
  return (
    <figure className="my-6 doc-box">
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] pl-4">
        <p className="truncate text-[0.75rem] text-ink-400 font-medium">
          {title ?? "Configuração"}
          {filename && <span className="ml-2 font-mono normal-case tracking-normal text-ink-400">{filename}</span>}
        </p>
        <CopyButton text={text} label="Copiar" id={filename} />
      </div>
      <dl>
        {entries.map((e) => (
          <div key={e.key} className="grid gap-2 border-b border-white/[0.05] px-4 py-3.5 last:border-b-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:gap-6">
            <dt className="min-w-0">
              <span className="block font-mono text-[0.8125rem] text-[#9ccfff]">{e.key}</span>
              <span className="mt-1 flex items-center gap-2 font-mono text-[0.75rem] text-signal-bright">
                <span className="truncate">{e.value}</span>
                {e.secret && <span className="shrink-0 bg-warn/10 px-1.5 py-px text-[0.75rem] text-warn font-medium">segredo</span>}
              </span>
            </dt>
            <dd className="text-[0.8125rem] leading-relaxed text-ink-300">
              <RichText text={e.description} />
            </dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}
