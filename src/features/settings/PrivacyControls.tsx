"use client";

import { useState } from "react";
import { buttonClass } from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Toggle";
import { setPrivate, usePrivate } from "@/features/platform/privacy";
import { Notice } from "./ui";

/** Modo privado (o mesmo olho do topo da tela). */
export function PrivacyModeToggle() {
  const on = usePrivate();
  return (
    <Toggle
      label="Modo privado"
      description="Borra os valores em dinheiro na tela, para usar a FORGE em público ou compartilhando a tela. Fica salvo neste navegador."
      checked={on}
      onChange={setPrivate}
    />
  );
}

/** Baixa tudo o que a FORGE guarda da pessoa, em um arquivo JSON. */
export function DataExport() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <div className="grid gap-3">
      <div>
        <button
          type="button"
          disabled={busy}
          className={buttonClass("secondary", "sm")}
          onClick={async () => {
            setBusy(true);
            setMsg(null);
            try {
              const res = await fetch("/api/conta/dados", { method: "POST" });
              if (!res.ok) {
                const body = (await res.json().catch(() => null)) as { error?: string } | null;
                setMsg({ ok: false, text: body?.error ?? "Não deu para gerar o arquivo agora. Tente de novo." });
                return;
              }
              const blob = await res.blob();
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") ?? "")?.[1] ?? "forge-meus-dados.json";
              document.body.append(a);
              a.click();
              a.remove();
              setTimeout(() => URL.revokeObjectURL(url), 10_000);
              setMsg({ ok: true, text: "Arquivo baixado. Guarde em lugar seguro: ele tem os dados dos seus clientes." });
            } catch {
              setMsg({ ok: false, text: "Sem conexão. Tente de novo." });
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Gerando arquivo…" : "Baixar meus dados (.json)"}
        </button>
      </div>
      {msg && <Notice tone={msg.ok ? "ok" : "error"}>{msg.text}</Notice>}
    </div>
  );
}
