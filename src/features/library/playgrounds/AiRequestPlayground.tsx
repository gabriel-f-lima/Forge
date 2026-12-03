"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Select } from "@/components/ui/Select";
import { track } from "@/integrations/analytics";
import { tokenizeLines } from "@/lib/code/highlight";
import { cn } from "@/lib/utils/cn";
import { CodeSurface, CopyButton } from "../blocks/code";
import { buildBody, estimateTokens, MODELS, simulate, toCurl, toNode, toPython, type Effort, type Scenario, type SimulatedResponse } from "./lib/ai-request";
import { Field, fieldClass, Panel, Segmented, Working } from "./ui";

type Lang = "curl" | "node" | "python";

/**
 * Playground: monte uma requisição à Messages API, veja o código em três
 * linguagens e uma resposta simulada no formato real — inclusive erros.
 */
export default function AiRequestPlayground() {
  const [model, setModel] = useState<string>(MODELS[0].id);
  const [system, setSystem] = useState("Você é um assistente que responde em português, de forma direta.");
  const [message, setMessage] = useState("Explique em uma frase o que é uma API.");
  const [maxTokens, setMaxTokens] = useState(16000);
  const [effort, setEffort] = useState<Effort>("padrao");
  const [scenario, setScenario] = useState<Scenario>("ok");
  const [lang, setLang] = useState<Lang>("curl");
  const [view, setView] = useState<"codigo" | "resposta">("codigo");
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<SimulatedResponse | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const body = useMemo(() => buildBody({ model, system, message, maxTokens, effort }), [model, system, message, maxTokens, effort]);
  const code = lang === "curl" ? toCurl(body) : lang === "node" ? toNode(body) : toPython(body);
  const codeLines = useMemo(() => tokenizeLines(code, lang === "curl" ? "bash" : lang === "node" ? "javascript" : "python"), [code, lang]);
  const responseJson = result ? JSON.stringify(result.body, null, 2) : "";
  const responseLines = useMemo(() => tokenizeLines(responseJson, "json"), [responseJson]);

  const send = () => {
    clearTimeout(timer.current);
    const r = simulate(body, scenario);
    setView("resposta");
    setPending(true);
    setResult(null);
    track({ name: "playground_run", props: { id: "ai-request", scenario } });
    timer.current = setTimeout(() => {
      setResult(r);
      setPending(false);
    }, Math.min(r.latencyMs, 1100));
  };

  const ok = result && result.status < 300;

  return (
    <div className="grid gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.06] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      {/* parâmetros */}
      <div className="space-y-4 bg-ink-950 p-4 md:p-5">
        <Field label="Modelo" htmlFor="pg-model">
          <Select id="pg-model" value={model} onChange={setModel} options={MODELS.map((m) => ({ value: m.id, label: `${m.label} — ${m.id}` }))} />
        </Field>
        <Field label="System prompt" hint="opcional" htmlFor="pg-system">
          <textarea id="pg-system" rows={3} value={system} onChange={(e) => setSystem(e.target.value)} className={cn(fieldClass, "resize-y leading-relaxed")} />
        </Field>
        <Field label="Mensagem do usuário" hint={`≈ ${estimateTokens(message)} tokens`} htmlFor="pg-message">
          <textarea id="pg-message" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} className={cn(fieldClass, "resize-y leading-relaxed")} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="max_tokens" hint="teto" htmlFor="pg-max">
            <input
              id="pg-max"
              type="number"
              min={0}
              step={1}
              value={maxTokens}
              onChange={(e) => setMaxTokens(Number(e.target.value))}
              className={cn(fieldClass, "font-mono")}
            />
          </Field>
          <Field label="Effort" hint="output_config" htmlFor="pg-effort">
            <Select<Effort>
              id="pg-effort"
              value={effort}
              onChange={setEffort}
              options={[
                { value: "padrao", label: "Padrão" },
                { value: "low", label: "low — respostas rápidas" },
                { value: "medium", label: "medium" },
                { value: "high", label: "high — mais aprofundado" },
              ]}
            />
          </Field>
        </div>

        <fieldset>
          <legend className="mb-1.5 text-[0.75rem] text-ink-400 font-medium">Simular</legend>
          <div className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.06]">
            {(
              [
                ["ok", "Sucesso"],
                ["sem-chave", "Chave inválida"],
                ["limite", "Limite (429)"],
              ] as [Scenario, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={scenario === id}
                onClick={() => setScenario(id)}
                className={cn("h-9 px-2 text-[0.75rem] transition-colors", scenario === id ? "bg-ink-800 text-ink-50" : "bg-ink-950 text-ink-400 hover:text-ink-100")}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[0.6875rem] leading-relaxed text-ink-400">
            Dica: deixe a mensagem vazia para ver um erro 400, ou use <code className="font-mono text-ink-300">max_tokens</code> abaixo de 120 para ver uma resposta cortada.
          </p>
        </fieldset>

        <button
          type="button"
          onClick={send}
          disabled={pending}
          className="group flex h-12 w-full items-center justify-center gap-3 bg-signal text-sm font-semibold text-void transition-colors hover:bg-signal-bright disabled:opacity-60 rounded-xl"
        >
          {pending ? "Enviando…" : "Enviar requisição"}
          <span aria-hidden="true" className="font-mono">→</span>
        </button>
        <p className="flex items-start gap-2 text-[0.6875rem] leading-relaxed text-ink-400">
          <i aria-hidden="true" className="mt-1 block size-1.5 shrink-0 bg-warn rounded-full" />
          Modo simulação: nenhuma requisição real é enviada e nenhuma chave é necessária. Os formatos de resposta e de erro seguem a API real; o texto da resposta é ilustrativo.
        </p>
      </div>

      {/* saída */}
      <Panel
        title={view === "codigo" ? "Código equivalente" : "Resposta"}
        aside={<Segmented label="Visualização" value={view} onChange={setView} options={[{ id: "codigo", label: "Código" }, { id: "resposta", label: "Resposta" }]} />}
        className="border-0"
      >
        {view === "codigo" ? (
          <div>
            <div className="flex items-center justify-between border-b border-white/[0.05] pr-1">
              <Segmented label="Linguagem" value={lang} onChange={setLang} options={[{ id: "curl", label: "curl" }, { id: "node", label: "Node.js" }, { id: "python", label: "Python" }]} />
              <CopyButton text={code} label="Copiar código" id={`playground-${lang}`} />
            </div>
            <div className="max-h-[30rem] overflow-y-auto">
              <CodeSurface lines={codeLines} />
            </div>
          </div>
        ) : pending ? (
          <Working label="Aguardando resposta" />
        ) : result ? (
          <div aria-live="polite">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-white/[0.05] px-4 py-2.5 font-mono text-[0.75rem]">
              <span className={cn("flex items-center gap-2", ok ? "text-signal" : "text-danger")}>
                <i aria-hidden="true" className={cn("block size-1.5 rounded-full", ok ? "bg-signal" : "bg-danger")} />
                {result.status} {result.statusText}
              </span>
              <span className="text-ink-400">{result.latencyMs} ms</span>
              {Object.entries(result.headers)
                .filter(([k]) => k !== "content-type")
                .map(([k, v]) => (
                  <span key={k} className="text-ink-400">
                    {k}: <span className={k === "retry-after" ? "text-warn" : "text-ink-300"}>{v}</span>
                  </span>
                ))}
            </div>
            {ok && result.text && (
              <div className="border-b border-white/[0.05] px-4 py-3">
                <p className="mb-1 text-[0.75rem] text-ink-400 font-medium">O que seu código imprimiria</p>
                <p className="text-[0.8125rem] leading-relaxed text-ink-100">{result.text}</p>
              </div>
            )}
            <div className="max-h-[26rem] overflow-y-auto">
              <CodeSurface lines={responseLines} />
            </div>
          </div>
        ) : (
          <div className="flex min-h-48 items-center justify-center p-6 text-center text-[0.8125rem] text-ink-400">Envie a requisição para ver a resposta.</div>
        )}
      </Panel>
    </div>
  );
}
