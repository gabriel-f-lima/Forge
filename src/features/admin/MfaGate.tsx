"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { sendReauthCodeAction, verifyReauthCodeAction } from "@/auth/reauth-actions";
import { AreaIcon } from "@/components/ui/AreaIcon";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/features/affiliates/CopyButton";
import { cn } from "@/lib/utils/cn";
import type { AdminGate } from "./mfa";
import { startEnrollAction, verifyMfaAction } from "./mfa-actions";

/**
 * Código do app em 6 casas. Um campo de verdade (invisível) fica por cima das casas:
 * colar, preencher pelo teclado do celular e leitores de tela funcionam como num campo comum.
 */
function OtpField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="text-[0.8125rem] text-ink-300">
        {label}
      </label>
      <div className="relative w-full max-w-[21rem]">
        <input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          maxLength={6}
          spellCheck={false}
          className="absolute inset-0 z-10 size-full cursor-text text-base opacity-0"
        />
        <div aria-hidden="true" className="grid grid-cols-6 gap-1.5 sm:gap-2">
          {Array.from({ length: 6 }, (_, i) => {
            const active = focused && (i === value.length || (value.length === 6 && i === 5));
            return (
              <span
                key={i}
                className={cn(
                  "well-3d grid h-14 place-items-center rounded-xl font-mono text-[1.5rem] text-ink-50 sm:h-16",
                  active && "border-signal/60 shadow-[inset_0_2px_4px_rgb(0_0_0/0.7),0_0_0_3px_rgb(45_255_133/0.14)]",
                  value[i] && "text-signal",
                )}
              >
                {value[i] ?? (active ? <i className="block h-6 w-0.5 animate-pulse rounded-full bg-signal" /> : <i className="block size-1.5 rounded-full bg-white/15" />)}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function CodeForm({ label, onSubmit, pending, otp }: { label: string; onSubmit: (code: string) => void; pending: boolean; otp: boolean }) {
  const [code, setCode] = useState("");
  const id = useId();
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(code);
      }}
    >
      {otp ? (
        <OtpField label={label} value={code} onChange={setCode} />
      ) : (
        <div className="grid gap-2">
          <label htmlFor={id} className="text-[0.8125rem] text-ink-300">
            {label}
          </label>
          <input
            id={id}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 10))}
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            className="well-3d h-14 w-full max-w-[21rem] rounded-xl px-4 font-mono text-[1.375rem] tracking-[0.3em] text-ink-50 outline-none"
          />
        </div>
      )}
      <Button type="submit" arrow disabled={pending || code.length < 6} className="w-full justify-center sm:w-auto sm:justify-self-start">
        {pending ? "Conferindo…" : "Confirmar"}
      </Button>
    </form>
  );
}

