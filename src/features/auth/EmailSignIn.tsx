"use client";

import { useActionState, useEffect, useState } from "react";
import { emailSignIn } from "@/auth/actions";
import { buttonClass } from "@/components/ui/Button";
import { SlideArrow } from "@/components/ui/PixelArrow";
import { cn } from "@/lib/utils/cn";
import { maskEmail } from "@/lib/utils/masks";
import { Turnstile } from "./Turnstile";

/**
 * Quantos números tem o código do e-mail. Tem que bater com Supabase → Authentication → Sign In / Providers →
 * Email → "Email OTP Length" (o projeto envia 8). O campo aceita de 6 a 10, então mudar lá não trava ninguém.
 */
export const EMAIL_CODE_LENGTH = 8;

const rise = (ms: number) => ({ "--rise-delay": `${ms}ms` }) as React.CSSProperties;

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A11.5 11.5 0 0 0 12 0 12 12 0 0 0 1.3 6.6l4 3.1c.9-2.8 3.6-4.9 6.7-4.9Z" />
    </svg>
  );
}

/** Trilho das duas etapas (e-mail → código), com a linha que enche. */
function Steps({ step }: { step: 1 | 2 }) {
  const dot = (n: 1 | 2, label: string) => (
    <li className={cn("flex items-center gap-2 transition-colors", step >= n ? "text-ink-100" : "text-ink-400")}>
      <span
        className={cn(
          "grid size-6 place-items-center rounded-full border font-mono text-[0.6875rem] transition-colors",
          step > n ? "border-signal bg-signal text-void" : step === n ? "border-signal/70 text-signal shadow-[0_0_16px_-2px_rgb(45_255_133/0.6)]" : "border-white/15",
        )}
      >
        {step > n ? "✓" : n}
      </span>
      {label}
    </li>
  );
  return (
    <ol aria-label={`Etapa ${step} de 2`} className="flex items-center gap-3 font-mono text-[0.6875rem] tracking-[0.14em] uppercase">
      {dot(1, "E-mail")}
      <li aria-hidden="true" className="relative h-px flex-1 overflow-hidden bg-white/10">
        <span className="absolute inset-y-0 left-0 bg-gradient-to-r from-signal/40 to-signal transition-[width] duration-700 ease-out" style={{ width: step === 2 ? "100%" : "38%" }} />
      </li>
      {dot(2, "Código")}
    </ol>
  );
}

/** Caixas do código: um campo de verdade por cima (colar, preencher do e-mail e leitores de tela funcionam). */
function CodeBoxes() {
  const [value, setValue] = useState("");
  const [focus, setFocus] = useState(true);
  const len = Math.max(EMAIL_CODE_LENGTH, value.length);
  return (
    <div className="relative">
      <div aria-hidden="true" className="grid gap-2 sm:gap-2.5" style={{ gridTemplateColumns: `repeat(${len}, minmax(0, 1fr))` }}>
        {Array.from({ length: len }, (_, i) => {
          const active = focus && i === Math.min(value.length, len - 1) && value.length < len;
          return (
            <span
              key={i}
              className={cn(
                "relative grid h-14 place-items-center rounded-2xl border bg-void/70 font-mono text-[1.375rem] font-semibold text-ink-50 transition-[border-color,box-shadow,transform] duration-200 sm:h-16",
                value[i] ? "border-white/25" : "border-white/10",
                active && "border-signal/80 shadow-[0_0_0_4px_rgb(45_255_133/0.12),0_0_24px_-6px_rgb(45_255_133/0.6)]",
                value[i] && "scale-[1.02]",
              )}
            >
              {value[i] ?? ""}
              {active && <span className="caret-blink absolute h-6 w-px bg-signal" />}
            </span>
          );
        })}
      </div>
      <input
        id="codigo"
        name="code"
        value={value}
        onChange={(e) => setValue(e.target.value.replace(/\D/g, "").slice(0, 10))}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        maxLength={10}
        required
        autoFocus
        aria-label="Código recebido por e-mail"
        className="absolute inset-0 h-full w-full cursor-text bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent"
      />
    </div>
  );
}

/** Contagem para reenviar (o Supabase limita um envio por minuto para o mesmo e-mail). */
function useCountdown(seconds: number) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const t = setInterval(() => setLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);
  return left;
}

