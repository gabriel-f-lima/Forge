"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils/cn";
import type { PlaygroundPreset } from "@/types/library";
import { CopyButton } from "../blocks/code";
import { estimateTokens } from "./lib/ai-request";
import { extractVariables, renderParts, renderText, templatePresets, undelimited } from "./lib/template";
import { Field, fieldClass, Panel } from "./ui";

/** Playground: editor de templates com variáveis detectadas e prévia renderizada ao vivo. */
export default function PromptTemplatePlayground({ preset }: { preset?: PlaygroundPreset }) {
  const presets = useMemo(
    () => (preset ? [{ id: "guia", label: preset.label, template: preset.template, values: preset.values }, ...templatePresets] : [...templatePresets]),
    [preset],
  );
  const [presetId, setPresetId] = useState<string>(presets[0].id);
  const [template, setTemplate] = useState<string>(presets[0].template);
  const [values, setValues] = useState<Record<string, string>>({ ...presets[0].values });

  const variables = useMemo(() => extractVariables(template), [template]);
  const parts = useMemo(() => renderParts(template, values), [template, values]);
  const rendered = renderText(parts);
  const missing = variables.filter((v) => !values[v]?.length);
  const loose = useMemo(() => undelimited(template), [template]);

  const loadPreset = (id: string) => {
    const p = presets.find((x) => x.id === id);
    if (!p) return;
    setPresetId(id);
    setTemplate(p.template);
    setValues({ ...p.values });
  };

  return (
    <div className="grid gap-px border border-ink-700 bg-ink-700 lg:grid-cols-2">
      <div className="space-y-4 bg-ink-950 p-4 md:p-5">
        <Field label="Começar de um exemplo" htmlFor="tp-preset">
          <select id="tp-preset" value={presetId} onChange={(e) => loadPreset(e.target.value)} className={fieldClass}>
            {presets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Template" hint="use {{variavel}}" htmlFor="tp-template">
          <textarea
            id="tp-template"
            rows={10}
            value={template}
            onChange={(e) => setTemplate(e.target.value)}
            spellCheck={false}
            className={cn(fieldClass, "resize-y font-mono text-[0.75rem] leading-relaxed")}
          />
        </Field>

        <div>
          <p className="label-sys mb-2 flex items-center justify-between text-[0.5625rem] text-ink-400">
            <span>Variáveis detectadas</span>
            <span className={missing.length ? "text-warn" : "text-signal"}>
              {variables.length - missing.length}/{variables.length} preenchidas
            </span>
          </p>
          {variables.length === 0 ? (
            <p className="border border-dashed border-ink-700 p-3 text-[0.75rem] text-ink-500">Nenhuma variável. Escreva algo como {"{{cliente}}"} no template.</p>
          ) : (
            <div className="space-y-3">
              {variables.map((v) => (
                <Field key={v} label={`{{${v}}}`} htmlFor={`tp-var-${v}`}>
                  <textarea
                    id={`tp-var-${v}`}
                    rows={2}
                    value={values[v] ?? ""}
                    onChange={(e) => setValues((cur) => ({ ...cur, [v]: e.target.value }))}
                    placeholder={`Valor de ${v}`}
                    className={cn(fieldClass, "resize-y", !values[v] && "border-warn/50")}
                  />
                </Field>
              ))}
            </div>
          )}
        </div>
      </div>

      <Panel title="Prompt final" aside={<CopyButton text={rendered} label="Copiar prompt" id="prompt-template" />} className="border-0">
        <div className="flex flex-wrap gap-x-4 gap-y-1 border-b border-ink-800 px-4 py-2.5 font-mono text-[0.6875rem] text-ink-500">
          <span>{rendered.length} caracteres</span>
          <span>≈ {estimateTokens(rendered)} tokens</span>
        </div>
        <pre className="max-h-[28rem] overflow-auto px-4 py-4 font-mono text-[0.75rem] leading-relaxed whitespace-pre-wrap text-ink-200" aria-live="polite">
          {parts.map((p, i) =>
            p.kind === "text" ? (
              <span key={i}>{p.value}</span>
            ) : p.value ? (
              <mark key={i} className="bg-signal/10 text-signal-bright">
                {p.value}
              </mark>
            ) : (
              <mark key={i} className="bg-warn/15 px-0.5 text-warn">{`{{${p.name}}}`}</mark>
            ),
          )}
        </pre>
        <div className="space-y-2 border-t border-ink-800 p-4">
          {missing.length > 0 && (
            <p className="flex gap-2 text-[0.75rem] leading-relaxed text-warn">
              <i aria-hidden="true" className="mt-1.5 block size-1.5 shrink-0 bg-warn" />
              Sem valor: {missing.map((m) => `{{${m}}}`).join(", ")}. Enviado assim, o modelo receberia o texto literal.
            </p>
          )}
          {loose.length > 0 && (
            <p className="flex gap-2 text-[0.75rem] leading-relaxed text-ink-300">
              <i aria-hidden="true" className="mt-1.5 block size-1.5 shrink-0 bg-ink-400" />
              Considere delimitar {loose.map((m) => `{{${m}}}`).join(", ")} com uma tag (ex.: {"<dados>…</dados>"}) se o valor vier de fora do seu sistema.
            </p>
          )}
          {missing.length === 0 && loose.length === 0 && (
            <p className="flex gap-2 text-[0.75rem] text-signal">
              <i aria-hidden="true" className="mt-1.5 block size-1.5 shrink-0 bg-signal" />
              Pronto para enviar: todas as variáveis preenchidas e entradas delimitadas.
            </p>
          )}
        </div>
      </Panel>
    </div>
  );
}