const STEPS = ["Confirmar o e\u2011mail", "Escanear o QR code", "Digitar o código"] as const;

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
  const enrolling = gate.state !== "verify";
  const current = step === "email" || step === "emailCode" ? 0 : step === "qrStart" ? 1 : 2;

  return (
    <section aria-labelledby="mfa" className="card-3d mt-10 grid max-w-4xl overflow-hidden rounded-[28px] md:grid-cols-[minmax(0,1fr)_17rem]">
      <div className="min-w-0 p-5 sm:p-7 md:p-8">
        <div className="flex items-center gap-4">
          <span className="tile-3d size-12 shrink-0 rounded-2xl">
            <AreaIcon name="admin" size={22} />
          </span>
          <div className="min-w-0">
            <h2 id="mfa" className="text-[1.375rem] leading-tight font-semibold tracking-tight text-ink-50 sm:text-[1.5rem]">
              Verificação em duas etapas
            </h2>
            <p className="mt-1 text-[0.875rem] text-ink-400">{enrolling ? "Primeiro acesso: ligar um app autenticador à sua conta" : "Acesso de administrador"}</p>
          </div>
        </div>

        {enrolling && (
          <ol aria-label="Etapas" className="mt-7 grid grid-cols-3 gap-2">
            {STEPS.map((s, i) => {
              const done = i < current || (i === 0 && gate.state === "enroll" && gate.recentLogin);
              return (
                <li key={s} aria-current={i === current ? "step" : undefined} className="grid min-w-0 gap-2">
                  <span className={cn("block h-1.5 rounded-full", done ? "bg-signal" : i === current ? "bg-signal/45" : "bg-white/[0.08]")} />
                  <span className={cn("text-[0.75rem] leading-snug sm:text-[0.8125rem]", i === current ? "text-ink-50" : done ? "text-ink-300" : "text-ink-500")}>
                    {done && <span aria-hidden="true" className="text-signal">✓ </span>}
                    {s}
                  </span>
                </li>
              );
            })}
          </ol>
        )}

        <div className="mt-7">
          {gate.state === "verify" ? (
            <div className="grid gap-6">
              <p className="max-w-lg text-[0.9375rem] leading-relaxed text-ink-300">
                Abra o app autenticador no celular e digite o código da FORGE. O acesso de administrador vale por 12 horas; depois o código é
                pedido de novo.
              </p>
              <CodeForm otp label="Código do app (6 números)" onSubmit={verify} pending={pending} />
            </div>
          ) : step === "email" || step === "emailCode" ? (
            <div className="grid gap-6">
              <p className="max-w-lg text-[0.9375rem] leading-relaxed text-ink-300">
                Vamos ligar um app autenticador (Google Authenticator, Microsoft Authenticator, 1Password ou outro) à sua conta. Para começar,
                confirme que é você com o código enviado ao seu e-mail.
              </p>
              {step === "email" ? (
                <Button arrow className="w-full justify-center sm:w-auto sm:justify-self-start" disabled={pending} onClick={() => run(sendReauthCodeAction, () => setStep("emailCode"))}>
                  {pending ? "Enviando…" : "Enviar código ao e-mail"}
                </Button>
              ) : (
                <CodeForm otp={false} label="Código do e-mail" pending={pending} onSubmit={(code) => run(() => verifyReauthCodeAction(code), () => setStep("qrStart"))} />
              )}
            </div>
          ) : step === "qrStart" ? (
            <div className="grid gap-6">
              <p className="max-w-lg text-[0.9375rem] leading-relaxed text-ink-300">
                Tenha o app autenticador aberto no celular. Ao continuar, aparece um QR code para escanear.
              </p>
              <Button
                arrow
                className="w-full justify-center sm:w-auto sm:justify-self-start"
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
              <div className="grid gap-7">
                <div className="grid gap-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start">
                  {qr.qr && (
                    <div className="justify-self-start rounded-[20px] bg-white p-3 shadow-[0_0_0_1px_rgb(45_255_133/0.3),0_18px_40px_-18px_rgb(45_255_133/0.55)]">
                      {/* eslint-disable-next-line @next/next/no-img-element -- QR em SVG gerado pelo Supabase (data URI) */}
                      <img src={qr.qr} alt="QR code para o app autenticador" width={168} height={168} className="block" />
                    </div>
                  )}
                  <div className="grid min-w-0 gap-3">
                    <ol className="grid gap-2 text-[0.875rem] leading-relaxed text-ink-200">
                      <li className="flex gap-2.5">
                        <span className="step-3d size-6 rounded-full text-[0.75rem]">1</span>
                        No app, toque em adicionar conta e {qr.qr ? "escaneie o código" : "escolha digitar a chave"}.
                      </li>
                      <li className="flex gap-2.5">
                        <span className="step-3d size-6 rounded-full text-[0.75rem]">2</span>
                        Digite abaixo os 6 números que aparecerem.
                      </li>
                    </ol>
                    <div className="well-3d grid gap-2 rounded-2xl p-3.5">
                      <span className="text-[0.75rem] text-ink-400">{qr.qr ? "Sem câmera? Digite esta chave no app:" : "Digite esta chave no app (tipo: baseada em tempo):"}</span>
                      <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                        <code className="min-w-0 font-mono text-[0.9375rem] tracking-[0.12em] break-all text-ink-50">{qr.secret}</code>
                        <CopyButton value={qr.secret} label="Copiar chave" />
                      </div>
                    </div>
                    <p className="inline-flex items-center gap-2 justify-self-start rounded-full bg-warn/12 px-3 py-1 text-[0.75rem] font-medium text-warn">
                      Não compartilhe esta chave nem tire print dela.
                    </p>
                  </div>
                </div>
                <CodeForm otp label="Código do app (6 números)" onSubmit={verify} pending={pending} />
              </div>
            )
          )}
        </div>

        {error && (
          <p role="alert" className="mt-5 flex items-start gap-2.5 rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-[0.875rem] text-ink-50">
            <span aria-hidden="true" className="mt-px text-[#ff8f8f]">
              ✕
            </span>
            {error}
          </p>
        )}
      </div>

      <aside aria-label="Sobre a verificação" className="border-t border-white/[0.06] bg-black/25 p-5 sm:p-7 md:border-t-0 md:border-l">
        <p className="text-[0.8125rem] font-semibold text-ink-100">Por que pedimos isso</p>
        <ul className="mt-4 grid gap-4 text-[0.8125rem] leading-relaxed text-ink-400">
          <li className="flex gap-3">
            <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-signal" />
            Os dados do admin (afiliados, chaves PIX, pagamentos) só abrem com o código do app.
          </li>
          <li className="flex gap-3">
            <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-signal" />
            Cada confirmação vale por 12 horas; depois o código é pedido de novo.
          </li>
          <li className="flex gap-3">
            <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-signal" />
            No máximo 5 tentativas a cada 15 minutos.
          </li>
        </ul>
      </aside>
    </section>
  );
}
