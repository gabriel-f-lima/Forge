"use client";

import Image from "next/image";
import { useActionState, useState } from "react";
import { buttonClass } from "@/components/ui/Button";
import { SlideArrow } from "@/components/ui/PixelArrow";
import { fieldClass } from "@/features/platform/ui";
import { cn } from "@/lib/utils/cn";
import { connectAsaasAction } from "./actions";
import type { ConnectState } from "./types";

/** Aviso que não pode passar despercebido: a chave sem permissão de saque. */
export function NoWithdrawWarning({ className }: { className?: string }) {
  return (
    <div role="note" className={cn("flex gap-3 rounded-2xl border border-danger/45 bg-danger/[0.08] p-4", className)}>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-danger">
        <path d="M12 3.5 2.8 19.5h18.4z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M12 9.5v4.5M12 16.6v.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <div className="grid gap-1.5 text-[0.875rem] leading-relaxed text-ink-100">
        <p className="font-semibold text-ink-50">Não marque a opção de saque</p>
        <p>
          Na hora de gerar a chave, deixe <strong>desmarcada</strong> a caixa{" "}
          <em>“Permitir que esta chave execute operações de saque via API (Pix, Ted, Pague Contas e Recarga de celular)”</em>.
        </p>
        <p className="text-ink-300">
          A FORGE só cria cobranças e clientes. Ela nunca precisa tirar dinheiro da sua conta, então a chave fica sem esse poder. Mesmo que um dia
          alguém consiga a chave, não dá para sacar com ela.
        </p>
      </div>
    </div>
  );
}

const STEPS: { title: string; body: React.ReactNode; image?: { src: string; w: number; h: number; alt: string } }[] = [
  {
    title: "Abra Integrações no Asaas",
    body: (
      <>
        Entre na sua conta em <strong>asaas.com</strong>, clique no ícone do seu perfil (canto de cima, à direita) e escolha <strong>Integrações</strong>.
      </>
    ),
    image: { src: "/guias/asaas/1-integracoes.webp", w: 1600, h: 806, alt: "Menu do perfil no Asaas com a opção Integrações destacada" },
  },
  {
    title: "Gere uma chave de API",
    body: (
      <>
        Na aba <strong>Chaves de API</strong>, clique em <strong>Gerar chave de API</strong>. Cada conta pode ter até 10 chaves; use uma só para a FORGE.
      </>
    ),
    image: { src: "/guias/asaas/2-gerar-chave.webp", w: 1600, h: 808, alt: "Aba Chaves de API do Asaas com o botão Gerar chave de API destacado" },
  },
  {
    title: "Nome FORGE, sem permissão de saque",
    body: (
      <>
        Em <strong>Nome da chave</strong>, escreva <strong>FORGE</strong>. A data de expiração é opcional. A caixa de saque (em vermelho na imagem){" "}
        <strong className="text-danger">fica desmarcada</strong>. Depois, clique em <strong>Avançar</strong>.
      </>
    ),
    image: { src: "/guias/asaas/3-nova-chave.webp", w: 1600, h: 806, alt: "Janela Gerar chave de API: campo do nome destacado e a caixa de saque destacada em vermelho, desmarcada" },
  },
  {
    title: "Copie a chave inteira",
    body: (
      <>
        O Asaas mostra a chave <strong>uma vez só</strong>. Ela começa com <code className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[0.8125rem]">$aact_</code> e é bem
        longa. Copie tudo e cole no campo abaixo. Se perder, é só apagar essa chave e gerar outra.
      </>
    ),
  },
];

