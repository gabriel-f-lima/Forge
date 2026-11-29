"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { brl } from "@/features/affiliates/config";
import { cn } from "@/lib/utils/cn";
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

  const base = "h-10 border px-4 text-[0.8125rem] font-medium transition-colors disabled:opacity-50";
  return (
    <div className="grid gap-2">
      {payout ? (
        <>
          <p className="flex items-center gap-2 text-[0.875rem] text-signal">
            <i aria-hidden="true" className="block size-2 bg-signal" />
            Pago · {brl(payout.amount_cents)} · {when.format(new Date(payout.paid_at))}
          </p>
          {!confirming ? (
            <button type="button" onClick={() => setConfirming(true)} className="justify-self-start text-[0.75rem] text-ink-400 underline underline-offset-2 hover:text-danger">
              Marcar como não pago
            </button>
          ) : (
            <div role="alertdialog" aria-label="Desfazer pagamento" className="grid gap-2 border border-danger/50 bg-danger/5 p-3 text-[0.8125rem] text-ink-100">
              Desfazer o pago de {name} ({periodLabel})? Use só se marcou por engano.
              <div className="flex gap-2">
                <button type="button" disabled={pending} onClick={() => act(() => unmarkPayoutAction(payout.id))} className={cn(base, "border-danger text-danger hover:bg-danger/10")}>
                  {pending ? "Desfazendo…" : "Desfazer"}
                </button>
                <button type="button" disabled={pending} onClick={() => setConfirming(false)} className={cn(base, "border-ink-600 text-ink-200")}>
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </>
      ) : blocked ? (
        <p className="text-[0.8125rem] text-ink-500">{blocked}</p>
      ) : !confirming ? (
        <button type="button" onClick={() => setConfirming(true)} className={cn(base, "justify-self-start border-signal bg-signal text-void hover:bg-signal-bright")}>
          Marcar como pago
        </button>
      ) : (
        <div role="alertdialog" aria-label="Confirmar pagamento" className="grid gap-2 border border-signal/50 bg-signal-ghost/40 p-3 text-[0.8125rem] text-ink-100">
          Confirma que enviou <strong className="text-ink-50">{brl(dueCents)}</strong> por PIX para {name}, referente ao repasse de {periodLabel}?
          <div className="flex gap-2">
            <button type="button" disabled={pending} onClick={() => act(() => markPayoutAction(affiliateId, period, dueCents))} className={cn(base, "border-signal bg-signal text-void")}>
              {pending ? "Salvando…" : "Sim, já paguei"}
            </button>
            <button type="button" disabled={pending} onClick={() => setConfirming(false)} className={cn(base, "border-ink-600 text-ink-200")}>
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
