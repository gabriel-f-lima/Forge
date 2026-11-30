"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { connectBillingAction } from "./billing-actions";

export function ConnectBilling({ connected }: { connected: boolean }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        variant={connected ? "secondary" : "primary"}
        size="sm"
        disabled={busy}
        onClick={async () => {
          if (connected && !window.confirm("Reconectar troca o segredo que o banco aceita pelo que está no Worker agora. Continuar?")) return;
          setBusy(true);
          const res = await connectBillingAction();
          setBusy(false);
          setMsg(res.ok ? { ok: true, text: "Pagamentos conectados ao banco." } : { ok: false, text: res.error });
        }}
      >
        {busy ? "Conectando…" : connected ? "Reconectar" : "Conectar pagamentos ao banco"}
      </Button>
      {msg && (
        <span role="status" className={msg.ok ? "text-[0.8125rem] text-signal" : "text-[0.8125rem] text-danger"}>
          {msg.text}
        </span>
      )}
    </div>
  );
}
