"use client";

import { useState } from "react";
import { cancelRenewalAction } from "./actions";

export function CancelRenewal({ orderId, until }: { orderId: string; until: string }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          if (!window.confirm(`Cancelar a renovação? Você continua com acesso até ${until}.`)) return;
          setBusy(true);
          const res = await cancelRenewalAction(orderId);
          setBusy(false);
          setMsg(res.ok ? "Renovação cancelada." : res.error);
        }}
        className="border border-ink-600 px-3 py-1.5 text-[0.8125rem] text-ink-100 hover:border-danger hover:text-danger disabled:opacity-50"
      >
        {busy ? "Cancelando…" : "Cancelar renovação"}
      </button>
      {msg && (
        <span role="status" className="text-[0.8125rem] text-ink-300">
          {msg}
        </span>
      )}
    </div>
  );
}
