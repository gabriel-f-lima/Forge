"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { buttonClass } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";
import { disconnectAsaasAction, retryWebhookAction, webhookInfoAction } from "./actions";
import { ConnectAsaas } from "./ConnectAsaas";
import { CopyButton } from "./CopyButton";
import type { PayConnection } from "./types";

const ago = (iso: string | null) => {
  if (!iso) return null;
  const min = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (min < 2) return "agora há pouco";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  return h < 48 ? `há ${h} h` : `há ${Math.round(h / 24)} dias`;
};

/** Webhook à mão: endereço, token e os eventos (quando a criação automática não deu certo). */
function ManualWebhook() {
  const [info, setInfo] = useState<{ url: string; token: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <details className="group rounded-2xl border border-white/10 bg-white/[0.02] p-4">
      <summary className="cursor-pointer text-[0.875rem] font-medium text-ink-100">Prefiro criar o webhook à mão no Asaas</summary>
      <ol className="mt-4 grid gap-4 text-[0.8125rem] leading-relaxed text-ink-300">
        <li className="grid gap-2">
          <p>
            <strong className="text-ink-100">1.</strong> No Asaas, vá em <strong className="text-ink-100">Integrações › Webhooks</strong> e clique em{" "}
            <strong className="text-ink-100">Adicionar Webhook</strong>.
          </p>
          <Image src="/guias/asaas/4-webhooks.webp" alt="Aba Webhooks do Asaas com o botão Adicionar Webhook destacado" width={1600} height={808} className="h-auto w-full rounded-xl border border-white/10 bg-white" sizes="(min-width: 1024px) 760px, 100vw" />
        </li>
        <li className="grid gap-2">
          <p>
            <strong className="text-ink-100">2.</strong> Nome: <strong className="text-ink-100">FORGE</strong>. Versão da API: <strong className="text-ink-100">v3</strong>. Tipo de envio:{" "}
            <strong className="text-ink-100">sequencial</strong>. Cole o endereço e o token abaixo (o token vai no campo “Token de autenticação”).
          </p>
          {info ? (
            <div className="grid gap-2">
              <div className="grid gap-1">
                <span className="text-[0.75rem] text-ink-500">URL do webhook</span>
                <span className="flex min-w-0 items-center gap-2">
                  <code className="min-w-0 flex-1 truncate rounded-lg bg-void/70 px-3 py-2 font-mono text-[0.75rem] text-ink-100">{info.url}</code>
                  <CopyButton text={info.url} label="Copiar URL" />
                </span>
              </div>
              <div className="grid gap-1">
                <span className="text-[0.75rem] text-ink-500">Token de autenticação (é um segredo: não mande para ninguém)</span>
                <span className="flex min-w-0 items-center gap-2">
                  <code className="min-w-0 flex-1 truncate rounded-lg bg-void/70 px-3 py-2 font-mono text-[0.75rem] text-ink-100">{info.token}</code>
                  <CopyButton text={info.token} label="Copiar token" />
                </span>
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await webhookInfoAction();
                  if (r.ok) setInfo({ url: r.url, token: r.token });
                  else setError(r.error);
                })
              }
              className={cn(buttonClass("secondary", "sm"), "justify-self-start")}
            >
              {pending ? "Buscando…" : "Mostrar endereço e token"}
            </button>
          )}
          {error && <p role="alert" className="text-danger">{error}</p>}
        </li>
        <li className="grid gap-2">
          <p>
            <strong className="text-ink-100">3.</strong> Em <strong className="text-ink-100">Adicionar eventos</strong>, clique em{" "}
            <strong className="text-ink-100">Selecionar todos</strong> de <strong className="text-ink-100">Cobranças</strong> e de{" "}
            <strong className="text-ink-100">Assinaturas</strong>. Salve.
          </p>
          <Image src="/guias/asaas/5-eventos-cobrancas.webp" alt="Grupo de eventos Cobranças com Selecionar todos destacado" width={1433} height={270} className="h-auto w-full rounded-xl border border-white/10 bg-white" sizes="(min-width: 1024px) 760px, 100vw" />
          <Image src="/guias/asaas/6-eventos-assinaturas.webp" alt="Grupo de eventos Assinaturas com Selecionar todos destacado" width={1460} height={137} className="h-auto w-full rounded-xl border border-white/10 bg-white" sizes="(min-width: 1024px) 760px, 100vw" />
        </li>
      </ol>
    </details>
  );
}

