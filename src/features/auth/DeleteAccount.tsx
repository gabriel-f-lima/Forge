"use client";

import { maskCode } from "@/lib/utils/masks";
import { useActionState } from "react";
import { deleteAccount } from "@/auth/actions";

const field =
  "h-11 w-full rounded-xl border border-white/12 bg-void/60 px-4 text-[0.9375rem] text-ink-50 outline-none transition-colors placeholder:text-ink-500 focus:border-danger";
const danger =
  "inline-flex h-11 items-center justify-center rounded-full border border-danger/50 px-5 text-sm text-danger transition-colors hover:bg-danger/10 disabled:opacity-50";

/** Exclusão da conta (com 15 dias de carência), confirmada por código enviado ao e-mail. */
export function DeleteAccount({ email }: { email: string }) {
  const [state, action, pending] = useActionState(deleteAccount, {});

  return (
    <form action={action} className="grid gap-3">
      {state.sent ? (
        <>
          <p className="text-sm leading-relaxed text-ink-300">
            Enviamos um código para <strong className="font-medium text-ink-50">{email}</strong>. Ao confirmar, sua conta é
            desativada agora e excluída de forma definitiva em 15 dias.
          </p>
          <label htmlFor="codigo-exclusao" className="label-sys mt-2 text-[0.625rem] text-ink-400">
            Código
          </label>
          <input
            id="codigo-exclusao"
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
          <label htmlFor="confirmacao" className="label-sys mt-2 text-[0.625rem] text-ink-400">
            Digite EXCLUIR para confirmar
          </label>
          <input id="confirmacao" name="confirmation" required autoComplete="off" className={field} />
          <div className="mt-1 flex flex-wrap items-center gap-4">
            <button type="submit" name="intent" value="confirm" disabled={pending} className={danger}>
              {pending ? "Excluindo…" : "Excluir minha conta"}
            </button>
            <button type="submit" name="intent" value="send" formNoValidate disabled={pending} className="text-[0.8125rem] text-ink-300 hover:text-ink-50">
              Reenviar código
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm leading-relaxed text-ink-400">
            Sua conta fica desativada por 15 dias e depois é excluída com todos os seus dados. Se você entrar de novo nesse
            período, a exclusão é cancelada. Para confirmar, enviaremos um código ao seu e-mail.
          </p>
          <button type="submit" name="intent" value="send" disabled={pending} className={`${danger} justify-self-start`}>
            {pending ? "Enviando…" : "Excluir conta"}
          </button>
        </>
      )}
      <p role="alert" className="min-h-5 text-[0.8125rem] text-danger">
        {state.error}
      </p>
    </form>
  );
}
