"use client";

import { useState } from "react";
import { cn } from "@/lib/utils/cn";
import { Field, fieldClass, Panel } from "./ui";

/**
 * Playground: estimativa de custo mensal de um recurso com IA.
 * Preços de referência em US$ por milhão de tokens — confira sempre a página oficial.
 */
const MODELS = [
  { id: "claude-opus-5-5", label: "Claude Opus 5.5", input: 4, output: 20 },
  { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5", input: 2, output: 10 },
  { id: "claude-haiku-5-5", label: "Claude Haiku 5.5", input: 0.1, output: 0.5 },
];

const usd = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "USD", minimumFractionDigits: v < 1 ? 4 : 2, maximumFractionDigits: v < 1 ? 4 : 2 }).format(v);

function NumberField({ id, label, hint, value, onChange, min = 0 }: { id: string; label: string; hint?: string; value: number; onChange: (v: number) => void; min?: number }) {
  return (
    <Field label={label} hint={hint} htmlFor={id}>
      <input id={id} type="number" min={min} value={value} onChange={(e) => onChange(Math.max(min, Number(e.target.value) || 0))} className={cn(fieldClass, "font-mono")} />
    </Field>
  );
}

export default function AiCostPlayground() {
  const [inputTokens, setInputTokens] = useState(1500);
  const [outputTokens, setOutputTokens] = useState(600);
  const [perUser, setPerUser] = useState(10);
  const [users, setUsers] = useState(200);

  const requestsMonth = perUser * users * 30;
  const rows = MODELS.map((m) => {
    const perRequest = (inputTokens / 1e6) * m.input + (outputTokens / 1e6) * m.output;
    return { ...m, perRequest, perUser: perRequest * perUser * 30, month: perRequest * requestsMonth };
  });
  const max = Math.max(...rows.map((r) => r.month), 0.0001);

  return (
    <div className="grid gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.06] lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
      <div className="space-y-4 bg-ink-950 p-4 md:p-5">
        <NumberField id="cost-in" label="Tokens de entrada por chamada" hint="prompt + contexto" value={inputTokens} onChange={setInputTokens} />
        <NumberField id="cost-out" label="Tokens de saída por chamada" hint="inclui raciocínio" value={outputTokens} onChange={setOutputTokens} />
        <NumberField id="cost-freq" label="Chamadas por usuário por dia" value={perUser} onChange={setPerUser} />
        <NumberField id="cost-users" label="Usuários ativos" value={users} onChange={setUsers} />
        <p className="text-[0.6875rem] leading-relaxed text-ink-400">
          Regra prática: 1 token ≈ 4 caracteres em textos comuns. Em agentes, cada chamada reenvia o histórico — a entrada cresce a cada passo do ciclo.
        </p>
      </div>
      <Panel title={`${requestsMonth.toLocaleString("pt-BR")} chamadas por mês`} className="border-0">
        <ul>
          {rows.map((r) => (
            <li key={r.id} className="border-b border-white/[0.05] px-4 py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="text-[0.875rem] text-ink-50">
                  {r.label} <span className="ml-1 font-mono text-[0.625rem] text-ink-400">US$ {r.input} / {r.output} por MTok</span>
                </p>
                <p className="font-headline text-[1.25rem] text-ink-50">{usd(r.month)}<span className="ml-1 font-sans text-[0.6875rem] text-ink-400">/mês</span></p>
              </div>
              <span aria-hidden="true" className="mt-2.5 flex gap-[2px]">
                {Array.from({ length: 24 }, (_, k) => (
                  <i key={k} className={cn("block h-1.5 flex-1", k < Math.max(1, Math.round((r.month / max) * 24)) ? "bg-signal" : "bg-ink-800")} />
                ))}
              </span>
              <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[0.6875rem] text-ink-400">
                <span>por chamada: {usd(r.perRequest)}</span>
                <span>por usuário/mês: {usd(r.perUser)}</span>
              </p>
            </li>
          ))}
        </ul>
        <p className="flex gap-2 px-4 py-3 text-[0.6875rem] leading-relaxed text-ink-400">
          <i aria-hidden="true" className="mt-1 block size-1.5 shrink-0 bg-warn rounded-full" />
          Preços de referência de nov/2026, sem cache nem descontos de lote. Confira a{" "}
          <a href="https://platform.claude.com/docs/en/about-claude/pricing" target="_blank" rel="noopener noreferrer" className="text-signal underline underline-offset-2">
            página oficial de preços
          </a>{" "}
          antes de decidir.
        </p>
      </Panel>
    </div>
  );
}
