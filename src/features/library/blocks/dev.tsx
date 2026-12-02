"use client";

import { useMemo } from "react";
import { RichText } from "@/components/content/RichText";
import { tokenClass, tokenizeLines } from "@/lib/code/highlight";
import { cn } from "@/lib/utils/cn";
import type { Block } from "@/types/library";
import { CopyButton } from "./code";

type Of<T extends Block["type"]> = Extract<Block, { type: T }>;

/** Estrutura de arquivos: mostra onde cada arquivo do guia mora no projeto. */
export function FileTree({ title, entries }: Of<"fileTree">) {
  return (
    <figure className="my-6 border border-ink-700 bg-ink-950">
      <p className="label-sys flex items-center justify-between border-b border-ink-700 px-4 py-2.5 text-[0.625rem] text-ink-400">
        <span>{title ?? "Estrutura do projeto"}</span>
        <span className="flex items-center gap-3 normal-case tracking-normal">
          <span className="flex items-center gap-1.5">
            <i aria-hidden="true" className="block size-1.5 bg-signal" /> novo
          </span>
          <span className="flex items-center gap-1.5">
            <i aria-hidden="true" className="block size-1.5 bg-warn" /> alterado
          </span>
        </span>
      </p>
      <ul className="py-2 font-mono text-[0.8125rem]">
        {entries.map((e) => {
          const parts = e.path.replace(/\/$/, "").split("/");
          const depth = parts.length - 1;
          const isDir = e.path.endsWith("/");
          const name = parts[parts.length - 1] + (isDir ? "/" : "");
          return (
            <li key={e.path} className="grid grid-cols-1 gap-x-6 px-4 py-1 sm:grid-cols-[minmax(0,auto)_1fr] sm:items-baseline">
              <span className="flex items-center gap-2 whitespace-nowrap" style={{ paddingLeft: depth * 18 }}>
                {depth > 0 && <span aria-hidden="true" className="text-ink-700">└</span>}
                <i
                  aria-hidden="true"
                  className={cn("block size-1.5 shrink-0", e.status === "new" ? "bg-signal" : e.status === "edit" ? "bg-warn" : isDir ? "bg-ink-500" : "bg-ink-700")}
                />
                <span className={cn(isDir ? "text-ink-300" : e.status ? "text-ink-50" : "text-ink-400")}>{name}</span>
                {e.status && <span className="sr-only">({e.status === "new" ? "novo" : "alterado"})</span>}
              </span>
              {e.note && (
                <span className="font-sans text-[0.75rem] leading-relaxed text-ink-400 max-sm:pl-7" style={{ marginLeft: 0 }}>
                  <RichText text={e.note} />
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </figure>
  );
}

/** Sessão de terminal: o comando (copiável) e a saída que indica que deu certo. */
export function Terminal({ title, steps }: Of<"terminal">) {
  const all = steps.map((s) => s.command).join("\n");
  return (
    <figure className="my-6 border border-ink-700 bg-void">
      <div className="flex items-center justify-between gap-3 border-b border-ink-700 pl-4">
        <p className="flex items-center gap-3">
          <span aria-hidden="true" className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <i key={i} className="block size-1.5 bg-ink-600" />
            ))}
          </span>
          <span className="font-mono text-[0.6875rem] text-ink-400">{title ?? "terminal"}</span>
        </p>
        <CopyButton text={all} label={steps.length > 1 ? "Copiar comandos" : "Copiar comando"} id={title ?? "terminal"} />
      </div>
      <div className="overflow-x-auto px-4 py-3 font-mono text-[0.8125rem] leading-6">
        {steps.map((s, i) => (
          <div key={i} className={cn(i > 0 && "mt-3")}>
            <p className="whitespace-pre">
              <span aria-hidden="true" className="mr-2 text-signal select-none">
                $
              </span>
              <span className="text-ink-50">{s.command}</span>
            </p>
            {s.output && (
              <div className="mt-1 border-l border-ink-700 pl-3">
                <p className="label-sys mb-0.5 font-sans text-[0.625rem] text-ink-600 select-none">saída esperada</p>
                <pre className="whitespace-pre text-ink-400">{s.output}</pre>
              </div>
            )}
            {s.note && (
              <p className="mt-1 font-sans text-[0.75rem] whitespace-normal text-ink-400">
                <RichText text={s.note} />
              </p>
            )}
          </div>
        ))}
      </div>
    </figure>
  );
}

/** Alteração em um arquivo: linhas removidas e adicionadas, com o resultado copiável. */
export function Diff({ filename, language, diff, caption }: Of<"diff">) {
  const rows = useMemo(() => {
    const lines = diff.split("\n");
    const kinds = lines.map((l) => (l.startsWith("+") ? "add" : l.startsWith("-") ? "del" : "ctx"));
    const code = lines.map((l) => (l.length ? l.slice(1) : ""));
    const tokens = tokenizeLines(code.join("\n"), language);
    return lines.map((_, i) => ({ kind: kinds[i], tokens: tokens[i] ?? [] }));
  }, [diff, language]);
  const after = diff
    .split("\n")
    .filter((l) => !l.startsWith("-"))
    .map((l) => l.slice(1))
    .join("\n");
  const added = rows.filter((r) => r.kind === "add").length;
  const removed = rows.filter((r) => r.kind === "del").length;

  return (
    <figure className="my-6">
      <div className="border border-ink-700 bg-ink-950">
        <div className="flex items-center justify-between gap-3 border-b border-ink-700 pl-4">
          <p className="flex min-w-0 items-center gap-3 font-mono text-[0.6875rem]">
            <span className="truncate text-ink-300">{filename}</span>
            <span className="text-signal">+{added}</span>
            <span className="text-danger">−{removed}</span>
          </p>
          <CopyButton text={after} label="Copiar resultado" id={filename} />
        </div>
        <div className="overflow-x-auto">
          <pre className="min-w-fit py-2 font-mono text-[0.8125rem] leading-6">
            {rows.map((r, i) => (
              <span
                key={i}
                className={cn(
                  "flex pr-4",
                  r.kind === "add" && "bg-signal/[0.08]",
                  r.kind === "del" && "bg-danger/[0.08]",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn("w-8 shrink-0 text-center select-none", r.kind === "add" ? "text-signal" : r.kind === "del" ? "text-danger" : "text-ink-700")}
                >
                  {r.kind === "add" ? "+" : r.kind === "del" ? "−" : " "}
                </span>
                <span className="sr-only">{r.kind === "add" ? "adicionado: " : r.kind === "del" ? "removido: " : ""}</span>
                <span className={cn("whitespace-pre", r.kind === "del" && "line-through decoration-danger/40 opacity-70")}>
                  {r.tokens.length ? r.tokens.map((t, j) => <span key={j} className={tokenClass[t.kind]}>{t.value}</span>) : " "}
                </span>
              </span>
            ))}
          </pre>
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
