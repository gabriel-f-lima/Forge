"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { buttonClass } from "@/components/ui/Button";
import { brl } from "@/features/affiliates/config";
import { markPayoutAction, unmarkPayoutAction } from "./payout-actions";

interface Props {
  affiliateId: string;
  name: string;
  period: string;
  periodLabel: string;
  dueCents: number;
  payout: { id: string; amount_cents: number; paid_at: string } | null;
  /** Motivo para não pagar agora (ainda não venceu, nada a pagar, afiliado barrado). */
  blocked: string | null;
}

const when = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });

/** A única ação do painel: pago / não pago, sempre com confirmação. */
export function PayoutButton({ affiliateId, name, period, periodLabel, dueCents, payout, blocked }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const act = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      setError(null);
      const res = await fn();
      setConfirming(false);
      if (res.ok) router.refresh();
      else setError(res.error ?? "Tente de novo.");
    });

  return (
    <div className="grid gap-2">
      {payout ? (
        <>
          <p className="flex items-center gap-2 rounded-xl bg-signal/12 px-3 py-2 text-[0.875rem] font-medium text-signal">
            <span aria-hidden="true">✓</span>
            Pago · {brl(payout.amount_cents)} · {when.format(new Date(payout.paid_at))}
          </p>
          {!confirming ? (
            <button type="button" onClick={() => setConfirming(true)} className="justify-self-start text-[0.75rem] text-ink-400 underline underline-offset-2 hover:text-danger">
              Marcar como não pago
            </button>
          ) : (
            <div role="alertdialog" aria-label="Desfazer pagamento" className="grid gap-3 rounded-2xl border border-danger/40 bg-danger/[0.07] p-3.5 text-[0.8125rem] leading-relaxed text-ink-100">
              Desfazer o pago de {name} ({periodLabel})? Use só se marcou por engano.
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={pending} onClick={() => act(() => unmarkPayoutAction(payout.id))} className={buttonClass("danger", "sm")}>
                  {pending ? "Desfazendo…" : "Desfazer"}
                </button>
                <button type="button" disabled={pending} onClick={() => setConfirming(false)} className={buttonClass("secondary", "sm")}>
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </>
      ) : blocked ? (
        <p className="rounded-xl bg-white/[0.04] px-3 py-2 text-[0.8125rem] leading-relaxed text-ink-300">{blocked}</p>
      ) : !confirming ? (
        <button type="button" onClick={() => setConfirming(true)} className={buttonClass("primary", "md", "w-full justify-center")}>
          Marcar como pago
        </button>
      ) : (
        <div role="alertdialog" aria-label="Confirmar pagamento" className="grid gap-3 rounded-2xl border border-signal/40 bg-signal/[0.07] p-3.5 text-[0.8125rem] leading-relaxed text-ink-100">
          <span>
            Confirma que enviou <strong className="text-ink-50">{brl(dueCents)}</strong> por PIX para {name}, referente ao repasse de {periodLabel}?
          </span>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={pending} onClick={() => act(() => markPayoutAction(affiliateId, period, dueCents))} className={buttonClass("primary", "sm")}>
              {pending ? "Salvando…" : "Sim, já paguei"}
            </button>
            <button type="button" disabled={pending} onClick={() => setConfirming(false)} className={buttonClass("secondary", "sm")}>
              Cancelar
            </button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="text-[0.8125rem] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
