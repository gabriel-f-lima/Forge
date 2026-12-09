"use client";

import { useState } from "react";
import { buttonClass } from "@/components/ui/Button";
import { SlideArrow } from "@/components/ui/PixelArrow";
import { AreaIcon } from "@/components/ui/AreaIcon";
import { cn } from "@/lib/utils/cn";
import { runLab } from "./client";
import { CodeBlock } from "./CodeBlock";
import { OutputCard } from "./OutputCard";
import type { LabEffort, LabOutput, LabRun, LabUsage } from "./types";

const field =
  "well-3d w-full min-w-0 resize-y rounded-2xl px-4 py-3 text-[0.875rem] leading-relaxed text-ink-50 outline-none placeholder:text-ink-600";

const PRESETS = [
  {
    label: "Atendimento no WhatsApp",
    system: "Você atende clientes da Lume Pizzaria no WhatsApp. Responda em até 2 frases, cite o nome da pizzaria e termine com uma pergunta que puxe o pedido.",
    prompt: "Oi, vocês entregam no centro?",
  },
  {
    label: "Extrair dados em JSON",
    system: 'Extraia os dados do texto e responda só com JSON no formato {"nome": "...", "telefone": "...", "bairro": "..."}.',
    prompt: "Oi, aqui é a Marta da Confeitaria Maison Clara, fica na Vila Madalena, meu zap é (11) 98888-7777.",
  },
  {
    label: "Bio de Instagram",
    system: "Escreva uma bio de Instagram com até 150 caracteres, tom acolhedor, um emoji no máximo e uma chamada para ação.",
    prompt: "Barbearia clássica no bairro Pinheiros, corte e barba com toalha quente, agendamento pelo WhatsApp.",
  },
];

