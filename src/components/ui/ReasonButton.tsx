"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useId } from "react";
import { cn } from "@/lib/utils/cn";

/**
 * Botão que, quando travado, diz o motivo logo abaixo ("Falta: e-mail") e liga
 * esse texto ao botão para leitores de tela. Sem motivo, é um botão comum.
 */
export function ReasonButton({
  reason,
  children,
  className,
  wrapperClassName,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { reason?: string | null; children: ReactNode; wrapperClassName?: string }) {
  const id = useId();
  const blocked = Boolean(reason);
  return (
    <div className={cn("grid gap-1.5", wrapperClassName)}>
      <button {...rest} disabled={blocked || disabled} aria-describedby={blocked ? id : rest["aria-describedby"]} className={className}>
        {children}
      </button>
      {blocked && (
        <p id={id} className="text-[0.75rem] leading-snug text-ink-300">
          {reason}
        </p>
      )}
    </div>
  );
}
