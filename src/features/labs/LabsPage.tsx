"use client";

import { useState } from "react";
import { cn } from "@/lib/utils/cn";
import { EXPERIMENTS, experimentById } from "./experiments";
import { ExperimentList, ExperimentView } from "./Experiments";
import { Playground } from "./Playground";
import { Recipes } from "./Recipes";
import type { LabOverview, LabUsage } from "./types";

type Tab = "experimentos" | "playground" | "receitas";
const TABS: { id: Tab; label: string }[] = [
  { id: "experimentos", label: "Experimentos" },
  { id: "playground", label: "Playground" },
  { id: "receitas", label: "Receitas" },
];

/** Laboratórios: experimentos guiados com correção, playground de prompts e receitas de integração. */
export function LabsPage({
  overview,
  canHigh,
  initialTab = "experimentos",
  initialExperiment = null,
}: {
  overview: LabOverview;
  canHigh: boolean;
  /** vem do endereço (?aba=, ?experimento=), lido no servidor */
  initialTab?: string;
  initialExperiment?: string | null;
}) {
  const [tab, setTab] = useState<Tab>(initialTab === "playground" || initialTab === "receitas" ? initialTab : "experimentos");
  const [open, setOpen] = useState<string | null>(initialExperiment && experimentById(initialExperiment) ? initialExperiment : null);
  const [usage, setUsage] = useState<LabUsage>(overview.usage);
  const [progress, setProgress] = useState(overview.progress);

  // aba e experimento no endereço (?aba=playground, ?experimento=id): dá para voltar e compartilhar
  const go = (next: Tab, exp: string | null = null) => {
    setTab(next);
    setOpen(exp);
    const q = new URLSearchParams();
    if (next !== "experimentos") q.set("aba", next);
    if (exp) q.set("experimento", exp);
    window.history.replaceState(null, "", q.size ? `?${q}` : window.location.pathname);
    if (exp) window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const done = Object.keys(progress).filter((k) => experimentById(k)).length;
  const exp = open ? experimentById(open) : null;
  const pct = usage.limit ? Math.min(100, Math.round((usage.used / usage.limit) * 100)) : 0;

  return (
    <div className="mt-10 grid min-w-0 grid-cols-1 gap-6 md:mt-12 md:gap-8">
      <div className="flex min-w-0 flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div role="tablist" aria-label="Partes dos Laboratórios" className="well-3d grid w-full grid-cols-3 gap-1 rounded-full p-1 sm:flex sm:w-auto sm:self-start">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`lab-aba-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`lab-tela-${t.id}`}
              onClick={() => go(t.id)}
              data-on={tab === t.id || undefined}
              className={cn("h-10 rounded-full px-2 text-[0.8125rem] transition-colors sm:px-5 sm:text-[0.875rem]", tab === t.id ? "chip-3d font-semibold text-ink-50" : "border border-transparent text-ink-300 hover:text-ink-50")}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[0.8125rem] text-ink-300">
          <span className="row-3d flex h-10 items-center gap-2.5 rounded-full px-4">
            <span>
              No mês: <strong className="font-semibold text-ink-50">{usage.used}</strong> de {usage.limit} chamadas
            </span>
            <span aria-hidden="true" className="block h-1.5 w-20 overflow-hidden rounded-full bg-white/[0.08]">
              <span className={cn("block h-full rounded-full", pct >= 100 ? "bg-warn" : "bg-signal")} style={{ width: `${pct}%` }} />
            </span>
          </span>
          <span className="row-3d flex h-10 items-center gap-2 rounded-full px-4">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-signal shadow-[0_0_10px_rgb(45_255_133/0.7)]" />
            <span>
              <strong className="font-semibold text-ink-50">{done}</strong> de {EXPERIMENTS.length} experimentos concluídos
            </span>
          </span>
        </div>
      </div>

      <div role="tabpanel" id={`lab-tela-${tab}`} aria-labelledby={`lab-aba-${tab}`} className="min-w-0">
        {tab === "experimentos" &&
          (exp ? (
            <ExperimentView
              key={exp.id}
              exp={exp}
              done={Boolean(progress[exp.id])}
              lastRun={overview.runs.find((r) => r.lab === exp.id) ?? null}
              usage={usage}
              onUsage={setUsage}
              onPassed={(id) => setProgress((p) => ({ ...p, [id]: p[id] ?? new Date().toISOString() }))}
              onBack={() => go("experimentos")}
            />
          ) : (
            <div className="grid gap-5">
              <p className="max-w-3xl text-[0.9375rem] leading-relaxed text-ink-300">
                Desafios curtos com IA de verdade. Você escreve a instrução, a FORGE testa com mensagens reais e confere a resposta na hora.
                Cada teste usa as chamadas do seu dia.
              </p>
              <ExperimentList progress={progress} onOpen={(id) => go("experimentos", id)} />
            </div>
          ))}
        {tab === "playground" && <Playground canHigh={canHigh} usage={usage} onUsage={setUsage} history={overview.runs} />}
        {tab === "receitas" && <Recipes />}
      </div>
    </div>
  );
}
