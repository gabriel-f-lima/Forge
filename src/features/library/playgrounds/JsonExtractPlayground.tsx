"use client";

import { useMemo, useState } from "react";
import { samplePayload } from "@/content/samples";
import { tokenizeLines } from "@/lib/code/highlight";
import { cn } from "@/lib/utils/cn";
import type { PlaygroundPreset } from "@/types/library";
import { CodeSurface, CopyButton } from "../blocks/code";
import { describeJsonError, resolvePath, toJsAccess, toN8nExpression, toPythonAccess, type Resolution } from "./lib/json-path";
import { fieldClass, Panel, Segmented } from "./ui";

interface Mapping {
  id: number;
  name: string;
  path: string;
}

const initial: Mapping[] = [
  { id: 1, name: "evento", path: "type" },
  { id: 2, name: "email", path: "data.customer.email" },
  { id: 3, name: "produto", path: "data.items[0].name" },
  { id: 4, name: "valor", path: "data.amount" },
];

function explain(r: Resolution): string {
  if (r.ok) return "";
  if (r.reason === "sintaxe") return "Caminho mal escrito";
  if (r.reason === "ausente") return `Não existe: ${r.at}`;
  return `${r.at} não é ${r.expected === "lista" ? "uma lista" : "um objeto"}`;
}

/** Playground: extrai campos de um payload JSON por caminho — execução real, no navegador. */
export default function JsonExtractPlayground({ preset }: { preset?: PlaygroundPreset }) {
  // Com preset: `template` é o payload de exemplo e `values` mapeia nome do campo → caminho.
  const startSource = preset?.template ?? samplePayload;
  const startMaps = preset ? Object.entries(preset.values).map(([name, path], i) => ({ id: i + 1, name, path })) : initial;
  const [source, setSource] = useState(startSource);
  const [maps, setMaps] = useState<Mapping[]>(startMaps);
  const [nextId, setNextId] = useState(startMaps.length + 1);
  const [syntax, setSyntax] = useState<"n8n" | "js" | "python">("n8n");

  const parsed = useMemo(() => {
    try {
      return { ok: true as const, data: JSON.parse(source) as unknown };
    } catch (e) {
      return { ok: false as const, error: describeJsonError(source, e) };
    }
  }, [source]);

  const rows = maps.map((m) => ({ ...m, r: parsed.ok ? resolvePath(parsed.data, m.path) : null }));
  const output = Object.fromEntries(rows.filter((r) => r.name.trim() && r.r?.ok).map((r) => [r.name.trim(), (r.r as { value: unknown }).value]));
  const outputJson = JSON.stringify(output, null, 2);
  const outputLines = useMemo(() => tokenizeLines(outputJson, "json"), [outputJson]);

  const update = (id: number, patch: Partial<Mapping>) => setMaps((cur) => cur.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  const expression = (path: string) => (syntax === "n8n" ? toN8nExpression(path, true) : syntax === "js" ? toJsAccess(path) : toPythonAccess(path));

  return (
    <div className="grid gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.06] lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
      <Panel
        title="Payload recebido"
        aside={
          <button type="button" onClick={() => setSource(startSource)} className="text-[0.75rem] text-ink-400 hover:text-ink-50 font-medium">
            Restaurar exemplo
          </button>
        }
        className="border-0"
      >
        <label htmlFor="je-source" className="sr-only">
          Payload JSON
        </label>
        <textarea
          id="je-source"
          value={source}
          onChange={(e) => setSource(e.target.value)}
          spellCheck={false}
          rows={18}
          className="block h-full min-h-72 w-full resize-y bg-ink-950 p-4 font-mono text-[0.75rem] leading-relaxed text-ink-100 outline-none focus:bg-ink-900"
        />
        <p className={cn("border-t border-ink-800 px-4 py-2 font-mono text-[0.6875rem]", parsed.ok ? "text-signal" : "text-danger")} aria-live="polite">
          {parsed.ok ? "JSON válido" : parsed.error}
        </p>
      </Panel>

      <div className="flex min-w-0 flex-col gap-px bg-ink-700">
        <Panel
          title="Campos a extrair"
          aside={<Segmented label="Sintaxe" value={syntax} onChange={setSyntax} options={[{ id: "n8n", label: "n8n" }, { id: "js", label: "JS" }, { id: "python", label: "Python" }]} />}
          className="border-0"
        >
          <ul>
            {rows.map((m) => {
              const okRow = m.r?.ok;
              return (
                <li key={m.id} className="border-b border-white/[0.05] px-4 py-3">
                  <div className="grid grid-cols-[minmax(0,0.6fr)_minmax(0,1fr)_auto] items-center gap-2">
                    <input aria-label="Nome do campo" value={m.name} onChange={(e) => update(m.id, { name: e.target.value })} className={cn(fieldClass, "py-1.5 font-mono text-[0.75rem]")} />
                    <input
                      aria-label="Caminho no JSON"
                      value={m.path}
                      onChange={(e) => update(m.id, { path: e.target.value })}
                      spellCheck={false}
                      className={cn(fieldClass, "py-1.5 font-mono text-[0.75rem]", m.r && !okRow && "border-danger/60")}
                    />
                    <button
                      type="button"
                      aria-label={`Remover ${m.name}`}
                      onClick={() => setMaps((cur) => cur.filter((x) => x.id !== m.id))}
                      className="flex size-8 items-center justify-center text-ink-400 hover:text-danger"
                    >
                      ×
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[0.6875rem]">
                    {m.r ? (
                      okRow ? (
                        <span className="flex min-w-0 items-center gap-1.5 text-signal">
                          <i aria-hidden="true" className="block size-1.5 shrink-0 bg-signal rounded-full" />
                          <span className="truncate">{JSON.stringify((m.r as { value: unknown }).value)}</span>
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-danger">
                          <i aria-hidden="true" className="block size-1.5 bg-danger rounded-full" />
                          {explain(m.r)}
                        </span>
                      )
                    ) : (
                      <span className="text-ink-400">Corrija o JSON para avaliar</span>
                    )}
                    <code className="truncate text-ink-400">{expression(m.path)}</code>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="p-3">
            <button
              type="button"
              onClick={() => {
                setMaps((cur) => [...cur, { id: nextId, name: `campo${nextId}`, path: "" }]);
                setNextId((n) => n + 1);
              }}
              className="h-9 w-full rounded-xl border border-dashed border-white/15 text-[0.75rem] text-ink-300 transition-colors hover:border-signal hover:text-signal font-medium"
            >
              + Adicionar campo
            </button>
          </div>
        </Panel>
        <Panel title="Resultado da extração" aside={<CopyButton text={outputJson} label="Copiar" id="json-extract" />} className="border-0">
          <CodeSurface lines={outputLines} numbered={false} />
        </Panel>
      </div>
    </div>
  );
}
