"use client";

import Image from "next/image";
import { useActionState, useState, useTransition } from "react";
import { buttonClass } from "@/components/ui/Button";
import { LogoMark } from "@/components/ui/Logo";
import { SlideArrow } from "@/components/ui/PixelArrow";
import { cn } from "@/lib/utils/cn";
import { connectAsaasAction } from "./actions";
import { connectWatchAction } from "./sales-actions";
import type { ConnectState } from "./types";

const Tick = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-3.5 shrink-0", className)}>
    <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Cross = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-3.5 shrink-0", className)}>
    <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** O caminho do dinheiro: cliente → fatura do Asaas → sua conta. A FORGE fica de fora, só cria a cobrança. */
function MoneyFlow() {
  const nodes = [
    { label: "Seu cliente", sub: "abre o link e paga", icon: <path d="M8.5 3h7A1.5 1.5 0 0 1 17 4.5v15a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 19.5v-15A1.5 1.5 0 0 1 8.5 3ZM11 18h2" /> },
    { label: "Fatura do Asaas", sub: "Pix ou cartão", icon: <path d="M6 3.5h12v17l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3zM9 8h6M9 11.5h6M9 15h3.5" /> },
    { label: "Sua conta", sub: "o dinheiro cai aqui", icon: <path d="M3.5 9.5 12 4l8.5 5.5M5.5 10v8M9.8 10v8M14.2 10v8M18.5 10v8M3.5 20h17" />, hot: true },
  ];
  return (
    <div aria-hidden="true" className="relative grid gap-5 pt-2">
      {/* FORGE por cima: cria a cobrança, sem passagem pelo dinheiro */}
      <div className="flex justify-center">
        <div className="relative flex items-center gap-2.5 rounded-2xl border border-white/12 bg-void/70 px-3.5 py-2.5 shadow-[0_0_40px_-12px_rgb(45_255_133/0.45)]">
          <LogoMark size={18} />
          <span className="text-[0.8125rem] font-semibold text-ink-50">FORGE</span>
          <span className="text-[0.75rem] text-ink-400">cria a cobrança</span>
          <span className="absolute top-full left-1/2 h-7 border-l border-dashed border-white/25" />
        </div>
      </div>
      <div className="relative grid grid-cols-3 items-start gap-2 pt-2">
        {/* trilho do dinheiro */}
        <div className="absolute top-[1.85rem] right-[16.6%] left-[16.6%] h-px bg-gradient-to-r from-white/15 via-signal/50 to-signal">
          {[0, 1.15, 2.3].map((d) => (
            <span
              key={d}
              className="track-dot absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-signal px-1.5 py-px text-[0.625rem] font-bold text-void shadow-[0_0_14px_rgb(45_255_133/0.8)]"
              style={{ "--flow-delay": `${d}s` } as React.CSSProperties}
            >
              R$
            </span>
          ))}
        </div>
        {nodes.map((n) => (
          <div key={n.label} className="relative grid justify-items-center gap-2 text-center">
            <span
              className={cn(
                "grid size-[3.7rem] place-items-center rounded-[18px] border bg-ink-900",
                n.hot ? "border-signal/60 text-signal shadow-[0_0_36px_-6px_rgb(45_255_133/0.6)]" : "border-white/12 text-ink-200",
              )}
            >
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                {n.icon}
              </svg>
            </span>
            <span className="text-[0.8125rem] font-semibold text-ink-50">{n.label}</span>
            <span className="-mt-1 text-[0.6875rem] leading-tight text-ink-400">{n.sub}</span>
          </div>
        ))}
      </div>
      <p className="mx-auto flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[0.75rem] text-ink-300">
        <Cross className="text-[#ff8f8f]" /> A FORGE não recebe, não guarda e não repassa dinheiro
      </p>
    </div>
  );
}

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
          A FORGE só cria cobranças e clientes; nunca precisa tirar dinheiro da sua conta. Assim, mesmo que alguém um dia consiga a chave, não dá para
          sacar com ela.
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
        Em <strong>Nome da chave</strong>, escreva <strong>FORGE</strong>. A expiração é opcional. A caixa de saque (em vermelho na imagem){" "}
        <strong className="text-[#ff8f8f]">fica desmarcada</strong>. Depois, <strong>Avançar</strong>.
      </>
    ),
    image: { src: "/guias/asaas/3-nova-chave.webp", w: 1600, h: 806, alt: "Janela Gerar chave de API: campo do nome destacado e a caixa de saque destacada em vermelho, desmarcada" },
  },
  {
    title: "Copie a chave inteira",
    body: (
      <>
        O Asaas mostra a chave <strong>uma vez só</strong>. Ela começa com <code className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[0.8125rem]">$aact_</code> e é bem
        longa. Copie tudo e cole no cartão ao lado. Se perder, é só apagar essa chave e gerar outra.
      </>
    ),
  },
];