function CodeStep({ email, pending, onRestart }: { email: string; pending: boolean; onRestart: (email: string) => void }) {
  const left = useCountdown(60);
  return (
    <div className="grid gap-5 lg:short:gap-4 lg:shorter:gap-3">
      <input type="hidden" name="email" value={email} />
      <div className="rise-in grid gap-2" style={rise(80)}>
        <div className="flex items-baseline justify-between">
          <span className="text-[0.8125rem] text-ink-300">Código de {EMAIL_CODE_LENGTH} números</span>
          <span className="font-mono text-[0.6875rem] text-ink-400">vale por alguns minutos</span>
        </div>
        <CodeBoxes />
      </div>
      <button type="submit" name="intent" value="verify" disabled={pending} className={cn(buttonClass("primary", "lg"), "rise-in w-full justify-center")} style={rise(160)}>
        <span>{pending ? "Conferindo…" : "Entrar"}</span>
        {!pending && <SlideArrow />}
      </button>
      <div className="rise-in flex flex-wrap items-center justify-between gap-3 text-[0.8125rem]" style={rise(220)}>
        <button type="button" disabled={left > 0} onClick={() => onRestart(email)} className="text-ink-300 transition-colors hover:text-ink-50 disabled:cursor-default disabled:text-ink-400">
          {left > 0 ? `Reenviar em 0:${String(left).padStart(2, "0")}` : "Reenviar código"}
        </button>
        <button type="button" onClick={() => onRestart("")} className="text-ink-300 transition-colors hover:text-ink-50">
          Usar outro e-mail
        </button>
      </div>
      <p className="rise-in text-[0.75rem] leading-relaxed text-ink-400" style={rise(260)}>
        Não chegou? Veja a caixa de spam ou promoções. O remetente é a FORGE.
      </p>
    </div>
  );
}

function EmailStep({
  email,
  pending,
  googleHref,
  siteKey,
  resetSignal,
}: {
  email?: string;
  pending: boolean;
  googleHref: string;
  siteKey: string | null;
  resetSignal: unknown;
}) {
  const [token, setToken] = useState<string | null>(null);
  return (
    <div className="grid gap-5 lg:short:gap-4 lg:shorter:gap-3">
      {/* link comum (sem prefetch): a rota inicia o fluxo OAuth e sai do site */}
      <a
        href={googleHref}
        className="rise-in group flex h-12 w-full lg:shorter:h-11 items-center justify-center gap-3 rounded-2xl bg-ink-50 text-[0.9375rem] font-medium text-void shadow-[inset_0_-2px_0_rgb(0_0_0/0.12),0_10px_30px_-12px_rgb(255_255_255/0.35)] transition-[transform,background-color] hover:-translate-y-px hover:bg-white"
        style={rise(80)}
      >
        <GoogleIcon />
        Continuar com Google
      </a>
      <div aria-hidden="true" className="rise-in flex items-center gap-4 font-mono text-[0.625rem] tracking-[0.2em] text-ink-400 uppercase" style={rise(120)}>
        <span className="h-px flex-1 bg-gradient-to-r from-transparent to-white/12" />
        ou com e-mail
        <span className="h-px flex-1 bg-gradient-to-l from-transparent to-white/12" />
      </div>
      <div className="rise-in grid gap-2" style={rise(160)}>
        <div className="flex items-baseline justify-between">
          <label htmlFor="email" className="text-[0.8125rem] text-ink-300">
            E-mail
          </label>
          <span className="font-mono text-[0.6875rem] text-ink-400">sem senha</span>
        </div>
        <div className="field-sweep flex items-center gap-1 rounded-2xl border border-white/12 bg-void/70 p-1.5 transition-colors focus-within:border-white/20">
          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-b from-signal/25 to-signal/5 text-signal ring-1 ring-signal/30">
            <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
              <path d="m4.5 7 7.5 6 7.5-6" />
            </svg>
          </span>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            onInput={(e) => (e.currentTarget.value = maskEmail(e.currentTarget.value))}
            required
            maxLength={254}
            defaultValue={email}
            autoFocus={Boolean(email)}
            placeholder="voce@exemplo.com"
            className="h-10 min-w-0 flex-1 bg-transparent px-2.5 text-[0.9375rem] text-ink-50 outline-none placeholder:text-ink-600"
          />
        </div>
      </div>
      {siteKey && (
        <div className="rise-in grid gap-2" style={rise(200)}>
          <span className="text-[0.75rem] text-ink-400 lg:shorter:sr-only">Verificação rápida contra robôs (Cloudflare)</span>
          <div className="overflow-hidden rounded-2xl">
            <Turnstile siteKey={siteKey} onToken={setToken} resetSignal={resetSignal} />
          </div>
        </div>
      )}
      <button
        type="submit"
        name="intent"
        value="send"
        disabled={pending || (Boolean(siteKey) && !token)}
        className={cn(buttonClass("primary", "lg"), "rise-in w-full justify-center lg:shorter:h-12")}
        style={rise(240)}
      >
        <span>{pending ? "Enviando o código…" : "Receber código por e-mail"}</span>
        {!pending && <SlideArrow />}
      </button>
    </div>
  );
}

