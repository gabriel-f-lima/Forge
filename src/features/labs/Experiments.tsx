"use client";

import Link from "next/link";
import { useState } from "react";
import { buttonClass } from "@/components/ui/Button";
import { SlideArrow } from "@/components/ui/PixelArrow";
import { cn } from "@/lib/utils/cn";
import { drafts, runLab } from "./client";
import { CodeBlock } from "./CodeBlock";
import { EXPERIMENTS, type Experiment } from "./experiments";
import { OutputCard } from "./OutputCard";
import type { LabOutput, LabRun, LabUsage } from "./types";

function Check({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-3.5", className)}>
      <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Lista dos experimentos com o progresso da pessoa. */
export function ExperimentList({ progress, onOpen }: { progress: Record<string, string>; onOpen: (id: string) => void }) {
  return (
    <ul className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-3">
      {EXPERIMENTS.map((e, i) => {
        const done = Boolean(progress[e.id]);
        return (
          <li key={e.id} className="min-w-0">
            <button
              type="button"
              onClick={() => onOpen(e.id)}
              className={cn("card-glass group flex h-full w-full flex-col gap-4 rounded-[22px] p-5 text-left transition-colors hover:border-white/15", done && "border-signal/30")}
            >
              <span className="flex items-center justify-between gap-3">
                <span className="text-[0.75rem] text-ink-400">
                  {String(i + 1).padStart(2, "0")} · {e.level} · {e.minutes} min
                </span>
                {done ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-signal/12 px-2.5 py-0.5 text-[0.6875rem] font-medium text-signal">
                    <Check className="size-3" /> Concluído
                  </span>
                ) : (
                  <span className="text-ink-600 transition-colors group-hover:text-signal">
                    <SlideArrow />
                  </span>
                )}
              </span>
              <span>
                <span className="block text-[1.0625rem] font-semibold tracking-tight text-ink-50">{e.title}</span>
                <span className="mt-1.5 block text-[0.8125rem] leading-relaxed text-ink-400">{e.goal}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

const field =
  "w-full min-w-0 resize-y rounded-2xl border border-white/12 bg-void/60 px-4 py-3 font-mono text-[0.8125rem] leading-relaxed text-ink-50 outline-none transition-colors focus:border-signal/70";

/** Um experimento: situação, regras, amostras, dicas, a instrução da pessoa e a correção. */
export function ExperimentView({
  exp,
  done,
  lastRun,
  usage,
  onUsage,
  onPassed,
  onBack,
}: {
  exp: Experiment;
  done: boolean;
  lastRun: LabRun | null;
  usage: LabUsage;
  onUsage: (u: LabUsage) => void;
  onPassed: (id: string) => void;
  onBack: () => void;
}) {
  // rascunho do navegador vale mais que a última rodada salva
  const [system, setSystem] = useState(() => (typeof window !== "undefined" && drafts.get(exp.id)) || lastRun?.system || exp.starter);
  const [hints, setHints] = useState(0);
  const [outputs, setOutputs] = useState<LabOutput[] | null>(lastRun?.result ?? null);
  const [passed, setPassed] = useState<boolean | null>(lastRun?.passed ?? null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const calls = exp.samples.length;
  const left = usage.limit - usage.used;

  const run = async () => {
    setPending(true);
    setError(null);
    const r = await runLab({ lab: exp.id, system });
    setPending(false);
    if (!r.ok) {
      setError(r.error);
      if (r.usage) onUsage(r.usage);
      return;
    }
    setOutputs(r.data.outputs);
    setPassed(Boolean(r.data.passed));
    onUsage(r.data.usage);
    if (r.data.passed) onPassed(exp.id);
  };

  return (
    <div className="grid min-w-0 gap-6">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-2 justify-self-start text-[0.8125rem] text-ink-300 transition-colors hover:text-ink-50">
        <span aria-hidden="true">←</span> Todos os experimentos
      </button>

      <header className="grid gap-2">
        <p className="text-[0.75rem] text-ink-400">
          {exp.level} · {exp.minutes} min · {calls} {calls === 1 ? "amostra" : "amostras"}
          {done && <span className="ml-2 text-signal">· concluído</span>}
        </p>
        <h2 className="font-headline text-[clamp(1.75rem,3.2vw,2.5rem)] text-ink-50">{exp.title}</h2>
        <p className="max-w-3xl text-[0.9375rem] leading-relaxed text-ink-300">{exp.context}</p>
      </header>

      <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-8">
        <div className="grid min-w-0 content-start gap-4">
          <section aria-labelledby="regras" className="card-glass rounded-[22px] p-5">
            <h3 id="regras" className="text-[0.9375rem] font-semibold text-ink-50">
              O que a correção confere
            </h3>
            <ul className="mt-3 grid gap-2">
              {exp.rules.map((r) => (
                <li key={r} className="flex gap-2.5 text-[0.8125rem] leading-relaxed text-ink-200">
                  <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-signal" />
                  {r}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="amostras" className="grid gap-2">
            <h3 id="amostras" className="text-[0.9375rem] font-semibold text-ink-50">
              Mensagens de teste
            </h3>
            {exp.samples.map((s) => (
              <div key={s.id} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                <p className="text-[0.6875rem] font-semibold tracking-[0.14em] text-ink-400 uppercase">{s.label}</p>
                <p className="mt-1.5 text-[0.8125rem] leading-relaxed whitespace-pre-line text-ink-200">{s.input}</p>
              </div>
            ))}
          </section>

          <section aria-labelledby="dicas" className="grid gap-2">
            <h3 id="dicas" className="text-[0.9375rem] font-semibold text-ink-50">
              Dicas
            </h3>
            {exp.hints.slice(0, hints).map((h, i) => (
              <p key={h} className="rounded-2xl border border-signal/20 bg-signal/[0.05] p-3.5 text-[0.8125rem] leading-relaxed text-ink-100">
                <span className="font-semibold text-signal">Dica {i + 1}. </span>
                {h}
              </p>
            ))}
            {hints < exp.hints.length && (
              <button type="button" onClick={() => setHints((n) => n + 1)} className={cn(buttonClass("secondary", "sm"), "justify-self-start")}>
                {hints === 0 ? "Ver uma dica" : "Ver outra dica"} ({hints + 1} de {exp.hints.length})
              </button>
            )}
          </section>
        </div>

        <div className="grid min-w-0 content-start gap-4">
          <label className="grid gap-2 text-[0.8125rem] text-ink-300">
            Sua instrução (system prompt)
            <textarea
              suppressHydrationWarning
              value={system}
              onChange={(e) => {
                setSystem(e.target.value);
                drafts.set(exp.id, e.target.value);
              }}
              rows={9}
              maxLength={8000}
              className={field}
            />
          </label>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={run} disabled={pending || left < calls || !system.trim()} className={buttonClass("primary", "md")}>
              <span>{pending ? "Testando…" : "Rodar os testes"}</span>
              {!pending && <SlideArrow />}
            </button>
            <button
              type="button"
              onClick={() => {
                setSystem(exp.starter);
                drafts.set(exp.id, exp.starter);
              }}
              className="text-[0.8125rem] text-ink-400 underline-offset-2 hover:text-ink-100 hover:underline"
            >
              Voltar à instrução inicial
            </button>
            <p className="text-[0.8125rem] text-ink-400">
              Usa {calls} {calls === 1 ? "chamada" : "chamadas"} · restam {Math.max(left, 0)} hoje
            </p>
          </div>
          {error && (
            <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-[0.875rem] text-ink-100">
              {error}
            </p>
          )}

          <div aria-live="polite" className="grid min-w-0 gap-4">
            {passed === true && outputs && (
              <section className="rounded-[22px] border border-signal/40 bg-signal/[0.07] p-5">
                <p className="flex items-center gap-2 text-[1rem] font-semibold text-signal">
                  <Check /> Passou em todos os testes
                </p>
                <p className="mt-2 text-[0.875rem] leading-relaxed text-ink-200">{exp.why}</p>
                {exp.doc && (
                  <Link href={`/biblioteca/${exp.doc.slug}`} className="mt-3 inline-block text-[0.8125rem] text-signal underline-offset-2 hover:underline">
                    Aprofundar na Biblioteca: {exp.doc.title}
                  </Link>
                )}
              </section>
            )}
            {passed === false && outputs && (
              <p className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-[0.875rem] text-ink-200">
                {outputs.filter((o) => o.ok).length} de {outputs.length} testes passaram. Ajuste a instrução e rode de novo
                {hints < exp.hints.length ? " (as dicas ajudam)" : ""}.
              </p>
            )}
            {outputs?.map((o) => (
              <OutputCard key={o.label} output={o} graded />
            ))}
            {passed === true && (
              <div className="grid min-w-0 gap-2">
                <p className="text-[0.8125rem] font-medium text-ink-300">Levar para o seu projeto</p>
                <CodeBlock input={{ system, prompt: exp.samples[0].input, effort: "low" }} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
