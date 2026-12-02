"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { AreaIcon } from "@/components/ui/AreaIcon";
import { buttonClass } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";
import { disconnectAsaasAction, retryWebhookAction, webhookInfoAction } from "./actions";
import { ConnectCard } from "./ConnectAsaas";
import { CopyButton } from "./CopyButton";
import { dateBr } from "./format";
import { PushToggle } from "./PushToggle";
import { AsaasBalance } from "./SalesExtras";
import type { PayConnection } from "./types";

const ago = (iso: string | null) => {
  if (!iso) return null;
  const min = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (min < 2) return "há instantes";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  return h < 48 ? `há ${h} h` : `há ${Math.round(h / 24)} dias`;
};

/** Topo do painel: conta, ambiente, avisos ao vivo e as ações principais. */
export function PayHeader({
  connection,
  onNew,
  onManual,
  onAccount,
  pushKey,
}: {
  connection: PayConnection;
  onNew: () => void;
  onManual: () => void;
  onAccount: () => void;
  pushKey: string | null;
}) {
  const last = ago(connection.webhook_last_at);
  const watch = connection.mode === "watch";
  return (
    <section aria-label="Conexão com o Asaas" className="card-glass relative grid min-w-0 gap-5 overflow-hidden rounded-[28px] p-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:p-6">
      <div aria-hidden="true" className="pointer-events-none absolute -top-28 -left-20 size-80 rounded-full bg-[radial-gradient(circle,rgb(45_255_133/0.14),transparent_65%)]" />
      <div className="relative flex min-w-0 items-center gap-4">
        <span aria-hidden="true" className="relative grid size-12 shrink-0 place-items-center rounded-2xl border border-signal/35 bg-signal/10 text-signal shadow-[0_0_30px_-8px_rgb(45_255_133/0.6)]">
          <AreaIcon name="cobrancas" size={22} />
        </span>
        <div className="grid min-w-0 gap-1">
          <p className="flex flex-wrap items-center gap-2 text-[0.75rem]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-signal/12 px-2.5 py-0.5 font-medium text-signal">
              <span aria-hidden="true" className="relative size-1.5">
                <span className={cn("absolute inset-0 rounded-full bg-signal", connection.webhook && "live-ping")} />
                <span className="absolute inset-0 rounded-full bg-signal" />
              </span>
              {watch ? "Acompanhando o Asaas" : "Asaas conectado"}
            </span>
            {watch && <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 font-medium text-ink-200">só acompanhar · sem chave</span>}
            {connection.environment === "sandbox" && <span className="rounded-full bg-warn/15 px-2.5 py-0.5 font-medium text-warn">Sandbox (teste: nenhum dinheiro de verdade)</span>}
          </p>
          <p className="truncate text-[1.25rem] font-semibold tracking-tight text-ink-50">{connection.account_name ?? "Sua conta Asaas"}</p>
          <p className="text-[0.8125rem] text-ink-400">
            {watch ? (
              <>
                Vendas chegam pelo webhook que você criou · avisos do Asaas:{" "}
                <span className={last ? "text-ink-200" : "text-warn"}>{last ? `último ${last}` : "esperando o primeiro"}</span>
              </>
            ) : (
              <>
                Chave terminada em <span className="font-mono text-ink-200">…{connection.key_hint}</span> · avisos do Asaas:{" "}
                {connection.webhook ? <span className="text-ink-200">{last ? `último ${last}` : "ligados, esperando o primeiro"}</span> : <span className="text-warn">webhook não criado</span>}
              </>
            )}
          </p>
          {!watch && <AsaasBalance />}
        </div>
      </div>
      <div className="relative grid gap-3 md:justify-items-end">
        <div className="flex flex-wrap items-center gap-2">
          {!watch && (
            <button type="button" onClick={onNew} className={buttonClass("primary", "md")}>
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5">
                <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <span>Nova cobrança</span>
            </button>
          )}
          <button type="button" onClick={onManual} className={buttonClass(watch ? "primary" : "secondary", "md")}>
            Lançar venda
          </button>
          <button type="button" onClick={onAccount} className={buttonClass("secondary", "md")}>
            Conexão
          </button>
        </div>
        {pushKey && <PushToggle pushKey={pushKey} />}
      </div>
    </section>
  );
}

/** Webhook à mão: endereço, token e os eventos (quando a criação automática não deu certo). */
function ManualWebhook({ open = false }: { open?: boolean }) {
  const [info, setInfo] = useState<{ url: string; token: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <details open={open} className="group rounded-2xl border border-white/10 bg-white/[0.02] p-4">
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
                <span className="text-[0.75rem] text-ink-400">URL do webhook</span>
                <span className="flex min-w-0 items-center gap-2">
                  <code className="min-w-0 flex-1 truncate rounded-lg bg-void/70 px-3 py-2 font-mono text-[0.75rem] text-ink-100">{info.url}</code>
                  <CopyButton text={info.url} label="Copiar URL" />
                </span>
              </div>
              <div className="grid gap-1">
                <span className="text-[0.75rem] text-ink-400">Token de autenticação (é um segredo: não mande para ninguém)</span>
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
          {error && (
            <p role="alert" className="text-danger">
              {error}
            </p>
          )}
        </li>
        <li className="grid gap-2">
          <p>
            <strong className="text-ink-100">3.</strong> Em <strong className="text-ink-100">Adicionar eventos</strong>, clique em <strong className="text-ink-100">Selecionar todos</strong> de{" "}
            <strong className="text-ink-100">Cobranças</strong> e de <strong className="text-ink-100">Assinaturas</strong>. Salve.
          </p>
          <Image src="/guias/asaas/5-eventos-cobrancas.webp" alt="Grupo de eventos Cobranças com Selecionar todos destacado" width={1433} height={270} className="h-auto w-full rounded-xl border border-white/10 bg-white" sizes="(min-width: 1024px) 760px, 100vw" />
          <Image src="/guias/asaas/6-eventos-assinaturas.webp" alt="Grupo de eventos Assinaturas com Selecionar todos destacado" width={1460} height={137} className="h-auto w-full rounded-xl border border-white/10 bg-white" sizes="(min-width: 1024px) 760px, 100vw" />
        </li>
      </ol>
    </details>
  );
}

/** Avisos que pedem ação: sem chave Pix, sem webhook. */
export function PayBanners({ connection }: { connection: PayConnection }) {
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const watch = connection.mode === "watch";
  if (watch) {
    if (connection.webhook_last_at) return null;
    return (
      <div className="grid gap-3 rounded-2xl border border-white/12 bg-white/[0.02] p-4">
        <p className="text-[0.875rem] leading-relaxed text-ink-100">
          <strong>Falta criar o webhook no Asaas.</strong> No modo só acompanhar, a FORGE não tem a sua chave: crie o webhook à mão com o endereço e o token abaixo. Quando o
          primeiro aviso chegar, as vendas aparecem aqui sozinhas.
        </p>
        <ManualWebhook open />
      </div>
    );
  }
  if (connection.pix_ok !== false && connection.webhook && !message) return null;
  return (
    <div className="grid min-w-0 gap-3">
      {connection.pix_ok === false && (
        <p role="note" className="rounded-2xl border border-warn/35 bg-warn/[0.07] px-4 py-3 text-[0.875rem] leading-relaxed text-ink-100">
          Sua conta Asaas ainda não tem <strong>chave Pix</strong>: sem ela, a fatura não mostra o Pix. Cadastre uma em <strong>Pix › Minhas chaves</strong> no Asaas (a FORGE confere de
          novo sozinha).
        </p>
      )}
      {!connection.webhook && (
        <div className="grid gap-3 rounded-2xl border border-warn/35 bg-warn/[0.05] p-4">
          <p className="text-[0.875rem] leading-relaxed text-ink-100">
            A FORGE não conseguiu criar o webhook na sua conta (o Asaas permite até 10). Sem ele, as vendas só atualizam quando você abre esta tela. Tente de novo ou crie à mão.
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
      {message && (
        <p role={message.ok ? "status" : "alert"} className={cn("text-[0.875rem]", message.ok ? "text-signal" : "text-danger")}>
          {message.text}
        </p>
      )}
    </div>
  );
}

/** Conteúdo da janela "Conexão": dados, trocar a chave e desconectar. */
export function AccountPanel({ connection }: { connection: PayConnection }) {
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const watch = connection.mode === "watch";
  const rows = [
    ...(watch
      ? [["Modo", "Só acompanhar (sem chave)"]]
      : [
          ["Conta", connection.account_name ?? "Sua conta Asaas"],
          ["Ambiente", connection.environment === "sandbox" ? "Sandbox (teste)" : "Produção"],
          ["Chave", `terminada em …${connection.key_hint}`],
        ]),
    ["Avisos (webhook)", connection.webhook ? (ago(connection.webhook_last_at) ? `ligados · último ${ago(connection.webhook_last_at)}` : "ligados") : "não criado"],
    ["Conectado em", dateBr(connection.created_at)],
  ];
  return (
    <div className="grid gap-6">
      <dl className="grid gap-0 rounded-2xl border border-white/[0.07]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-4 border-t border-white/[0.06] px-4 py-2.5 first:border-t-0">
            <dt className="text-[0.8125rem] text-ink-400">{k}</dt>
            <dd className="truncate text-right text-[0.8125rem] text-ink-100">{v}</dd>
          </div>
        ))}
      </dl>
      <section aria-labelledby="trocar-chave" className="grid gap-3">
        <h3 id="trocar-chave" className="text-[0.9375rem] font-semibold text-ink-50">
          {watch ? "Conectar a chave (para criar cobranças)" : "Trocar chave"}
        </h3>
        <p className="-mt-1 text-[0.8125rem] leading-relaxed text-ink-400">
          {watch
            ? "Com a chave, você cria cobranças, links e Pix por aqui e a FORGE cria o webhook sozinha. Depois, apague no Asaas o webhook que você criou à mão (o token dele deixa de valer)."
            : "Gerou uma chave nova no Asaas? Cole aqui. O endereço do webhook continua o mesmo; o antigo é trocado sozinho."}
        </p>
        <ConnectCard compact />
      </section>
      <section aria-labelledby="desconectar" className="grid gap-3 rounded-2xl border border-danger/25 bg-danger/[0.04] p-4">
        <h3 id="desconectar" className="text-[0.9375rem] font-semibold text-ink-50">
          Desconectar
        </h3>
        <p className="text-[0.8125rem] leading-relaxed text-ink-300">
          Tira o webhook da sua conta e apaga a chave e o histórico guardados na FORGE. As cobranças continuam no Asaas e o cliente ainda consegue pagar. Para garantir, apague também a
          chave “FORGE” em Integrações › Chaves de API.
        </p>
        {confirm ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await disconnectAsaasAction();
                  if (!r.ok) setError(r.error);
                })
              }
              className={buttonClass("danger", "sm")}
            >
              {pending ? "Desconectando…" : "Sim, desconectar"}
            </button>
            <button type="button" onClick={() => setConfirm(false)} className="px-2 text-[0.8125rem] text-ink-400 hover:text-ink-100">
              Cancelar
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirm(true)} className={cn(buttonClass("secondary", "sm"), "justify-self-start")}>
            Desconectar
          </button>
        )}
        {error && (
          <p role="alert" className="text-[0.8125rem] text-danger">
            {error}
          </p>
        )}
      </section>
    </div>
  );
}