/** Playground: escreva a instrução e a mensagem, rode, compare duas versões e leve o código. */
export function Playground({
  canHigh,
  usage,
  onUsage,
  history,
}: {
  canHigh: boolean;
  usage: LabUsage;
  onUsage: (u: LabUsage) => void;
  history: LabRun[];
}) {
  const [system, setSystem] = useState(PRESETS[0].system);
  const [prompt, setPrompt] = useState(PRESETS[0].prompt);
  const [compare, setCompare] = useState(false);
  const [systemB, setSystemB] = useState("Você atende clientes da Lume Pizzaria. Seja simpático e detalhado.");
  const [effort, setEffort] = useState<LabEffort>("low");
  const [outputs, setOutputs] = useState<LabOutput[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [runs, setRuns] = useState(history.filter((r) => r.lab === "playground"));

  const calls = compare ? 2 : 1;
  const left = usage.limit - usage.used;

  const run = async () => {
    if (!prompt.trim()) return setError("Escreva a mensagem para a IA.");
    setPending(true);
    setError(null);
    const r = await runLab({ lab: "playground", system, prompt, systemB: compare ? systemB : null, effort });
    setPending(false);
    if (!r.ok) {
      setError(r.error);
      if (r.usage) onUsage(r.usage);
      return;
    }
    setOutputs(r.data.outputs);
    onUsage(r.data.usage);
    setRuns((list) =>
      [
        { id: crypto.randomUUID(), lab: "playground", system, prompt, system_b: compare ? systemB : null, result: r.data.outputs, passed: null, tokens_in: null, tokens_out: null, created_at: new Date().toISOString() },
        ...list,
      ].slice(0, 8),
    );
  };

  const load = (r: LabRun) => {
    setSystem(r.system);
    setPrompt(r.prompt);
    setCompare(r.system_b !== null);
    if (r.system_b !== null) setSystemB(r.system_b);
    setOutputs(r.result);
    setError(null);
  };

  return (
    <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-8">
      <section aria-label="Editor do playground" className="card-3d grid min-w-0 content-start gap-4 self-start rounded-[24px] p-5 md:p-6">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setSystem(p.system);
                setPrompt(p.prompt);
                setOutputs(null);
              }}
              className="chip-3d h-9 rounded-full px-4 text-[0.8125rem] text-ink-200 hover:text-ink-50"
            >
              {p.label}
            </button>
          ))}
        </div>

        <label className="grid gap-2 text-[0.8125rem] text-ink-300">
          {compare ? "Instrução A (system prompt)" : "Instrução (system prompt)"}
          <textarea value={system} onChange={(e) => setSystem(e.target.value)} rows={5} maxLength={8000} className={field} placeholder="Como a IA deve se comportar…" />
        </label>
        {compare && (
          <label className="grid gap-2 text-[0.8125rem] text-ink-300">
            Instrução B
            <textarea value={systemB} onChange={(e) => setSystemB(e.target.value)} rows={5} maxLength={8000} className={field} />
          </label>
        )}
        <label className="grid gap-2 text-[0.8125rem] text-ink-300">
          Mensagem
          <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} maxLength={8000} className={field} placeholder="O que o usuário manda…" />
        </label>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <label className="chip-3d flex h-10 cursor-pointer items-center gap-2.5 rounded-full px-4 text-[0.8125rem] text-ink-200">
            <input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} className="size-4 rounded accent-[#2dff85]" />
            Comparar duas instruções (A/B)
          </label>
          <div role="radiogroup" aria-label="Modo da IA" className="well-3d flex gap-1 rounded-full p-1">
            {(["low", "high"] as const).map((e) => (
              <button
                key={e}
                type="button"
                role="radio"
                aria-checked={effort === e}
                disabled={e === "high" && !canHigh}
                title={e === "high" && !canHigh ? "Raciocínio profundo faz parte do plano Forge" : undefined}
                onClick={() => setEffort(e)}
                className={cn(
                  "h-8 rounded-full px-4 text-[0.8125rem] transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                  effort === e ? "chip-3d font-medium text-ink-50" : "border border-transparent text-ink-400 hover:text-ink-100",
                )}
              >
                {e === "low" ? "Rápido" : "Profundo"}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button type="button" onClick={run} disabled={pending || left < calls} className={buttonClass("primary", "md")}>
            <span>{pending ? "Rodando…" : compare ? "Rodar A e B" : "Rodar"}</span>
            {!pending && <SlideArrow />}
          </button>
          <p className="text-[0.8125rem] text-ink-400">
            {calls === 2 ? "Usa 2 chamadas" : "Usa 1 chamada"} · restam {Math.max(left, 0)} no mês
          </p>
        </div>
        {error && (
          <p role="alert" className="rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-[0.875rem] text-ink-100">
            {error}
          </p>
        )}

        {runs.length > 0 && (
          <div className="mt-2 grid gap-2 border-t border-white/[0.06] pt-4">
            <p className="text-[0.8125rem] font-medium text-ink-300">Rodadas recentes</p>
            <ul className="grid gap-1.5">
              {runs.slice(0, 6).map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => load(r)}
                    className="row-3d flex w-full min-w-0 items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left"
                  >
                    <span className="min-w-0 truncate text-[0.8125rem] text-ink-200">{r.prompt}</span>
                    <span className="shrink-0 rounded-full bg-white/[0.06] px-2 py-0.5 text-[0.6875rem] text-ink-300">{r.system_b !== null ? "A/B" : "Simples"}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section aria-label="Resultado" aria-live="polite" className="grid min-w-0 content-start gap-4">
        {outputs ? (
          <div className={cn("grid min-w-0 gap-4", outputs.length > 1 && "xl:grid-cols-2")}>
            {outputs.map((o) => (
              <OutputCard key={o.label} output={o} />
            ))}
          </div>
        ) : (
          <div className="card-3d grid min-h-56 place-items-center rounded-[24px] p-6 text-center">
            <p className="grid max-w-xs justify-items-center gap-3 text-[0.875rem] leading-relaxed text-ink-400">
              <span aria-hidden="true" className="tile-3d grid size-12 place-items-center rounded-2xl text-signal">
                <AreaIcon name="laboratorios" size={20} />
              </span>
              A resposta aparece aqui, com tokens, tempo e quanto custaria na sua própria chave da API.
            </p>
          </div>
        )}
        <div className="grid min-w-0 gap-2">
          <p className="text-[0.8125rem] font-medium text-ink-300">Levar para o seu projeto</p>
          <CodeBlock input={{ system, prompt, effort }} />
        </div>
      </section>
    </div>
  );
}