function Check({ name, checked, onChange, danger, children }: { name: string; checked: boolean; onChange: (v: boolean) => void; danger?: boolean; children: React.ReactNode }) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-2xl border px-3.5 py-3 text-[0.8125rem] leading-snug transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-signal",
        checked ? (danger ? "border-signal/50 bg-signal/[0.06] text-ink-100" : "border-signal/50 bg-signal/[0.06] text-ink-100") : danger ? "border-danger/40 bg-danger/[0.05] text-ink-200" : "border-white/12 text-ink-200 hover:border-white/25",
      )}
    >
      <input type="checkbox" name={name} checked={checked} onChange={(e) => onChange(e.target.checked)} className="sr-only" />
      <span aria-hidden="true" className={cn("mt-px grid size-5 shrink-0 place-items-center rounded-md border transition-colors", checked ? "border-signal bg-signal text-void" : "border-white/25")}>
        {checked && <Tick className="size-3" />}
      </span>
      <span>{children}</span>
    </label>
  );
}

/** Cartão de conectar: chave, checklist obrigatório e o que a chave permite. */
export function ConnectCard({ compact = false }: { compact?: boolean }) {
  const [state, action, pending] = useActionState<ConnectState, FormData>(connectAsaasAction, null);
  const [show, setShow] = useState(false);
  const [key, setKey] = useState("");
  const [named, setNamed] = useState(false);
  const [noWithdraw, setNoWithdraw] = useState(false);
  const ready = key.trim().length > 0 && named && noWithdraw;

  return (
    <form action={action} className={cn("grid min-w-0 gap-4", !compact && "card-glass rounded-[26px] p-5 md:p-6")}>
      {!compact && (
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="grid size-10 place-items-center rounded-xl bg-signal/12 text-signal">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
              <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5M12 14.5v2" />
            </svg>
          </span>
          <div>
            <h2 className="text-[1.0625rem] font-semibold tracking-tight text-ink-50">
              <span className="sr-only">Passo 5: </span>Cole a chave aqui
            </h2>
            <p className="text-[0.75rem] text-ink-400">Fica guardada cifrada. Nem você vê de novo.</p>
          </div>
        </div>
      )}
      <label className="grid gap-1.5 text-[0.8125rem] text-ink-300">
        Chave de API do Asaas
        <span className="field-sweep flex min-w-0 items-center rounded-xl border border-white/12 bg-void/70">
          <input
            name="key"
            type={show ? "text" : "password"}
            required
            autoComplete="off"
            spellCheck={false}
            placeholder="$aact_prod_…"
            maxLength={400}
            value={key}
            onChange={(e) => setKey(e.target.value)}
            className="h-12 min-w-0 flex-1 bg-transparent px-3.5 font-mono text-[0.875rem] text-ink-50 outline-none placeholder:text-ink-600"
          />
          <button type="button" onClick={() => setShow((v) => !v)} aria-pressed={show} className="mr-1.5 h-9 shrink-0 rounded-lg px-3 text-[0.75rem] text-ink-300 transition-colors hover:bg-white/[0.05] hover:text-ink-50">
            {show ? "Ocultar" : "Mostrar"}
          </button>
        </span>
      </label>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-[0.8125rem] text-ink-300">Antes de conectar, confirme:</legend>
        <Check name="ack_name" checked={named} onChange={setNamed}>
          Dei o nome <strong className="text-ink-50">FORGE</strong> para a chave (para reconhecer depois).
        </Check>
        <Check name="ack_withdraw" checked={noWithdraw} onChange={setNoWithdraw} danger>
          Deixei <strong className="text-ink-50">desmarcada</strong> a opção “Permitir que esta chave execute operações de saque”.
        </Check>
      </fieldset>

      <div className="grid gap-1.5 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3.5 text-[0.75rem] leading-relaxed">
        <p className="font-medium text-ink-200">Com essa chave, a FORGE:</p>
        <p className="flex items-start gap-2 text-ink-300">
          <Tick className="mt-0.5 text-signal" /> cria clientes, cobranças, assinaturas e o webhook de avisos, e lê as vendas
        </p>
        <p className="flex items-start gap-2 text-ink-300">
          <Cross className="mt-0.5 text-[#ff8f8f]" /> não saca, não transfere e não paga contas (a chave não tem esse poder)
        </p>
      </div>

      {state?.ok && (
        <p role="status" className="rounded-xl border border-signal/40 bg-signal/10 px-4 py-3 text-[0.875rem] text-ink-100">
          Chave conectada. {state.webhook ? "Webhook criado: as vendas atualizam sozinhas." : "Não deu para criar o webhook: veja como resolver no painel."}
        </p>
      )}
      {state && !state.ok && (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-[0.875rem] text-ink-100">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending || !ready} className={cn(buttonClass("primary", "md"), "w-full justify-center")}>
        <span>{pending ? "Conferindo a chave…" : compact ? "Trocar a chave" : "Conectar o Asaas"}</span>
        {!pending && <SlideArrow />}
      </button>
      {!ready && !pending && <p className="-mt-2 text-center text-[0.75rem] text-ink-400">Cole a chave e marque as duas confirmações.</p>}
    </form>
  );
}

/** Tela de conexão: o caminho do dinheiro, o passo a passo com as telas do Asaas e o cartão para colar a chave. */
/** Sem chave: só o webhook (a pessoa cria à mão no Asaas). Vê as vendas, mas não cria cobranças por aqui. */
function WatchOption() {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <section aria-labelledby="so-acompanhar" className="card-glass grid gap-3 rounded-[24px] p-5">
      <h3 id="so-acompanhar" className="text-[0.9375rem] font-semibold text-ink-50">
        Prefere não colar a chave?
      </h3>
      <p className="text-[0.8125rem] leading-relaxed text-ink-300">
        Conecte <strong className="text-ink-100">só para acompanhar</strong>: você cria um webhook no Asaas com o endereço e o token que vamos te dar, e as vendas aparecem aqui
        (gráfico, avisos no celular, lucro). Sem a chave, não dá para criar cobranças, links ou Pix pela FORGE; dá para conectar a chave depois.
      </p>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await connectWatchAction();
            if (!r.ok) setError(r.error);
          })
        }
        className={cn(buttonClass("secondary", "md"), "justify-center")}
      >
        {pending ? "Preparando…" : "Conectar só para acompanhar"}
      </button>
      {error && (
        <p role="alert" className="text-[0.8125rem] text-[#ff8f8f]">
          {error}
        </p>
      )}
    </section>
  );
}