/** Passo a passo com as telas do Asaas e o campo para colar a chave. */
export function ConnectAsaas({ reconnect = false }: { reconnect?: boolean }) {
  const [state, action, pending] = useActionState<ConnectState, FormData>(connectAsaasAction, null);
  const [show, setShow] = useState(false);

  return (
    <div className="grid min-w-0 gap-6">
      {!reconnect && (
        <div className="grid gap-3 md:grid-cols-3">
          {[
            ["O dinheiro é seu", "O cliente paga no Asaas e o valor cai direto na sua conta. A FORGE não toca no dinheiro e não cobra nada por venda; valem só as taxas do seu Asaas."],
            ["Cobre do seu jeito", "Pix ou cartão, cobrança única (o site) ou todo mês (hospedagem, manutenção). Link e mensagem prontos para o WhatsApp."],
            ["Acompanhe as vendas", "Gráfico dos últimos meses, o que já entrou, o que falta receber e o que venceu, atualizado sozinho."],
          ].map(([t, d]) => (
            <div key={t} className="card-glass rounded-[22px] p-5">
              <p className="text-[0.9375rem] font-semibold text-ink-50">{t}</p>
              <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-ink-300">{d}</p>
            </div>
          ))}
        </div>
      )}

      <section aria-labelledby="passo-a-passo" className="card-glass grid min-w-0 gap-6 rounded-[24px] p-5 md:p-7">
        <div className="grid gap-1.5">
          <h2 id="passo-a-passo" className="text-[1.25rem] font-semibold tracking-tight text-ink-50">
            {reconnect ? "Trocar a chave do Asaas" : "Conecte o seu Asaas em 5 passos"}
          </h2>
          <p className="text-[0.875rem] text-ink-300">Leva uns 2 minutos. Ainda não tem conta? Crie grátis em asaas.com e volte aqui.</p>
        </div>

        <NoWithdrawWarning />

        <ol className="grid min-w-0 gap-6">
          {STEPS.map((s, i) => (
            <li key={s.title} className="grid min-w-0 gap-3 md:grid-cols-[2.25rem_minmax(0,1fr)] md:gap-4">
              <span aria-hidden="true" className="grid size-9 place-items-center rounded-full border border-signal/40 bg-signal/10 text-[0.875rem] font-semibold text-signal">
                {i + 1}
              </span>
              <div className="grid min-w-0 gap-3">
                <div>
                  <h3 className="text-[1rem] font-semibold text-ink-50">
                    <span className="sr-only">Passo {i + 1}: </span>
                    {s.title}
                  </h3>
                  <p className="mt-1 text-[0.875rem] leading-relaxed text-ink-300">{s.body}</p>
                </div>
                {s.image && (
                  <figure className="grid gap-1.5">
                    <a href={s.image.src} target="_blank" rel="noopener" className="block overflow-hidden rounded-2xl border border-white/10 bg-white transition-colors hover:border-signal/50">
                      <Image src={s.image.src} alt={s.image.alt} width={s.image.w} height={s.image.h} className="h-auto w-full" sizes="(min-width: 1024px) 860px, 100vw" />
                    </a>
                    <figcaption className="text-[0.75rem] text-ink-500 md:hidden">Toque na imagem para ampliar.</figcaption>
                  </figure>
                )}
              </div>
            </li>
          ))}
          <li className="grid min-w-0 gap-3 md:grid-cols-[2.25rem_minmax(0,1fr)] md:gap-4">
            <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-signal text-[0.875rem] font-semibold text-void">
              5
            </span>
            <form action={action} className="grid min-w-0 gap-3">
              <h3 className="text-[1rem] font-semibold text-ink-50">
                <span className="sr-only">Passo 5: </span>Cole a chave aqui
              </h3>
              <label className="grid gap-1.5 text-[0.8125rem] text-ink-300">
                Chave de API do Asaas
                <span className="flex min-w-0 gap-2">
                  <input
                    name="key"
                    type={show ? "text" : "password"}
                    required
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="$aact_prod_…"
                    maxLength={400}
                    className={cn(fieldClass, "min-w-0 flex-1 font-mono text-[0.875rem]")}
                  />
                  <button
                    type="button"
                    onClick={() => setShow((v) => !v)}
                    className="shrink-0 rounded-xl border border-white/12 px-3 text-[0.8125rem] text-ink-300 transition-colors hover:text-ink-50"
                    aria-pressed={show}
                  >
                    {show ? "Ocultar" : "Mostrar"}
                  </button>
                </span>
              </label>
              <p className="text-[0.75rem] leading-relaxed text-ink-500">
                A chave fica guardada cifrada e nunca aparece de novo, nem para você. A FORGE cria sozinha o webhook “FORGE” na sua conta (em Integrações ›
                Webhooks) para saber quando cada cobrança é paga.
              </p>
              {state?.ok && (
                <p role="status" className="rounded-xl border border-signal/40 bg-signal/10 px-4 py-3 text-[0.875rem] text-ink-100">
                  Chave conectada.{" "}
                  {state.webhook ? "Webhook criado: as vendas atualizam sozinhas." : "Não deu para criar o webhook: veja como resolver logo acima."}
                </p>
              )}
              {state && !state.ok && (
                <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-[0.875rem] text-ink-100">
                  {state.error}
                </p>
              )}
              <button type="submit" disabled={pending} className={cn(buttonClass("primary", "md"), "justify-self-start")}>
                <span>{pending ? "Conferindo a chave…" : reconnect ? "Trocar a chave" : "Conectar o Asaas"}</span>
                {!pending && <SlideArrow />}
              </button>
            </form>
          </li>
        </ol>
      </section>
    </div>
  );
}
