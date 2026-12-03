"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { RichText } from "@/components/content/RichText";
import { PixelArrow } from "@/components/ui/PixelArrow";
import { cn } from "@/lib/utils/cn";
import { pad } from "@/lib/utils/format";
import type { Block } from "@/types/library";
import { useLocalSet } from "../state/local-store";

type Of<T extends Block["type"]> = Extract<Block, { type: T }>;

// ───────────────────────────────────────────── quiz

/** Verificação de entendimento: cada alternativa explica por que está certa ou errada. */
export function Quiz({ title, questions }: Of<"quiz">) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const answered = Object.keys(answers).length;
  const score = questions.reduce((n, q, qi) => n + (answers[qi] !== undefined && q.options[answers[qi]]?.correct ? 1 : 0), 0);

  return (
    <section className="my-8 doc-box" aria-label={title ?? "Verifique o entendimento"}>
      <header className="flex items-center justify-between gap-4 border-b border-white/[0.06] px-4 py-3">
        <p className="flex items-center gap-2 text-[0.75rem] text-signal font-medium">
          <i aria-hidden="true" className="block size-1.5 bg-signal rounded-full" />
          {title ?? "Verifique o entendimento"}
        </p>
        <p className="text-[0.75rem] text-ink-400 font-medium" aria-live="polite">
          {answered === questions.length ? `${score}/${questions.length} corretas` : `${answered}/${questions.length} respondidas`}
        </p>
      </header>
      <ol>
        {questions.map((q, qi) => {
          const picked = answers[qi];
          const done = picked !== undefined;
          return (
            <li key={qi} className="border-b border-white/[0.05] px-4 py-5 last:border-b-0">
              <p className="flex gap-3 text-[0.9375rem] leading-relaxed font-medium text-ink-50">
                <span className="font-mono text-[0.75rem] text-ink-400">{pad(qi + 1)}</span>
                <span>
                  <RichText text={q.prompt} />
                </span>
              </p>
              <div role="radiogroup" className="mt-4 grid gap-2 pl-7">
                {q.options.map((o, oi) => {
                  const chosen = picked === oi;
                  const reveal = done && (chosen || o.correct);
                  return (
                    <div key={oi}>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={chosen}
                        disabled={done}
                        onClick={() => setAnswers((a) => ({ ...a, [qi]: oi }))}
                        className={cn(
                          "flex w-full items-start gap-3 border px-3 py-2.5 text-left text-[0.875rem] leading-relaxed transition-colors",
                          !done && "border-white/10 text-ink-200 hover:border-white/25 hover:bg-white/[0.04]",
                          done && o.correct && "border-signal/70 bg-signal/[0.06] text-ink-50",
                          done && chosen && !o.correct && "border-danger/70 bg-danger/[0.06] text-ink-50",
                          done && !chosen && !o.correct && "border-ink-800 text-ink-400",
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "mt-1 block size-2.5 shrink-0 border",
                            done && o.correct ? "border-signal bg-signal" : done && chosen ? "border-danger bg-danger" : "border-ink-500",
                          )}
                        />
                        <span>
                          <RichText text={o.text} />
                        </span>
                      </button>
                      {reveal && (
                        <p className={cn("border-x border-b px-3 py-2 text-[0.8125rem] leading-relaxed", o.correct ? "border-signal/30 text-ink-300" : "border-danger/30 text-ink-300")}>
                          <span className={cn("mr-2 text-[0.75rem] font-medium", o.correct ? "text-signal" : "text-danger")}>{o.correct ? "Correta" : "Por que não"}</span>
                          <RichText text={o.explain} />
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ol>
      {answered > 0 && (
        <div className="flex justify-end border-t border-white/[0.06] px-4 py-2.5">
          <button type="button" onClick={() => setAnswers({})} className="text-[0.75rem] text-ink-400 hover:text-ink-50 font-medium">
            Refazer
          </button>
        </div>
      )}
    </section>
  );
}

// ───────────────────────────────────────────── decisão

/** Assistente de decisão: responde perguntas e recomenda um caminho, com a justificativa. */
export function Decision({ title, questions, outcomes }: Of<"decision">) {
  const [picks, setPicks] = useState<Record<number, number>>({});
  const complete = Object.keys(picks).length === questions.length;

  const ranking = useMemo(() => {
    const totals: Record<string, number> = Object.fromEntries(outcomes.map((o) => [o.id, 0]));
    questions.forEach((q, qi) => {
      const pick = picks[qi];
      if (pick === undefined) return;
      for (const [k, v] of Object.entries(q.options[pick].scores)) totals[k] = (totals[k] ?? 0) + v;
    });
    const max = Math.max(1, ...Object.values(totals));
    return outcomes.map((o) => ({ ...o, total: totals[o.id], pct: Math.max(0, totals[o.id]) / max })).sort((a, b) => b.total - a.total);
  }, [picks, questions, outcomes]);

  const winner = ranking[0];

  return (
    <section className="my-8 doc-box" aria-label={title}>
      <header className="flex items-center justify-between gap-4 border-b border-white/[0.06] px-4 py-3">
        <p className="flex items-center gap-2 text-[0.75rem] text-signal font-medium">
          <span aria-hidden="true" className="grid grid-cols-2 gap-px">
            {[1, 0, 1, 1].map((c, i) => (
              <i key={i} className={c ? "block size-[3px] bg-signal" : "block size-[3px]"} />
            ))}
          </span>
          {title}
        </p>
        <p className="text-[0.75rem] text-ink-400 font-medium">
          {Object.keys(picks).length}/{questions.length}
        </p>
      </header>
      <div className="grid grid-cols-1 gap-px bg-ink-700 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <ol className="bg-ink-950">
          {questions.map((q, qi) => (
            <li key={qi} className="border-b border-white/[0.05] px-4 py-4 last:border-b-0">
              <p className="mb-3 flex gap-3 text-[0.875rem] font-medium text-ink-50">
                <span className="font-mono text-[0.6875rem] text-ink-400">{pad(qi + 1)}</span>
                {q.prompt}
              </p>
              <div role="radiogroup" aria-label={q.prompt} className="flex flex-wrap gap-2 pl-7">
                {q.options.map((o, oi) => (
                  <button
                    key={oi}
                    type="button"
                    role="radio"
                    aria-checked={picks[qi] === oi}
                    onClick={() => setPicks((p) => ({ ...p, [qi]: oi }))}
                    className={cn(
                      "border px-3 py-1.5 text-[0.8125rem] transition-colors",
                      picks[qi] === oi ? "border-signal bg-signal/10 text-ink-50" : "border-white/10 text-ink-300 hover:border-white/25",
                    )}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ol>
        <div className="flex flex-col bg-ink-950 p-4" aria-live="polite">
          <p className="mb-4 text-[0.75rem] text-ink-400 font-medium">{complete ? "Recomendação" : "Resultado parcial"}</p>
          <ul className="space-y-3">
            {ranking.map((o, i) => (
              <li key={o.id}>
                <div className="mb-1.5 flex items-center justify-between gap-3 text-[0.8125rem]">
                  <span className={cn(i === 0 && Object.keys(picks).length ? "text-ink-50" : "text-ink-400")}>{o.label}</span>
                </div>
                <span aria-hidden="true" className="flex gap-[2px]">
                  {Array.from({ length: 12 }, (_, k) => (
                    <i key={k} className={cn("block h-1.5 flex-1 transition-colors duration-300", k < Math.round(o.pct * 12) ? (i === 0 ? "bg-signal" : "bg-ink-400") : "bg-ink-800")} />
                  ))}
                </span>
              </li>
            ))}
          </ul>
          {complete && winner && (
            <div className="mt-5 border-t border-white/[0.06] pt-4">
              <p className="font-headline text-[1.25rem] text-ink-50">{winner.label}</p>
              <p className="mt-2 text-[0.8125rem] leading-relaxed text-ink-300">
                <RichText text={winner.text} />
              </p>
              {winner.href && (
                <Link href={winner.href} className="group mt-3 inline-flex items-center gap-2 text-[0.75rem] text-signal font-medium">
                  Continuar por aqui
                  <PixelArrow className="size-2 transition-transform group-hover:translate-x-0.5" />
                </Link>
              )}
            </div>
          )}
          {Object.keys(picks).length > 0 && (
            <button type="button" onClick={() => setPicks({})} className="mt-auto self-start pt-4 text-[0.75rem] text-ink-400 hover:text-ink-100 font-medium">
              Recomeçar
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

// ───────────────────────────────────────────── sequência

/**
 * Diagrama de sequência navegável. Desktop: colunas com linhas de vida e setas.
 * Mobile: lista vertical de mensagens (quem → quem), legível em telas estreitas.
 */
export function Sequence({ title, participants, messages, caption }: Of<"sequence">) {
  const [step, setStep] = useState(0);
  const index = (id: string) => participants.findIndex((p) => p.id === id);
  const n = participants.length;
  const current = messages[step];

  return (
    <figure className="my-8">
      <div className="doc-box">
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-2.5">
          <p className="text-[0.75rem] text-ink-400 font-medium">{title ?? "Sequência"}</p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
              aria-label="Passo anterior"
              className="flex size-8 items-center justify-center text-ink-300 hover:text-ink-50 disabled:opacity-30"
            >
              <PixelArrow className="size-2.5 rotate-180" />
            </button>
            <span className="w-14 text-center text-[0.75rem] text-ink-300 font-medium" aria-live="polite">
              {pad(step + 1)}/{pad(messages.length)}
            </span>
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(messages.length - 1, s + 1))}
              disabled={step === messages.length - 1}
              aria-label="Próximo passo"
              className="flex size-8 items-center justify-center text-ink-300 hover:text-ink-50 disabled:opacity-30"
            >
              <PixelArrow className="size-2.5" />
            </button>
          </div>
        </div>

        {/* desktop */}
        <div className="hidden overflow-x-auto px-4 pt-4 pb-2 md:block">
          <div className="relative min-w-[36rem]" style={{ display: "grid", gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
            {participants.map((p) => (
              <div key={p.id} className="flex flex-col items-center px-2 pb-3 text-center">
                <span className="rounded-lg border border-white/12 bg-ink-900 px-3 py-1.5 text-[0.8125rem] font-medium text-ink-50">{p.label}</span>
                {p.sublabel && <span className="mt-1 font-mono text-[0.625rem] text-ink-400">{p.sublabel}</span>}
              </div>
            ))}
            <div className="relative col-span-full" style={{ height: messages.length * 40 + 16 }}>
              {participants.map((p, i) => (
                <span key={p.id} aria-hidden="true" className="absolute top-0 bottom-0 w-px bg-ink-700" style={{ left: `${((i + 0.5) / n) * 100}%` }} />
              ))}
              {messages.map((m, mi) => {
                const a = index(m.from);
                const b = index(m.to);
                const left = (Math.min(a, b) + 0.5) / n;
                const width = Math.abs(b - a) / n;
                const on = mi === step;
                const past = mi < step;
                const self = a === b;
                return (
                  <button
                    key={mi}
                    type="button"
                    onClick={() => setStep(mi)}
                    className="absolute flex h-8 flex-col justify-center"
                    style={{ top: mi * 40 + 8, left: `${left * 100}%`, width: self ? "18%" : `${width * 100}%` }}
                    aria-label={`Passo ${mi + 1}: ${m.label}`}
                  >
                    <span className={cn("truncate px-2 text-center text-[0.6875rem] transition-colors", on ? "text-ink-50" : past ? "text-ink-400" : "text-ink-600")}>
                      {m.label}
                    </span>
                    <span className="relative block h-px w-full" aria-hidden="true">
                      <span className={cn("absolute inset-0", m.kind === "response" ? "border-t border-dashed" : "border-t", on ? "border-signal" : past ? "border-ink-400" : "border-ink-700")} />
                      <span
                        className={cn("absolute top-1/2 block size-1.5 -translate-y-1/2 rounded-full", on ? "bg-signal" : past ? "bg-ink-400" : "bg-ink-700", b >= a ? "right-0" : "left-0")}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* mobile */}
        <ol className="md:hidden">
          {messages.map((m, mi) => {
            const from = participants[index(m.from)];
            const to = participants[index(m.to)];
            const on = mi === step;
            return (
              <li key={mi}>
                <button type="button" onClick={() => setStep(mi)} className={cn("flex w-full items-start gap-3 border-b border-white/[0.05] px-4 py-3 text-left", on && "bg-ink-900")}>
                  <span className={cn("mt-0.5 font-mono text-[0.625rem]", on ? "text-signal" : "text-ink-400")}>{pad(mi + 1)}</span>
                  <span className="min-w-0">
                    <span className="block font-mono text-[0.625rem] text-ink-400">
                      {from?.label} → {to?.label}
                    </span>
                    <span className={cn("block text-[0.8125rem]", on ? "text-ink-50" : "text-ink-300")}>{m.label}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="border-t border-white/[0.06] bg-ink-900/40 px-4 py-4">
          <p className="mb-1.5 flex items-center gap-2 font-mono text-[0.6875rem] text-signal">
            {participants[index(current.from)]?.label} <PixelArrow className="size-2" /> {participants[index(current.to)]?.label}
          </p>
          <p className="text-[0.875rem] leading-relaxed text-ink-200">
            <RichText text={current.detail} />
          </p>
        </div>
      </div>
      {caption && (
        <figcaption className="mt-3 text-[0.8125rem] text-ink-400">
          <RichText text={caption} />
        </figcaption>
      )}
    </figure>
  );
}

// ───────────────────────────────────────────── progresso por passo

export function StepCheck({ storageKey, step }: { storageKey: string; step: string }) {
  const state = useLocalSet(storageKey);
  const on = state.has(step);
  return (
    <label className="mt-5 inline-flex cursor-pointer items-center gap-2.5 text-[0.75rem] text-ink-400 hover:text-ink-100">
      <input type="checkbox" checked={on} onChange={() => state.toggle(step)} className="peer sr-only" />
      <span
        aria-hidden="true"
        className={cn(
          "flex size-4 items-center justify-center rounded-[5px] border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-signal",
          on ? "border-signal bg-signal shadow-[0_0_10px_rgb(45_255_133/0.45)]" : "border-white/20 bg-black/30 shadow-[inset_0_1px_2px_rgb(0_0_0/0.6)]",
        )}
      >
        {on && <i className="block size-1.5 bg-void rounded-full" />}
      </span>
      <span className={on ? "text-signal" : undefined}>{on ? "Passo concluído" : "Marcar passo como concluído"}</span>
    </label>
  );
}

export function StepBadge({ storageKey, step, index }: { storageKey: string; step: string; index: number }) {
  const state = useLocalSet(storageKey);
  const on = state.has(step);
  return (
    <span aria-hidden="true" className="step-3d absolute top-0 left-0 size-7 rounded-lg text-[0.6875rem] transition-colors" data-done={on || undefined}>
      {on ? "✓" : pad(index)}
    </span>
  );
}
