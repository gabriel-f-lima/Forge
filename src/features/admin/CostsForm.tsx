"use client";

import { useState, useTransition } from "react";
import { buttonClass } from "@/components/ui/Button";
import { findPlan } from "@/data/plans";
import { brl } from "@/features/affiliates/config";
import { cn } from "@/lib/utils/cn";
import type { AffiliateCosts } from "./affiliates";
import { saveAffiliateCostsAction } from "./cost-actions";

/** "150", "150,50", "1.234,56" → centavos (ou null). */
function toCents(v: string): number | null {
  const t = v.trim().replace(/\s|R\$/g, "").replace(/\./g, "").replace(",", ".");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(t)) return null;
  return Math.round(Number(t) * 100);
}
const toInput = (cents: number) => (cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const field = "well-3d h-11 w-full min-w-0 rounded-xl px-3 text-[0.9375rem] text-ink-50 outline-none placeholder:text-ink-600";

/**
 * Custos que entram no lucro (base da comissão dos afiliados): quanto cada plano custa por
 * assinante (IA de texto e imagens) e os custos fixos do mês, divididos entre quem pagou.
 */
export function CostsForm({ costs }: { costs: AffiliateCosts }) {
  const [explorer, setExplorer] = useState(toInput(costs.plan_costs.explorer ?? 1500));
  const [builder, setBuilder] = useState(toInput(costs.plan_costs.builder));
  const [forge, setForge] = useState(toInput(costs.plan_costs.forge));
  const [pBasic, setPBasic] = useState(toInput(costs.plan_costs.prospect_basic ?? 1500));
  const [pPro, setPPro] = useState(toInput(costs.plan_costs.prospect_pro ?? 2800));
  const [items, setItems] = useState(costs.fixed_items.map((i) => ({ name: i.name, value: toInput(i.cents) })));
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const e = toCents(explorer);
  const b = toCents(builder);
  const f = toCents(forge);
  const pb = toCents(pBasic);
  const pp = toCents(pPro);
  const parsed = items.map((i) => ({ name: i.name.trim(), cents: toCents(i.value) }));
  const valid = e !== null && b !== null && f !== null && pb !== null && pp !== null && parsed.every((i) => i.name && i.cents !== null);
  const fixedTotal = parsed.reduce((s, i) => s + (i.cents ?? 0), 0);
  const scenarios = [...new Set([Math.max(costs.payers_31d, 1), 10, 30, 100])].sort((x, y) => x - y);
  const price = (id: "explorer" | "builder" | "forge" | "prospect_basic" | "prospect_pro") => Math.round((findPlan(id)?.price?.monthly ?? 0) * 100);

  const cols = [
    { id: "explorer" as const, label: "Explorer", cost: e },
    { id: "builder" as const, label: "Builder", cost: b },
    { id: "forge" as const, label: "Forge", cost: f },
    { id: "prospect_basic" as const, label: "Prosp. Básico", cost: pb },
    { id: "prospect_pro" as const, label: "Prosp. Avançado", cost: pp },
  ];

  const save = () => {
    if (!valid) return setMsg({ ok: false, text: "Confira os valores: use números como 150 ou 150,50 e dê nome a cada custo." });
    setMsg(null);
    start(async () => {
      const r = await saveAffiliateCostsAction({ explorer: e, builder: b, forge: f, prospect_basic: pb, prospect_pro: pp }, parsed.map((i) => ({ name: i.name, cents: i.cents ?? 0 })));
      setMsg(r.ok ? { ok: true, text: "Custos salvos. Valem para os próximos pagamentos; comissões já registradas não mudam." } : { ok: false, text: r.error });
    });
  };

  return (
    <section aria-labelledby="custos-comissao" className="card-3d tint-mint mt-10 rounded-[24px] p-5 md:p-7">
      <h2 id="custos-comissao" className="text-[1.125rem] font-semibold tracking-tight text-ink-50">
        Custos usados no cálculo da comissão
      </h2>
      <p className="mt-2 max-w-3xl text-[0.875rem] leading-relaxed text-ink-400">
        Comissão = porcentagem do afiliado × <strong className="text-ink-200">lucro</strong> de cada mensalidade. Lucro = valor líquido (já sem a
        taxa do Asaas) − custo do plano − parte dos custos fixos, que são divididos entre os clientes que pagaram nos últimos 31 dias. Lucro
        negativo vira comissão zero.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="grid content-start gap-4">
          <p className="text-[0.8125rem] font-medium text-ink-200">Custo de cada plano por assinante (mês)</p>
          <div className="grid grid-cols-3 gap-3">
            <label className="grid gap-1.5 text-[0.75rem] text-ink-400">
              Explorer (R$)
              <input value={explorer} onChange={(ev) => setExplorer(ev.target.value)} inputMode="decimal" className={cn(field, e === null && "border-danger/60")} />
            </label>
            <label className="grid gap-1.5 text-[0.75rem] text-ink-400">
              Builder (R$)
              <input value={builder} onChange={(e) => setBuilder(e.target.value)} inputMode="decimal" className={cn(field, b === null && "border-danger/60")} />
            </label>
            <label className="grid gap-1.5 text-[0.75rem] text-ink-400">
              Forge (R$)
              <input value={forge} onChange={(e) => setForge(e.target.value)} inputMode="decimal" className={cn(field, f === null && "border-danger/60")} />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1.5 text-[0.75rem] text-ink-400">
              Prospecção Básico (R$)
              <input value={pBasic} onChange={(e) => setPBasic(e.target.value)} inputMode="decimal" className={cn(field, pb === null && "border-danger/60")} />
            </label>
            <label className="grid gap-1.5 text-[0.75rem] text-ink-400">
              Prospecção Avançado (R$)
              <input value={pPro} onChange={(e) => setPPro(e.target.value)} inputMode="decimal" className={cn(field, pp === null && "border-danger/60")} />
            </label>
          </div>
          <p className="text-[0.75rem] leading-relaxed text-ink-400">
            Estimativa com toda a cota do plano usada no mês, com US$ 1 = R$ 5,50: criação do site (Opus no Forge, Haiku nos outros) e textos
            (Haiku em todos), 1 geração por site, fotos (OpenAI, cota do dia), Agente (cota em tokens), Laboratórios, prospecção (TomTom: busca,
            endereço e mapa) e taxa do cartão. Uso normal: Explorer ≈ R$ 19, Builder ≈ R$ 56 e Forge ≈ R$ 128. Teto (toda chamada no limite de
            tokens): R$ 36, R$ 106 e R$ 262. Planos só de prospecção (sem IA): Básico ≈ R$ 14 (teto R$ 23) e Avançado ≈ R$ 28 (teto R$ 46).
          </p>

          <p className="mt-2 text-[0.8125rem] font-medium text-ink-200">Custos fixos do mês</p>
          <ul className="grid gap-2">
            {items.map((it, i) => (
              <li key={i} className="grid grid-cols-[minmax(0,1fr)_7rem_auto] items-center gap-2">
                <label className="sr-only" htmlFor={`custo-nome-${i}`}>
                  Nome do custo {i + 1}
                </label>
                <input
                  id={`custo-nome-${i}`}
                  value={it.name}
                  maxLength={60}
                  onChange={(e) => setItems((l) => l.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                  className={cn(field, !it.name.trim() && "border-danger/60")}
                />
                <label className="sr-only" htmlFor={`custo-valor-${i}`}>
                  Valor do custo {i + 1} em reais
                </label>
                <input
                  id={`custo-valor-${i}`}
                  value={it.value}
                  inputMode="decimal"
                  onChange={(e) => setItems((l) => l.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))}
                  className={cn(field, "text-right", toCents(it.value) === null && "border-danger/60")}
                />
                <button
                  type="button"
                  onClick={() => setItems((l) => l.filter((_, j) => j !== i))}
                  aria-label={`Remover ${it.name || "custo"}`}
                  className="chip-3d grid size-11 place-items-center rounded-xl text-ink-400 hover:text-[#ff8f8f]"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={items.length >= 20}
              onClick={() => setItems((l) => [...l, { name: "", value: "0,00" }])}
              className={buttonClass("secondary", "sm")}
            >
              Adicionar custo
            </button>
            <p className="text-[0.875rem] text-ink-300">
              Total fixo: <strong className="font-mono text-ink-50">{brl(fixedTotal)}</strong>/mês
            </p>
          </div>
        </div>

        <div className="grid content-start gap-3">
          <p className="text-[0.8125rem] font-medium text-ink-200">Quanto sobra por cliente (antes da taxa do Asaas)</p>
          <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-black/20">
            <table className="w-full text-[0.8125rem]">
              <thead>
                <tr className="bg-white/[0.03] text-left text-ink-400">
                  <th className="px-3 py-2 font-normal">Clientes pagantes</th>
                  {cols.map((c) => (
                    <th key={c.id} className="px-3 py-2 text-right font-normal">
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {scenarios.map((n) => {
                  const share = Math.ceil(fixedTotal / n);
                  return (
                    <tr key={n} className="border-t border-white/[0.06]">
                      <td className="px-3 py-2 text-ink-200">
                        {n} {n === Math.max(costs.payers_31d, 1) && <span className="text-[0.6875rem] text-signal">· hoje</span>}
                        <span className="block text-[0.6875rem] text-ink-400">fixo {brl(share)} por cliente</span>
                      </td>
                      {cols.map((c) => {
                        const left = Math.max(0, price(c.id) - (c.cost ?? 0) - share);
                        return (
                          <td key={c.id} className="px-3 py-2 text-right font-mono text-ink-100">
                            {brl(left)}
                            <span className="block text-[0.6875rem] text-ink-400">30%: {brl(Math.floor(left * 0.3))}</span>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-[0.75rem] leading-relaxed text-ink-400">
            Preço cheio dos planos (Explorer {brl(price("explorer"))}, Builder {brl(price("builder"))}, Forge {brl(price("forge"))}, Prospecção Básico{" "}
            {brl(price("prospect_basic"))} e Avançado {brl(price("prospect_pro"))}). No pagamento real ainda sai a taxa do Asaas e,
            no 1º mês do Forge, vale o preço de lançamento.
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-white/[0.06] pt-5">
        <button type="button" onClick={save} disabled={pending} className={buttonClass("primary", "md")}>
          {pending ? "Salvando…" : "Salvar custos"}
        </button>
        {msg && (
          <p role={msg.ok ? "status" : "alert"} className={cn("text-[0.875rem]", msg.ok ? "text-signal" : "text-danger")}>
            {msg.text}
          </p>
        )}
        <p className="ml-auto text-[0.75rem] text-ink-400">
          {costs.payers_31d === 1 ? "1 cliente pagou" : `${costs.payers_31d} clientes pagaram`} nos últimos 31 dias
          {costs.updated_by ? ` · alterado por ${costs.updated_by}` : ""}
        </p>
      </div>
    </section>
  );
}
