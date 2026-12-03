"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { buttonClass } from "@/components/ui/Button";
import { withdrawAction } from "./actions";
import { Notice } from "./ui";

/** Botão do arrependimento (7 dias). Confirma antes, porque encerra o plano na hora. */
export function Withdraw({ amount, deadline, resume }: { amount: string; deadline: string; resume: boolean }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const pathname = usePathname();
  return (
    <div className="grid gap-3">
      <div>
        <button
          type="button"
          disabled={pending}
          className={buttonClass("danger", "sm")}
          onClick={() => {
            if (!resume && !window.confirm(`Desistir e receber ${amount} de volta? O plano é encerrado agora e sua conta volta ao acesso gratuito.`)) return;
            start(async () => {
              const r = await withdrawAction();
              if (r.ok) {
                router.replace(`${pathname}?desistencia=ok`);
                router.refresh();
              } else setMsg({ ok: false, text: r.error });
            });
          }}
        >
          {pending ? "Pedindo o estorno…" : resume ? "Concluir a desistência" : `Desistir e receber ${amount}`}
        </button>
      </div>
      {!resume && <p className="text-[0.75rem] text-ink-400">Prazo até {deadline}. Sem precisar justificar.</p>}
      {msg && !msg.ok && <Notice tone="error">{msg.text}</Notice>}
    </div>
  );
}
