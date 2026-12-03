"use client";

import { useMemo, useState } from "react";
import { RichText } from "@/components/content/RichText";
import { tokenizeLines } from "@/lib/code/highlight";
import { cn } from "@/lib/utils/cn";
import { pad } from "@/lib/utils/format";
import { CodeSurface } from "../blocks/code";
import { buildLoop, type LoopActor } from "./lib/agent-loop";
import { Panel } from "./ui";

const actorLabel: Record<LoopActor, string> = { codigo: "Seu código", api: "API", ferramenta: "Ferramenta" };

/** Playground: percorra, passo a passo, o ciclo de um agente com ferramentas. */
export default function AgentLoopPlayground() {
  const [failing, setFailing] = useState(false);
  const [step, setStep] = useState(0);
  const steps = useMemo(() => buildLoop(failing), [failing]);
  const current = steps[step];
  const json = JSON.stringify(current.payload, null, 2);
  const lines = useMemo(() => tokenizeLines(json, "json"), [json]);

  return (
    <div className="grid gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.06] lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
      <div className="flex flex-col bg-ink-950">
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-3">
          <label className="flex cursor-pointer items-center gap-2.5 text-[0.8125rem] text-ink-200">
            <input
              type="checkbox"
              checked={failing}
              onChange={() => {
                setFailing((v) => !v);
                setStep(0);
              }}
              className="peer sr-only"
            />
            <span aria-hidden="true" className={cn("flex h-4 w-7 items-center p-0.5 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-signal", failing ? "justify-end bg-danger" : "bg-ink-700")}>
              <i className="block size-3 bg-ink-950" />
            </span>
            Simular falha da ferramenta
          </label>
        </div>
        <ol className="flex-1">
          {steps.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setStep(i)}
                aria-current={i === step ? "step" : undefined}
                className={cn("flex w-full gap-3 border-b border-white/[0.05] px-4 py-3 text-left transition-colors", i === step ? "bg-ink-900" : "hover:bg-ink-900/50")}
              >
                <span className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center font-mono text-[0.625rem]", i === step ? "bg-signal text-void" : i < step ? "bg-signal-deep text-signal" : "bg-ink-800 text-ink-400")}>
                  {pad(i + 1)}
                </span>
                <span>
                  <span className="block text-[0.75rem] text-ink-400 font-medium">{actorLabel[s.actor]}</span>
                  <span className={cn("block text-[0.8125rem] leading-snug", i === step ? "text-ink-50" : "text-ink-300")}>{s.title}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
        <div className="border-t border-white/[0.06] p-4">
          <p className="mb-2 text-[0.75rem] text-ink-400 font-medium">Histórico enviado na próxima chamada</p>
          <div className="flex flex-wrap gap-1.5" aria-label={`${current.stack.length} mensagens no histórico`}>
            {current.stack.map((m, i) => (
              <span
                key={i}
                className={cn(
                  "px-2 py-1 font-mono text-[0.625rem]",
                  m === "user" ? "bg-ink-800 text-ink-200" : m === "assistant" ? "bg-signal-ghost text-signal" : failing ? "bg-danger/15 text-danger" : "bg-[#9ccfff]/10 text-[#9ccfff]",
                )}
              >
                {m}
              </span>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} className="h-10 flex-1 rounded-lg border border-white/12 text-[0.8125rem] text-ink-200 disabled:opacity-40">
              Voltar
            </button>
            <button
              type="button"
              onClick={() => setStep((s) => (s === steps.length - 1 ? 0 : s + 1))}
              className="h-10 flex-[2] bg-signal text-[0.8125rem] font-semibold text-void hover:bg-signal-bright rounded-xl"
            >
              {step === steps.length - 1 ? "Recomeçar" : "Avançar →"}
            </button>
          </div>
        </div>
      </div>
      <Panel title={current.payloadLabel} aside={<span className="text-[0.75rem] text-ink-400 font-medium">{actorLabel[current.actor]}</span>} className="border-0">
        <p className="border-b border-white/[0.05] px-4 py-3 text-[0.8125rem] leading-relaxed text-ink-200" aria-live="polite">
          <RichText text={current.explain} />
        </p>
        <div className="max-h-[28rem] overflow-y-auto">
          <CodeSurface lines={lines} />
        </div>
      </Panel>
    </div>
  );
}
