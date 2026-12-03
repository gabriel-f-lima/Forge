"use client";

import { useState, useTransition } from "react";
import { Toggle } from "@/components/ui/Toggle";
import { saveNotifyAction } from "./actions";
import type { NotifyPrefs as Prefs } from "./server";
import { Notice } from "./ui";

/** Quais avisos chegam no celular. Salva ao trocar; volta atrás se falhar. */
export function NotifyPrefs({ initial }: { initial: Prefs }) {
  const [prefs, setPrefs] = useState({ sale_paid: initial.sale_paid, charge_overdue: initial.charge_overdue });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const change = (next: typeof prefs) => {
    const before = prefs;
    setPrefs(next);
    start(async () => {
      const r = await saveNotifyAction(next.sale_paid, next.charge_overdue);
      if (!r.ok) setPrefs(before);
      setMsg(r.ok ? { ok: true, text: r.message ?? "Salvo." } : { ok: false, text: r.error });
    });
  };
  return (
    <div className="grid gap-5">
      <Toggle
        label="Venda paga"
        description="Quando um cliente paga uma cobrança feita pela FORGE ou pelo seu Asaas."
        checked={prefs.sale_paid}
        disabled={pending}
        onChange={(v) => change({ ...prefs, sale_paid: v })}
      />
      <div className="h-px bg-white/[0.06]" />
      <Toggle
        label="Cobrança vencida"
        description="Quando uma cobrança passa da data sem pagamento, para você lembrar o cliente."
        checked={prefs.charge_overdue}
        disabled={pending}
        onChange={(v) => change({ ...prefs, charge_overdue: v })}
      />
      {msg && <Notice tone={msg.ok ? "ok" : "error"}>{msg.text}</Notice>}
    </div>
  );
}
