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
      className="mt-4 grid gap-3"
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
        className="well-3d w-full rounded-2xl px-4 py-3 text-[0.9375rem] leading-relaxed text-ink-50 outline-none placeholder:text-ink-500"
      />
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="btn-forge h-10 px-5 text-[0.875rem] [--cut:8px]">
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
