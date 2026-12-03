"use client";

import { useState, useTransition } from "react";
import { adminReplyAction } from "@/features/settings/actions";

/** Resposta do admin a um pedido de suporte (a pessoa vê em Configurações → Suporte). */
export function SupportReply({ id, initial }: { id: string; initial: string | null }) {
  const [text, setText] = useState(initial ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="mt-3 grid gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await adminReplyAction(id, text);
          setMsg(r.ok ? { ok: true, text: r.message ?? "Enviada." } : { ok: false, text: r.error });
        });
      }}
    >
      <label htmlFor={`resp-${id}`} className="sr-only">
        Resposta
      </label>
      <textarea
        id={`resp-${id}`}
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        maxLength={4000}
        placeholder="Resposta para a pessoa"
        className="w-full border border-ink-700 bg-ink-950 px-3 py-2 text-[0.875rem] text-ink-50 outline-none focus:border-signal/60"
      />
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="btn-forge h-9 px-4 text-[0.8125rem] [--cut:7px]">
          {pending ? "Enviando…" : initial ? "Atualizar resposta" : "Responder"}
        </button>
        {msg && (
          <span role="status" className={msg.ok ? "text-[0.8125rem] text-signal" : "text-[0.8125rem] text-danger"}>
            {msg.text}
          </span>
        )}
      </div>
    </form>
  );
}