export function ConnectAsaas() {
  return (
    <div className="grid min-w-0 gap-6 md:gap-8">
      <section className="card-glass relative grid min-w-0 gap-8 overflow-hidden rounded-[28px] p-6 md:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-center">
        <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-[radial-gradient(circle,rgb(45_255_133/0.16),transparent_65%)]" />
        <div className="relative grid gap-4">
          <p className="eyebrow text-signal">Sem intermediário</p>
          <h2 className="font-headline text-[clamp(1.75rem,3.4vw,2.6rem)] text-ink-50">
            Receba pelo seu Asaas. <span className="text-gradient-signal">A FORGE só cria a cobrança.</span>
          </h2>
          <ul className="grid gap-2.5 text-[0.875rem] text-ink-300">
            {[
              "Pix ou cartão, cobrança única (o site) ou todo mês (hospedagem e manutenção).",
              "Link, Pix copia e cola e mensagem pronta para o WhatsApp do cliente.",
              "Gráfico de vendas, vencimentos e lembretes de quem atrasou, atualizados sozinhos.",
              "Nada a mais por venda: valem só as taxas do seu plano no Asaas.",
            ].map((t) => (
              <li key={t} className="flex gap-2.5">
                <Tick className="mt-1 text-signal" />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <MoneyFlow />
      </section>

      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start lg:gap-8">
        <section aria-labelledby="passo-a-passo" className="grid min-w-0 gap-6">
          <div className="grid gap-1.5">
            <h2 id="passo-a-passo" className="text-[1.25rem] font-semibold tracking-tight text-ink-50">
              Conecte o seu Asaas em 5 passos
            </h2>
            <p className="text-[0.875rem] text-ink-300">Leva uns 2 minutos. Ainda não tem conta? Crie grátis em asaas.com e volte aqui.</p>
          </div>
          <NoWithdrawWarning />
          <ol className="relative grid min-w-0 gap-8 before:absolute before:top-2 before:bottom-2 before:left-[1.1rem] before:w-px before:bg-gradient-to-b before:from-signal/50 before:via-white/10 before:to-signal/50 max-md:before:hidden">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative grid min-w-0 gap-3 md:grid-cols-[2.25rem_minmax(0,1fr)] md:gap-5">
                <span aria-hidden="true" className="relative z-[1] grid size-9 place-items-center rounded-full border border-signal/45 bg-ink-950 text-[0.875rem] font-semibold text-signal shadow-[0_0_0_5px_#030403]">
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
                      <a href={s.image.src} target="_blank" rel="noopener" className="group block overflow-hidden rounded-2xl border border-white/10 bg-white transition-colors hover:border-signal/50">
                        <Image src={s.image.src} alt={s.image.alt} width={s.image.w} height={s.image.h} className="h-auto w-full transition-transform duration-500 group-hover:scale-[1.01]" sizes="(min-width: 1024px) 640px, 100vw" />
                      </a>
                      <figcaption className="text-[0.75rem] text-ink-400">Toque na imagem para ampliar.</figcaption>
                    </figure>
                  )}
                </div>
              </li>
            ))}
            <li className="relative grid min-w-0 gap-3 md:grid-cols-[2.25rem_minmax(0,1fr)] md:gap-5 lg:hidden">
              <span aria-hidden="true" className="relative z-[1] grid size-9 place-items-center rounded-full bg-signal text-[0.875rem] font-semibold text-void shadow-[0_0_0_5px_#030403]">
                5
              </span>
              <p className="self-center text-[0.875rem] text-ink-300">Cole a chave no cartão logo abaixo.</p>
            </li>
          </ol>
        </section>
        <div className="grid gap-4 lg:sticky lg:top-[calc(var(--header-h)_+_1.5rem)]">
          <ConnectCard />
          <WatchOption />
        </div>
      </div>
    </div>
  );
}