/** Situação da conexão: conta, ambiente, final da chave, webhook, Pix e ações. */
export function ConnectionCard({ connection }: { connection: PayConnection }) {
  const [swap, setSwap] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const last = ago(connection.webhook_last_at);

  return (
    <section aria-label="Conexão com o Asaas" className="grid min-w-0 gap-4">
      <div className="card-glass grid min-w-0 gap-4 rounded-[24px] p-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:p-6">
        <div className="grid min-w-0 gap-2">
          <p className="flex flex-wrap items-center gap-2 text-[0.8125rem] text-ink-300">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-signal/12 px-2.5 py-0.5 font-medium text-signal">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-signal" /> Asaas conectado
            </span>
            {connection.environment === "sandbox" && (
              <span className="rounded-full bg-warn/15 px-2.5 py-0.5 font-medium text-warn">Sandbox (teste: nenhum dinheiro de verdade)</span>
            )}
          </p>
          <p className="truncate text-[1.125rem] font-semibold text-ink-50">{connection.account_name ?? "Sua conta Asaas"}</p>
          <p className="text-[0.8125rem] text-ink-400">
            Chave terminada em <span className="font-mono text-ink-200">…{connection.key_hint}</span> · avisos do Asaas:{" "}
            {connection.webhook ? (
              <span className="text-ink-200">{last ? `último ${last}` : "ligados, esperando o primeiro"}</span>
            ) : (
              <span className="text-warn">webhook não criado</span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setSwap((v) => !v)} className={buttonClass("secondary", "sm")} aria-expanded={swap}>
            {swap ? "Fechar" : "Trocar chave"}
          </button>
          {confirm ? (
            <span className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    const r = await disconnectAsaasAction();
                    if (!r.ok) setMessage({ ok: false, text: r.error });
                  })
                }
                className={buttonClass("danger", "sm")}
              >
                {pending ? "Desconectando…" : "Sim, desconectar"}
              </button>
              <button type="button" onClick={() => setConfirm(false)} className="px-2 text-[0.8125rem] text-ink-400 hover:text-ink-100">
                Cancelar
              </button>
            </span>
          ) : (
            <button type="button" onClick={() => setConfirm(true)} className="px-2 text-[0.8125rem] text-ink-400 underline-offset-2 hover:text-ink-100 hover:underline">
              Desconectar
            </button>
          )}
        </div>
        {confirm && (
          <p className="text-[0.8125rem] text-ink-300 md:col-span-2">
            Desconectar tira o webhook da sua conta e apaga a chave e o histórico guardados na FORGE. As cobranças continuam no Asaas e o cliente ainda
            consegue pagar. Para garantir, apague também a chave “FORGE” em Integrações › Chaves de API.
          </p>
        )}
        {message && (
          <p role={message.ok ? "status" : "alert"} className={cn("text-[0.8125rem] md:col-span-2", message.ok ? "text-signal" : "text-danger")}>
            {message.text}
          </p>
        )}
      </div>

      {connection.pix_ok === false && (
        <p role="note" className="rounded-2xl border border-warn/35 bg-warn/[0.07] px-4 py-3 text-[0.875rem] leading-relaxed text-ink-100">
          Sua conta Asaas ainda não tem <strong>chave Pix</strong>: sem ela, a fatura não mostra o Pix. Cadastre uma em <strong>Pix › Minhas chaves</strong> no
          Asaas (a FORGE confere de novo sozinha).
        </p>
      )}

      {!connection.webhook && (
        <div className="grid gap-3 rounded-2xl border border-warn/35 bg-warn/[0.05] p-4">
          <p className="text-[0.875rem] leading-relaxed text-ink-100">
            A FORGE não conseguiu criar o webhook na sua conta (o Asaas permite até 10). Sem ele, as vendas só atualizam quando você abre esta tela. Tente de
            novo ou crie à mão.
          </p>
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const r = await retryWebhookAction();
                setMessage(r.ok ? { ok: true, text: "Webhook criado. Agora as vendas atualizam sozinhas." } : { ok: false, text: r.error });
              })
            }
            className={cn(buttonClass("secondary", "sm"), "justify-self-start")}
          >
            {pending ? "Tentando…" : "Tentar criar de novo"}
          </button>
          <ManualWebhook />
        </div>
      )}

      {swap && <ConnectAsaas reconnect />}
    </section>
  );
}
