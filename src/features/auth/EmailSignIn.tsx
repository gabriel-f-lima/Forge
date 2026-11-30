"use client";

import { maskCode, maskEmail } from "@/lib/utils/masks";
import { useActionState, useState } from "react";
import { emailSignIn } from "@/auth/actions";
import { Button } from "@/components/ui/Button";

const field =
  "h-12 w-full border border-ink-600 bg-void px-4 text-[0.9375rem] text-ink-50 outline-none transition-colors placeholder:text-ink-500 focus:border-signal";

/** Login sem senha: e-mail → código de uso único. */
export function EmailSignIn({ next }: { next: string }) {
  // trocar de e-mail = remontar o formulário com estado limpo
  const [attempt, setAttempt] = useState(0);
  return <EmailForm key={attempt} next={next} onRestart={() => setAttempt((n) => n + 1)} />;
}

function EmailForm({ next, onRestart }: { next: string; onRestart: () => void }) {
  const [state, action, pending] = useActionState(emailSignIn, {});

  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="next" value={next} />

      {state.sent ? (
        <>
          <input type="hidden" name="email" value={state.email} />
          <p className="text-sm leading-relaxed text-ink-300">
            Enviamos um código para <strong className="font-medium text-ink-50">{state.email}</strong>. Ele vale por alguns
            minutos.
          </p>
          <label htmlFor="codigo" className="label-sys mt-2 text-[0.625rem] text-ink-400">
            Código
          </label>
          <input
            id="codigo"
            name="code"
            onInput={(e) => (e.currentTarget.value = maskCode(e.currentTarget.value))}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]*"
            maxLength={12}
            required
            autoFocus
            className={`${field} font-mono tracking-[0.3em]`}
          />
          <Button type="submit" name="intent" value="verify" disabled={pending} className="mt-1 w-full">
            {pending ? "Conferindo…" : "Entrar"}
          </Button>
          <div className="flex items-center justify-between gap-4 text-[0.8125rem]">
            <button type="submit" name="intent" value="send" formNoValidate disabled={pending} className="text-ink-300 hover:text-ink-50">
              Reenviar código
            </button>
            <button type="button" onClick={onRestart} className="text-ink-300 hover:text-ink-50">
              Usar outro e-mail
            </button>
          </div>
        </>
      ) : (
        <>
          <label htmlFor="email" className="label-sys text-[0.625rem] text-ink-400">
            E-mail
          </label>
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
            defaultValue={state.email}
            placeholder="voce@exemplo.com"
            className={field}
          />
          <Button type="submit" name="intent" value="send" variant="secondary" disabled={pending} className="mt-1 w-full">
            {pending ? "Enviando…" : "Receber código por e-mail"}
          </Button>
        </>
      )}

      <p role="alert" className="min-h-5 text-[0.8125rem] text-danger">
        {state.error}
      </p>
    </form>
  );
}
