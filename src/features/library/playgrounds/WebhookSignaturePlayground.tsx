"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils/cn";
import { Field, fieldClass, Panel } from "./ui";

/**
 * Playground: assinatura de webhook no esquema usado pela Stripe —
 * HMAC-SHA256 de "timestamp.payload", enviado como "t=…,v1=…".
 * Cálculo real, com a Web Crypto API do navegador.
 */

const encoder = new TextEncoder();

async function hmacHex(secret: string, message: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const SECRET = "whsec_exemplo_9f8a7b6c5d4e3f2a1b0c";
const PAYLOAD = `{"id":"evt_1Qx","type":"invoice.paid","data":{"object":{"customer":"cus_9s6XKz","amount_paid":4900}}}`;
const TOLERANCE = 300;

type Check = { label: string; ok: boolean; detail: string };

export default function WebhookSignaturePlayground() {
  const [now] = useState(() => Math.floor(Date.now() / 1000));
  const [secret, setSecret] = useState(SECRET);
  const [timestamp, setTimestamp] = useState(now);
  const [payload, setPayload] = useState(PAYLOAD);
  const [header, setHeader] = useState("");

  // receptor
  const [secretOverride, setSecretOverride] = useState<string | null>(null);
  const [payloadOverride, setPayloadOverride] = useState<string | null>(null);
  const receiverSecret = secretOverride ?? secret;
  const received = payloadOverride ?? payload;
  const [checks, setChecks] = useState<Check[]>([]);

  useEffect(() => {
    let alive = true;
    hmacHex(secret, `${timestamp}.${payload}`).then((sig) => alive && setHeader(`t=${timestamp},v1=${sig}`));
    return () => {
      alive = false;
    };
  }, [secret, timestamp, payload]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const parts = Object.fromEntries(header.split(",").map((kv) => kv.split("=") as [string, string]));
      const t = Number(parts.t);
      const expected = await hmacHex(receiverSecret, `${t}.${received}`);
      const age = Math.floor(Date.now() / 1000) - t;
      const next: Check[] = [
        { label: "Cabeçalho tem t= e v1=", ok: Number.isFinite(t) && !!parts.v1, detail: "Formato t=<timestamp>,v1=<assinatura>" },
        { label: "Assinatura confere", ok: parts.v1 === expected, detail: parts.v1 === expected ? "HMAC recalculado é igual ao recebido" : "HMAC recalculado é diferente: payload alterado ou segredo errado" },
        { label: `Evento recente (≤ ${TOLERANCE}s)`, ok: Number.isFinite(t) && Math.abs(age) <= TOLERANCE, detail: Number.isFinite(t) ? `idade: ${age}s` : "timestamp inválido" },
      ];
      if (alive) setChecks(next);
    })();
    return () => {
      alive = false;
    };
  }, [header, received, receiverSecret]);

  const valid = checks.length > 0 && checks.every((c) => c.ok);

  return (
    <div className="grid gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.06] lg:grid-cols-2">
      <Panel title="1 · Quem envia (serviço de origem)" className="border-0">
        <div className="space-y-4 p-4">
          <Field label="Segredo do endpoint" htmlFor="sig-secret">
            <input id="sig-secret" value={secret} onChange={(e) => setSecret(e.target.value)} className={cn(fieldClass, "font-mono text-[0.75rem]")} />
          </Field>
          <Field label="Timestamp (segundos)" htmlFor="sig-ts">
            <input id="sig-ts" type="number" value={timestamp} onChange={(e) => setTimestamp(Number(e.target.value))} className={cn(fieldClass, "font-mono text-[0.75rem]")} />
          </Field>
          <Field label="Payload enviado" htmlFor="sig-payload">
            <textarea id="sig-payload" rows={4} value={payload} onChange={(e) => setPayload(e.target.value)} spellCheck={false} className={cn(fieldClass, "resize-y font-mono text-[0.6875rem] leading-relaxed")} />
          </Field>
          <div>
            <p className="mb-1.5 text-[0.75rem] text-ink-400 font-medium">Cabeçalho stripe-signature gerado</p>
            <p className="rounded-xl border border-dashed border-white/15 bg-ink-900 px-3 py-2 font-mono text-[0.6875rem] break-all text-signal-bright">{header || "calculando…"}</p>
            <p className="mt-1.5 font-mono text-[0.625rem] text-ink-400">v1 = HMAC_SHA256(segredo, &quot;{timestamp}.&quot; + payload)</p>
          </div>
        </div>
      </Panel>
      <Panel title="2 · Quem recebe (seu servidor)" className="border-0">
        <div className="space-y-4 p-4">
          <Field label="Segredo configurado no servidor" htmlFor="sig-rsecret">
            <input id="sig-rsecret" value={receiverSecret} onChange={(e) => setSecretOverride(e.target.value)} className={cn(fieldClass, "font-mono text-[0.75rem]")} />
          </Field>
          <Field label="Payload que chegou" htmlFor="sig-received">
            <textarea id="sig-received" rows={4} value={received} onChange={(e) => setPayloadOverride(e.target.value)} spellCheck={false} className={cn(fieldClass, "resize-y font-mono text-[0.6875rem] leading-relaxed")} />
          </Field>
          <div className="flex flex-wrap gap-1.5">
            {[
              ["Adulterar valor", () => setPayloadOverride(received.replace(/"amount_paid":\d+/, '"amount_paid":1'))],
              ["Segredo errado", () => setSecretOverride("whsec_outro_segredo")],
              ["Evento antigo", () => setTimestamp(now - 3600)],
              [
                "Restaurar",
                () => {
                  setPayloadOverride(null);
                  setSecretOverride(null);
                  setTimestamp(Math.floor(Date.now() / 1000));
                },
              ],
            ].map(([label, fn]) => (
              <button key={label as string} type="button" onClick={fn as () => void} className="chip-3d rounded-lg px-2.5 py-1.5 text-[0.75rem] text-ink-300 hover:text-ink-50">
                {label as string}
              </button>
            ))}
          </div>
          <ul className="overflow-hidden rounded-xl border border-white/[0.08]" aria-live="polite">
            {checks.map((c) => (
              <li key={c.label} className="flex items-start gap-3 border-b border-white/[0.05] px-3 py-2.5 last:border-b-0">
                <i aria-hidden="true" className={cn("mt-1.5 block size-1.5 shrink-0 rounded-full", c.ok ? "bg-signal" : "bg-danger")} />
                <span>
                  <span className={cn("block text-[0.8125rem]", c.ok ? "text-ink-100" : "text-danger")}>{c.label}</span>
                  <span className="block font-mono text-[0.625rem] text-ink-400">{c.detail}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className={cn("px-3 py-2.5 text-[0.8125rem] font-medium", valid ? "bg-signal/10 text-signal" : "bg-danger/10 text-danger")}>
            {valid ? "Evento autêntico: pode processar." : "Rejeite com status 400 e não processe o evento."}
          </p>
        </div>
      </Panel>
    </div>
  );
}
