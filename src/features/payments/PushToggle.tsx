"use client";

import { useEffect, useState, useTransition } from "react";
import { cn } from "@/lib/utils/cn";
import { pushSubscribeAction, pushTestAction, pushUnsubscribeAction } from "./sales-actions";

type State = "checking" | "unsupported" | "off" | "on" | "denied";

function keyBytes(b64: string): Uint8Array<ArrayBuffer> {
  const pad = b64.length % 4 ? "=".repeat(4 - (b64.length % 4)) : "";
  const bin = atob(b64.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/**
 * "Avisar no celular": liga os avisos de venda paga neste aparelho (push do navegador) e
 * manda um teste. No iPhone, só funciona com o site instalado na tela inicial (iOS 16.4+).
 */
export function PushToggle({ pushKey }: { pushKey: string }) {
  const [state, setState] = useState<State>("checking");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      queueMicrotask(() => setState("unsupported"));
      return;
    }
    if (Notification.permission === "denied") {
      queueMicrotask(() => setState("denied"));
      return;
    }
    navigator.serviceWorker
      .getRegistration("/")
      .then((reg) => reg?.pushManager.getSubscription())
      .then((sub) => setState(sub ? "on" : "off"))
      .catch(() => setState("off"));
  }, []);

  const enable = () =>
    start(async () => {
      setMessage(null);
      try {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          setState(permission === "denied" ? "denied" : "off");
          return;
        }
        const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        await navigator.serviceWorker.ready;
        const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(pushKey) }));
        const json = sub.toJSON() as { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
        const r = await pushSubscribeAction({ endpoint: json.endpoint, p256dh: json.keys?.p256dh, auth: json.keys?.auth });
        if (!r.ok) {
          await sub.unsubscribe().catch(() => undefined);
          setMessage({ ok: false, text: r.error });
          return;
        }
        setState("on");
        setMessage({ ok: true, text: "Avisos ligados neste aparelho." });
      } catch {
        setMessage({ ok: false, text: "O navegador não deixou ligar os avisos. Confira se as notificações deste site estão permitidas." });
      }
    });

  const disable = () =>
    start(async () => {
      setMessage(null);
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await pushUnsubscribeAction(sub.endpoint);
        await sub.unsubscribe().catch(() => undefined);
      }
      setState("off");
    });

  const test = () =>
    start(async () => {
      const r = await pushTestAction();
      setMessage(r.ok ? { ok: true, text: "Teste enviado. Deve chegar em alguns segundos." } : { ok: false, text: r.error });
    });

  if (state === "checking") return null;
  return (
    <div className="grid gap-1.5">
      {state === "unsupported" ? (
        <p className="text-[0.75rem] text-ink-300">Este navegador não recebe avisos. No iPhone, instale o site na tela inicial (Compartilhar › Adicionar à Tela de Início).</p>
      ) : state === "denied" ? (
        <p className="text-[0.75rem] text-ink-300">As notificações deste site estão bloqueadas no navegador. Libere nas configurações do site para receber os avisos.</p>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            role="switch"
            aria-checked={state === "on"}
            disabled={pending}
            onClick={state === "on" ? disable : enable}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-[0.8125rem] transition-colors",
              state === "on" ? "border-signal/50 bg-signal/10 text-signal" : "border-white/12 text-ink-100 hover:border-white/25",
            )}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z" />
              <path d="M10 20a2 2 0 0 0 4 0" />
            </svg>
            {state === "on" ? "Avisos no celular: ligados" : "Avisar no celular quando pagarem"}
          </button>
          {state === "on" && (
            <button type="button" disabled={pending} onClick={test} className="h-9 rounded-full px-3 text-[0.8125rem] text-ink-300 hover:bg-white/[0.05] hover:text-ink-50">
              Enviar teste
            </button>
          )}
        </div>
      )}
      {message && (
        <p role={message.ok ? "status" : "alert"} className={cn("text-[0.75rem]", message.ok ? "text-signal" : "text-[#ff8f8f]")}>
          {message.text}
        </p>
      )}
    </div>
  );
}