/** Login sem senha: Google ou e-mail → código de uso único, em duas etapas. */
export function EmailSignIn(props: { next: string; greeting: string; googleHref: string; turnstileSiteKey: string | null; notice: string | null; error: string | null; reason: string | null }) {
  // trocar de e-mail (ou reenviar) = remontar o formulário com estado limpo
  const [attempt, setAttempt] = useState(0);
  const [prefill, setPrefill] = useState("");
  return (
    <EmailForm
      key={attempt}
      {...props}
      prefill={prefill}
      onRestart={(email) => {
        setPrefill(email);
        setAttempt((n) => n + 1);
      }}
    />
  );
}

function EmailForm({
  next,
  greeting,
  googleHref,
  turnstileSiteKey,
  notice,
  error,
  reason,
  prefill,
  onRestart,
}: {
  next: string;
  greeting: string;
  googleHref: string;
  turnstileSiteKey: string | null;
  notice: string | null;
  error: string | null;
  reason: string | null;
  prefill: string;
  onRestart: (email: string) => void;
}) {
  const [state, action, pending] = useActionState(emailSignIn, prefill ? { email: prefill } : {});
  const sent = Boolean(state.sent && state.email);

  return (
    <form action={action} className="grid gap-7 lg:short:gap-4">
      <input type="hidden" name="next" value={next} />
      {/* tela muito baixa: o trilho das etapas sai para o formulário caber sem rolar */}
      <div className="rise-in lg:shorter:hidden" style={rise(0)}>
        <Steps step={sent ? 2 : 1} />
      </div>
      <header className="grid gap-3 lg:shorter:gap-2">
        <h1 className="rise-in font-headline text-[clamp(2.4rem,5vw,3.4rem)] text-ink-50 lg:shorter:text-[2.6rem]" style={rise(40)}>
          {sent ? (
            <>
              Confira seu <span className="whitespace-nowrap text-gradient-signal">e-mail.</span>
            </>
          ) : (
            <>
              {greeting}
              <span className="text-signal">.</span>
            </>
          )}
        </h1>
        <p className="rise-in max-w-sm text-[0.9375rem] leading-relaxed text-pretty text-ink-300" style={rise(70)}>
          {sent ? (
            <>
              Enviamos um código para <strong className="font-medium text-ink-50">{state.email}</strong>. Digite abaixo para entrar.
            </>
          ) : (
            "Entre para continuar construindo. Sem senha: use o Google ou receba um código no e-mail. Primeira vez? A conta nasce no primeiro acesso."
          )}
        </p>
      </header>

      {!sent && notice && (
        <p role="status" className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-[0.8125rem] leading-relaxed text-ink-200">
          {notice}
        </p>
      )}
      {!sent && error && (
        <p role="alert" className="rounded-2xl border border-danger/40 bg-danger/[0.07] px-4 py-3 text-[0.8125rem] text-ink-100">
          {error}
          {reason && <span className="mt-1 block font-mono text-[0.6875rem] text-[#ff8f8f]">Código: {reason}</span>}
        </p>
      )}

      {sent ? (
        <CodeStep email={state.email!} pending={pending} onRestart={onRestart} />
      ) : (
        <EmailStep email={state.email} pending={pending} googleHref={googleHref} siteKey={turnstileSiteKey} resetSignal={state} />
      )}

      <p role="alert" className={cn("-mt-3 min-h-5 text-[0.8125rem] text-[#ff8f8f]", !state.error && "invisible")}>
        {state.error}
      </p>
    </form>
  );
}
