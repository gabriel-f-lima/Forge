"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { sendReauthCodeAction, verifyReauthCodeAction } from "@/auth/reauth-actions";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/features/affiliates/CopyButton";
import type { AdminGate } from "./mfa";
import { startEnrollAction, verifyMfaAction } from "./mfa-actions";

const input =
  "h-12 w-44 border border-ink-600 bg-void px-3 text-center font-mono text-xl tracking-[0.3em] text-ink-50 outline-none focus:border-signal";

function CodeForm({ label, digits, onSubmit, pending }: { label: string; digits: string; onSubmit: (code: string) => void; pending: boolean }) {
  const [code, setCode] = useState("");
  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(code);
      }}
    >
      <label className="grid gap-1.5 text-[0.8125rem] text-ink-300">
        {label}
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, digits === "6" ? 6 : 10))}
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          aria-label={label}
          className={input}
        />
      </label>
      <Button type="submit" disabled={pending} className="h-12">
        {pending ? "Conferindo…" : "Confirmar"}
      </Button>
    </form>
  );
}

/** Tela do segundo fator: código do app autenticador (ou o cadastro dele, na primeira vez). */
export function MfaGate({ gate }: { gate: Exclude<AdminGate, { state: "ok" }> }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<"email" | "emailCode" | "qrStart" | "qr">(
    gate.state === "enroll" && !gate.recentLogin ? "email" : "qrStart",
  );
  const [qr, setQr] = useState<{ qr: string | null; secret: string } | null>(null);

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, next?: () => void) =>
    start(async () => {
      setError(null);
      const res = await fn();
      if (!res.ok) setError(res.error ?? "Tente de novo.");
      else next?.();
    });
  const verify = (code: string) => run(() => verifyMfaAction(code), () => router.refresh());

  return (
    <section aria-labelledby="mfa" className="mt-10 max-w-xl border border-ink-700 bg-ink-950 p-5 md:p-7">
      <h2 id="mfa" className="font-display text-2xl text-ink-50">
        Verificação em duas etapas
      </h2>

      {gate.state === "verify" ? (
        <div className="mt-4 grid gap-5">
          <p className="text-[0.9375rem] leading-relaxed text-ink-300">
            Abra o app autenticador no celular e digite o código da FORGE. O acesso de administrador vale por 12 horas; depois o
            código é pedido de novo.
          </p>
          <CodeForm label="Código do app (6 números)" digits="6" onSubmit={verify} pending={pending} />
        </div>
      ) : step === "email" || step === "emailCode" ? (
        <div className="mt-4 grid gap-5">
          <p className="text-[0.9375rem] leading-relaxed text-ink-300">
            Primeiro acesso ao painel: vamos ligar um app autenticador (Google Authenticator, Microsoft Authenticator, 1Password ou
            outro) à sua conta. Para começar, confirme que é você com o código enviado ao seu e-mail.
          </p>
          {step === "email" ? (
            <Button className="justify-self-start" disabled={pending} onClick={() => run(sendReauthCodeAction, () => setStep("emailCode"))}>
              {pending ? "Enviando…" : "Enviar código ao e-mail"}
            </Button>
          ) : (
            <CodeForm label="Código do e-mail" digits="10" pending={pending} onSubmit={(code) => run(() => verifyReauthCodeAction(code), () => setStep("qrStart"))} />
          )}
        </div>
      ) : step === "qrStart" ? (
        <div className="mt-4 grid gap-5">
          <p className="text-[0.9375rem] leading-relaxed text-ink-300">
            Tenha o app autenticador aberto no celular. Ao continuar, aparece um QR code para escanear.
          </p>
          <Button
            className="justify-self-start"
            disabled={pending}
            onClick={() =>
              start(async () => {
                setError(null);
                const res = await startEnrollAction();
                if (res.ok) {
                  setQr({ qr: res.qr, secret: res.secret });
                  setStep("qr");
                } else {
                  setError(res.error);
                  if (/e-mail/.test(res.error)) setStep("email");
                }
              })
            }
          >
            {pending ? "Gerando…" : "Mostrar QR code"}
          </Button>
        </div>
      ) : (
        qr && (
          <div className="mt-4 grid gap-5">
            <ol className="grid gap-1 text-[0.875rem] leading-relaxed text-ink-300">
              <li>1. No app, toque em adicionar conta e {qr.qr ? "escaneie o código" : "escolha digitar a chave"}.</li>
              <li>2. Digite abaixo os 6 números que aparecerem.</li>
            </ol>
            <div className="flex flex-wrap items-start gap-5">
              {qr.qr && (
                // eslint-disable-next-line @next/next/no-img-element -- QR em SVG gerado pelo Supabase (data URI)
                <img src={qr.qr} alt="QR code para o app autenticador" width={176} height={176} className="bg-white p-2" />
              )}
              <div className="grid min-w-0 gap-2 text-[0.8125rem] text-ink-400">
                <span>{qr.qr ? "Sem câmera? Digite esta chave no app:" : "Digite esta chave no app (tipo: baseada em tempo):"}</span>
                <code className="break-all font-mono text-[0.875rem] text-ink-100">{qr.secret}</code>
                <CopyButton value={qr.secret} label="Copiar chave" className="justify-self-start" />
                <span className="text-warn">Não compartilhe esta chave nem tire print dela.</span>
              </div>
            </div>
            <CodeForm label="Código do app (6 números)" digits="6" onSubmit={verify} pending={pending} />
          </div>
        )
      )}

      {error && (
        <p role="alert" className="mt-4 border border-danger/50 bg-danger/10 px-3 py-2 text-[0.875rem] text-ink-50">
          {error}
        </p>
      )}
    </section>
  );
}
