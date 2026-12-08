"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { buttonClass } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { setAffiliateMinRateAction } from "./rate-actions";

type Rate = 40 | 50 | null;

interface Props {
  affiliateId: string;
  name: string;
  /** porcentagem combinada hoje (null = escada normal) */
  minRate: number | null;
  /** porcentagem que vale hoje (maior entre combinada e escada) */
  rate: number;
}

const OPTIONS: { value: Rate; label: string }[] = [
  { value: null, label: "Escada normal" },
  { value: 40, label: "40%" },
  { value: 50, label: "50%" },
];
const describe = (r: Rate) => (r === null ? "a escada normal (30% → 40% → 50%)" : `${r}% combinado`);

/** Porcentagem combinada com o afiliado: escolhe, confirma e salva (fica no histórico). */
export function RateControl({ affiliateId, name, minRate, rate }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [choice, setChoice] = useState<Rate | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const current: Rate = minRate === 40 || minRate === 50 ? minRate : null;

  const save = (value: Rate) =>
    start(async () => {
      setError(null);
      const res = await setAffiliateMinRateAction(affiliateId, value);
      setChoice(undefined);
      if (res.ok) router.refresh();
      else setError(res.error);
    });

  return (
    <div className="grid gap-3 text-[0.8125rem] leading-relaxed">
      <p className="text-ink-300">
        Hoje vale <strong className="text-ink-50">{rate}%</strong>
        {current !== null ? ` (${current}% combinado)` : " pela escada"}. Fica sempre a maior entre a combinada e a da escada.
      </p>
      <div role="group" aria-label="Porcentagem combinada" className="flex flex-wrap gap-2">
        {OPTIONS.map((o) => (
          <Chip key={o.label} on={(choice === undefined ? current : choice) === o.value} disabled={pending} onClick={() => setChoice(o.value === current ? undefined : o.value)}>
            {o.label}
          </Chip>
        ))}
      </div>
      {choice !== undefined && (
        <div role="alertdialog" aria-label="Confirmar porcentagem" className="grid gap-3 rounded-2xl border border-signal/40 bg-signal/[0.07] p-3.5 text-ink-100">
          <span>
            Trocar {name} para <strong className="text-ink-50">{describe(choice)}</strong>? Vale para os próximos pagamentos; comissões já geradas não mudam.
          </span>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={pending} onClick={() => save(choice)} className={buttonClass("primary", "sm")}>
              {pending ? "Salvando…" : "Confirmar"}
            </button>
            <button type="button" disabled={pending} onClick={() => setChoice(undefined)} className={buttonClass("secondary", "sm")}>
              Cancelar
            </button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
