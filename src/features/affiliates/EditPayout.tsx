"use client";

import { maskCode } from "@/lib/utils/masks";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { sendReauthCodeAction, verifyReauthCodeAction } from "@/auth/reauth-actions";
import { AffiliateForm } from "./AffiliateForm";
import type { SocialNetwork } from "./config";

/** Alterar dados de pagamento: código no e-mail da conta antes de liberar o formulário. */
export function EditPayout({ defaults }: { defaults: { name: string; phone: string; email: string; network: SocialNetwork; social: string } }) {
  const [step, setStep] = useState<"idle" | "code" | "form" | "done">("idle");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (step === "done") return <p className="text-[0.875rem] text-signal">Dados atualizados.</p>;
  if (step === "form") return <AffiliateForm mode="edit" defaults={defaults} onDone={() => setStep("done")} />;

  return (
    <div className="grid gap-3">
      <p className="text-[0.8125rem] leading-relaxed text-ink-400">
        Por segurança, para trocar nome, chave PIX ou contatos enviamos um código ao e-mail da sua conta. A troca fica registrada.
      </p>
      {step === "idle" ? (
        <Button
          variant="secondary"
          size="sm"
          disabled={pending}
          className="justify-self-start"
          onClick={() =>
            start(async () => {
              const res = await sendReauthCodeAction();
              if (res.ok) setStep("code");
              else setError(res.error);
            })
          }
        >
          {pending ? "Enviando…" : "Alterar dados de pagamento"}
        </Button>
      ) : (
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const res = await verifyReauthCodeAction(code);
              if (res.ok) setStep("form");
              else setError(res.error);
            });
          }}
        >
          <label className="grid gap-1.5 text-[0.8125rem] text-ink-300">
            Código enviado ao seu e-mail
            <input
              value={code}
              onChange={(e) => setCode(maskCode(e.target.value))}
              inputMode="numeric"
              autoComplete="one-time-code"
              className="well-3d h-11 w-44 rounded-xl px-3.5 font-mono text-[1.0625rem] tracking-[0.2em] text-ink-50 outline-none"
            />
          </label>
          <Button type="submit" size="sm" disabled={pending} className="h-11">
            Confirmar
          </Button>
        </form>
      )}
      {error && (
        <p role="alert" className="text-[0.8125rem] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
