"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { siteConfig } from "@/config/site";
import { CopyButton } from "@/features/affiliates/CopyButton";
import { agentHref } from "@/features/agent/link";
import { cn } from "@/lib/utils/cn";
import { ArchitectureDiagram } from "./ArchitectureDiagram";
import { BUDGETS, DEFAULT_FEATURES, FEATURES, LAYERS, MARKETS, OBJECTIVES, PRICES_CHECKED, SCALES, SKILLS, TOOLS, USD_BRL } from "./catalog";
import { type Answers, parseAnswers, recommend, toMarkdown, toPrompt, toQuery } from "./engine";

const brl = (n: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(Math.round(n));
const range = (min: number, max: number) => (max === 0 ? "grátis" : min === max ? brl(min) : `${brl(min)} a ${brl(max)}`);

/** Grupo de opções (uma ou várias). */
function Options<T extends string>({
  legend,
  options,
  value,
  onChange,
  multiple = false,
  columns = "sm:grid-cols-2",
}: {
  legend: string;
  options: readonly { id: T; label: string; hint?: string }[];
  value: T | T[];
  onChange: (id: T) => void;
  multiple?: boolean;
  columns?: string;
}) {
  const selected = (id: T) => (Array.isArray(value) ? value.includes(id) : value === id);
  return (
    <fieldset className="grid gap-2.5">
      <legend className="label-sys mb-2.5 text-[0.625rem] text-ink-400">{legend}</legend>
      <div className={cn("grid grid-cols-1 gap-2", columns)}>
        {options.map((o) => (
          <label
            key={o.id}
            className={cn(
              "flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-signal",
              selected(o.id) ? "border-signal/60 bg-signal/[0.07]" : "border-white/[0.08] hover:border-white/20",
            )}
          >
            <input type={multiple ? "checkbox" : "radio"} checked={selected(o.id)} onChange={() => onChange(o.id)} className="sr-only" name={legend} />
            <span
              aria-hidden="true"
              className={cn("mt-0.5 grid size-3.5 shrink-0 place-items-center border", multiple ? "rounded" : "rounded-full", selected(o.id) ? "border-signal" : "border-ink-600")}
            >
              {selected(o.id) && <span className={cn("block size-1.5 bg-signal", multiple ? "rounded-[2px]" : "rounded-full")} />}
            </span>
            <span className="min-w-0">
              <span className="block text-[0.8125rem] leading-tight text-ink-50">{o.label}</span>
              {o.hint && <span className="mt-0.5 block text-[0.6875rem] text-ink-500">{o.hint}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Stat({ label, value, hint, children }: { label: string; value: string; hint?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 bg-ink-950 p-4 md:p-5">
      <p className="label-sys text-[0.5625rem] text-ink-500">{label}</p>
      <p className="font-display text-2xl text-ink-50">{value}</p>
      {children}
      {hint && <p className="text-[0.75rem] text-ink-500">{hint}</p>}
    </div>
  );
}

function Section({ id, title, children, aside }: { id: string; title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id={id} className="label-sys text-ink-300">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Monta a stack: perguntas de um lado, recomendação completa do outro (atualiza na hora). */
export function StackBuilder({ initial }: { initial: Answers | null }) {
  const [answers, setAnswers] = useState<Answers>(() => initial ?? parseAnswers({ objective: "saas", features: DEFAULT_FEATURES.saas }));
  const result = useMemo(() => recommend(answers), [answers]);
  const query = toQuery(answers);

  // o endereço guarda as respostas (recarregar ou compartilhar mantém tudo)
  useEffect(() => {
    window.history.replaceState(null, "", `${window.location.pathname}?${query}`);
  }, [query]);

  const set = <K extends keyof Answers>(key: K, value: Answers[K]) => setAnswers((a) => ({ ...a, [key]: value }));
  const toggle = (f: Answers["features"][number]) =>
    setAnswers((a) => ({ ...a, features: a.features.includes(f) ? a.features.filter((x) => x !== f) : [...a.features, f] }));
  const link = `${siteConfig.url.replace(/\/$/, "")}/stack-builder?${query}`;
  // continuar no Agente FORGE com esta stack (a pessoa revisa e envia)
  const agentLink = agentHref(
    [
      `O Stack Builder recomendou esta stack para o meu projeto (${OBJECTIVES.find((o) => o.id === answers.objective)?.label ?? answers.objective}):`,
      ...result.picks.map((p) => `- ${LAYERS[p.layer]}: ${TOOLS[p.tool].name}`),
      `Custo estimado: ${range(result.monthly.min, result.monthly.max)} por mês.`,
      "",
      "Me ajude a começar: monte o plano da primeira semana, passo a passo.",
    ].join("\n"),
  );

  return (
    <div className="mt-10 grid gap-10 md:mt-12 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-12">
      {/* no computador, as perguntas ficam fixas ao lado e rolam sozinhas (sem mexer na página) */}
      <aside
        aria-label="Perguntas"
        className="grid h-fit gap-7 rounded-[22px] border border-white/[0.08] bg-ink-950 p-5 lg:sticky lg:top-[calc(var(--header-h)_+_1.5rem)] lg:max-h-[calc(100dvh_-_var(--header-h)_-_3rem)] lg:overflow-y-auto lg:overscroll-contain lg:[scrollbar-gutter:stable]"
      >
        <Options
          legend="O que você vai construir"
          options={OBJECTIVES}
          value={answers.objective}
          onChange={(id) => setAnswers((a) => ({ ...a, objective: id, features: DEFAULT_FEATURES[id] }))}
          columns="sm:grid-cols-2 lg:grid-cols-1"
        />
        <Options legend="O que o projeto precisa" options={FEATURES} value={answers.features} onChange={toggle} multiple />
        <Options legend="Tamanho no começo" options={SCALES} value={answers.scale} onChange={(id) => set("scale", id)} columns="sm:grid-cols-3 lg:grid-cols-1" />
        <Options legend="Sua experiência" options={SKILLS} value={answers.skill} onChange={(id) => set("skill", id)} columns="sm:grid-cols-3 lg:grid-cols-1" />
        <Options legend="Orçamento mensal" options={BUDGETS} value={answers.budget} onChange={(id) => set("budget", id)} />
        <Options legend="Onde vai vender" options={MARKETS} value={answers.market} onChange={(id) => set("market", id)} />
      </aside>

      <div className="grid min-w-0 content-start gap-10">
        <section aria-label="Resumo" className="grid grid-cols-1 gap-px overflow-hidden rounded-[22px] border border-white/[0.08] bg-white/[0.06] sm:grid-cols-3">
          <Stat label="Complexidade" value={`${result.complexity} de 5`}>
            <span aria-hidden="true" className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <i key={n} className={cn("block h-1.5 flex-1 rounded-full", n <= result.complexity ? (result.complexity >= 4 ? "bg-warn" : "bg-signal") : "bg-ink-800")} />
              ))}
            </span>
          </Stat>
          <Stat label="Prazo estimado" value={`${result.weeks[0]} a ${result.weeks[1]} semanas`} hint="para a 1ª versão no ar" />
          <Stat label="Custo mensal" value={range(result.monthly.min, result.monthly.max)} hint={result.oneTime.length ? "+ custos únicos abaixo" : "estimativa"} />
        </section>

        {result.warnings.length > 0 && (
          <ul aria-label="Atenção" className="grid gap-2 rounded-2xl border border-warn/40 bg-warn/5 p-4 text-[0.8125rem] leading-relaxed text-ink-100">
            {result.warnings.map((w) => (
              <li key={w} className="flex gap-2.5">
                <span aria-hidden="true" className="mt-[0.45rem] block size-1.5 shrink-0 bg-warn" />
                {w}
              </li>
            ))}
          </ul>
        )}

        <Section id="stack" title={`Sua stack · ${result.picks.length} peças`}>
          <ul className="grid grid-cols-1 gap-px overflow-hidden rounded-[22px] border border-white/[0.08] bg-white/[0.06] md:grid-cols-2">
            {result.picks.map((p) => {
              const t = TOOLS[p.tool] as { name: string; docs?: string; pricing?: string };
              return (
                <li key={p.layer} className="flex flex-col gap-2 bg-ink-950 p-4">
                  <p className="label-sys text-[0.5625rem] text-ink-500">{LAYERS[p.layer]}</p>
                  <p className="text-[1rem] font-semibold text-ink-50">{t.name}</p>
                  <p className="text-[0.8125rem] leading-relaxed text-ink-300">{p.why}</p>
                  {p.alternatives.length > 0 && <p className="text-[0.75rem] text-ink-500">Alternativas: {p.alternatives.map((a) => TOOLS[a].name).join(", ")}</p>}
                  {(t.docs || t.pricing) && (
                    <p className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-1 text-[0.75rem]">
                      {t.docs && (
                        <a href={t.docs} target="_blank" rel="noopener noreferrer" className="text-signal underline underline-offset-2">
                          Documentação ↗
                        </a>
                      )}
                      {t.pricing && (
                        <a href={t.pricing} target="_blank" rel="noopener noreferrer" className="text-ink-300 underline underline-offset-2 hover:text-signal">
                          Preços ↗
                        </a>
                      )}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </Section>

        <Section id="arquitetura" title="Arquitetura">
          <div className="rounded-[22px] border border-white/[0.08] bg-ink-950 p-4 md:p-6">
            <ArchitectureDiagram nodes={result.diagram.nodes} edges={result.diagram.edges} />
          </div>
        </Section>

        <Section id="custos" title="Custos estimados por mês">
          {/* no celular, "como cobra" vai para baixo do nome: a tabela cabe sem rolar de lado */}
          <div className="overflow-hidden rounded-[22px] border border-white/[0.08] bg-ink-950">
            <table className="w-full text-[0.8125rem]">
              <thead>
                <tr className="text-left text-ink-500">
                  <th className="px-3 py-2.5 font-normal sm:px-4">Ferramenta</th>
                  <th className="hidden px-4 py-2.5 font-normal sm:table-cell">Como cobra</th>
                  <th className="px-3 py-2.5 text-right font-normal sm:px-4">Por mês</th>
                </tr>
              </thead>
              <tbody>
                {result.costs.map((c) => (
                  <tr key={c.tool} className="border-t border-ink-800">
                    <td className="px-3 py-2.5 align-top text-ink-100 sm:px-4">
                      {TOOLS[c.tool].name}
                      <span className="mt-0.5 block text-[0.75rem] text-ink-400 sm:hidden">{c.note}</span>
                    </td>
                    <td className="hidden px-4 py-2.5 text-ink-400 sm:table-cell">{c.note}</td>
                    <td className="px-3 py-2.5 text-right align-top font-mono whitespace-nowrap text-ink-100 sm:px-4">{range(c.min, c.max)}</td>
                  </tr>
                ))}
                <tr className="border-t border-ink-600">
                  <td className="px-3 py-3 font-semibold text-ink-50 sm:px-4">Total por mês</td>
                  <td className="hidden sm:table-cell" />
                  <td className="px-3 py-3 text-right font-mono font-semibold whitespace-nowrap text-ink-50 sm:px-4">{range(result.monthly.min, result.monthly.max)}</td>
                </tr>
                {result.oneTime.map((o) => (
                  <tr key={o.label} className="border-t border-ink-800">
                    <td className="px-3 py-2.5 text-ink-100 sm:px-4">
                      <a href={o.link} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-signal">
                        {o.label}
                      </a>
                    </td>
                    <td className="hidden sm:table-cell" />
                    <td className="px-3 py-2.5 text-right font-mono text-ink-100 sm:px-4">
                      <span className="whitespace-nowrap">{brl(o.brl)}</span> <span className="block font-sans text-ink-500 sm:inline">{o.period}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[0.75rem] leading-relaxed text-ink-500">
            Valores de referência dos planos públicos ({PRICES_CHECKED}), com US$ 1 ≈ R$ {USD_BRL.toFixed(2).replace(".", ",")}. Preços mudam: confira na página de
            preços de cada ferramenta. Pagamentos cobram uma taxa por venda, fora desta conta.
          </p>
        </Section>

        <Section id="roteiro" title="Roteiro">
          <ol className="grid gap-px overflow-hidden rounded-[22px] border border-white/[0.08] bg-white/[0.06]">
            {result.steps.map((s, i) => (
              <li key={s.title} className="flex gap-4 bg-ink-950 p-4">
                <span className="grid size-7 shrink-0 place-items-center rounded-full border border-signal text-[0.75rem] text-signal">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[0.9375rem] text-ink-50">{s.title}</p>
                  <p className="mt-1 text-[0.8125rem] leading-relaxed text-ink-400">{s.detail}</p>
                </div>
                <Link href={s.href} className="self-center text-[0.8125rem] whitespace-nowrap text-signal underline underline-offset-2">
                  {s.href.startsWith("/biblioteca") ? "Abrir guia" : "Ir"}
                </Link>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="levar" title="Levar com você">
          <div className="grid gap-px overflow-hidden rounded-[22px] border border-white/[0.08] bg-white/[0.06] sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-2 bg-ink-950 p-4">
              <p className="text-[0.9375rem] text-ink-50">Agente FORGE</p>
              <p className="text-[0.8125rem] leading-relaxed text-ink-400">Continue no Agente: ele monta o plano da primeira semana com esta stack.</p>
              <Link href={agentLink} className="btn-forge btn-line mt-auto h-8 self-start px-3.5 text-[0.75rem] font-medium text-signal [--cut:6px]">
                Levar para o Agente
              </Link>
            </div>
            {[
              { title: "Prompt para a IA", text: "Cole no Claude ou no seu assistente para começar o projeto com esta stack.", value: toPrompt(answers, result), label: "Copiar prompt" },
              { title: "Resumo", text: "Stack, custos e roteiro em texto, para guardar ou mandar para alguém.", value: toMarkdown(answers, result), label: "Copiar resumo" },
              { title: "Link", text: "Abre o Stack Builder com estas mesmas respostas.", value: link, label: "Copiar link" },
            ].map((x) => (
              <div key={x.title} className="flex flex-col gap-2 bg-ink-950 p-4">
                <p className="text-[0.9375rem] text-ink-50">{x.title}</p>
                <p className="text-[0.8125rem] leading-relaxed text-ink-400">{x.text}</p>
                <CopyButton value={x.value} label={x.label} className="mt-auto justify-self-start self-start" />
              </div>
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}
