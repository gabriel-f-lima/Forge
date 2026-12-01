import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { CopyButton } from "@/features/affiliates/CopyButton";
import { type Inline, parseBlocks, parseInline } from "./markdown";

function renderInline(nodes: Inline[]): ReactNode[] {
  return nodes.map((n, i) => {
    switch (n.type) {
      case "text":
        return <Fragment key={i}>{n.text}</Fragment>;
      case "code":
        return (
          <code key={i} className="rounded-sm bg-ink-800 px-1 py-0.5 font-mono text-[0.85em] text-ink-100">
            {n.text}
          </code>
        );
      case "strong":
        return (
          <strong key={i} className="font-semibold text-ink-50">
            {renderInline(n.children)}
          </strong>
        );
      case "em":
        return <em key={i}>{renderInline(n.children)}</em>;
      case "link":
        return n.external ? (
          <a key={i} href={n.href} target="_blank" rel="noopener noreferrer nofollow" className="text-signal underline decoration-signal/40 underline-offset-2 hover:decoration-signal">
            {renderInline(n.children)}
          </a>
        ) : (
          <Link key={i} href={n.href} className="text-signal underline decoration-signal/40 underline-offset-2 hover:decoration-signal">
            {renderInline(n.children)}
          </Link>
        );
    }
  });
}

/** Texto com quebras de linha mantidas. */
function lines(text: string) {
  return text.split("\n").map((line, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {renderInline(parseInline(line))}
    </Fragment>
  ));
}

/** Resposta do agente em Markdown, montada como elementos React (sem HTML da IA). */
export function Markdown({ text }: { text: string }) {
  return (
    <div className="grid min-w-0 gap-3 text-[0.9375rem] leading-relaxed text-ink-200">
      {parseBlocks(text).map((b, i) => {
        switch (b.type) {
          case "heading": {
            const cls = b.level === 2 ? "mt-2 text-[1.0625rem] font-semibold text-ink-50" : "mt-1 text-[0.9375rem] font-semibold text-ink-50";
            return b.level === 2 ? (
              <h2 key={i} className={cls}>
                {renderInline(parseInline(b.text))}
              </h2>
            ) : (
              <h3 key={i} className={cls}>
                {renderInline(parseInline(b.text))}
              </h3>
            );
          }
          case "paragraph":
            return (
              <p key={i} className="text-pretty">
                {lines(b.text)}
              </p>
            );
          case "code":
            return (
              <div key={i} className="min-w-0 overflow-hidden rounded-xl border border-white/10 bg-void/70">
                <div className="flex items-center justify-between gap-3 border-b border-ink-800 px-3 py-1.5">
                  <span className="font-mono text-[0.6875rem] text-ink-500">{b.lang || "texto"}</span>
                  <CopyButton value={b.text} className="px-2 py-0.5 text-[0.6875rem]" />
                </div>
                <pre className="p-3 font-mono text-[0.8125rem] leading-relaxed break-words whitespace-pre-wrap text-ink-100 [overflow-wrap:anywhere]">
                  <code>{b.text}</code>
                </pre>
              </div>
            );
          case "list": {
            const items = b.items.map((it, j) => (
              <li key={j} className={it.depth ? (it.depth === 1 ? "ml-5" : "ml-10") : undefined}>
                {it.checked !== null && (
                  <span aria-hidden="true" className={`mr-2 inline-grid size-3.5 translate-y-0.5 place-items-center rounded border ${it.checked ? "border-signal" : "border-ink-500"}`}>
                    {it.checked && <span className="block size-1.5 bg-signal" />}
                  </span>
                )}
                {it.checked !== null && <span className="sr-only">{it.checked ? "feito: " : "a fazer: "}</span>}
                {renderInline(parseInline(it.text))}
              </li>
            ));
            const checklist = b.items.every((it) => it.checked !== null);
            return b.ordered ? (
              <ol key={i} start={b.start} className="grid list-decimal gap-1.5 pl-5 marker:text-ink-500">
                {items}
              </ol>
            ) : (
              <ul key={i} className={checklist ? "grid gap-1.5" : "grid list-disc gap-1.5 pl-5 marker:text-ink-500"}>
                {items}
              </ul>
            );
          }
          case "quote":
            return (
              <blockquote key={i} className="border-l-2 border-signal/50 pl-3 text-ink-300">
                {lines(b.text)}
              </blockquote>
            );
          case "table":
            return (
              <div key={i} className="min-w-0 overflow-hidden rounded-xl border border-white/10">
                <table className="w-full text-left text-[0.8125rem] [overflow-wrap:anywhere]">
                  <thead className="bg-ink-900 text-ink-100">
                    <tr>
                      {b.head.map((h, j) => (
                        <th key={j} className="border-b border-ink-700 px-3 py-2 font-semibold">
                          {renderInline(parseInline(h))}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((row, r) => (
                      <tr key={r} className="border-b border-ink-800 last:border-0">
                        {b.head.map((_, j) => (
                          <td key={j} className="px-3 py-2 align-top">
                            {renderInline(parseInline(row[j] ?? ""))}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "rule":
            return <hr key={i} className="border-ink-800" />;
        }
      })}
    </div>
  );
}
