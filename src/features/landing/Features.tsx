import Link from "next/link";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/ui/Logo";
import { libraryDocs } from "@/content/library";
import { hostingPackages } from "@/data/plans";
import { CATALOG } from "@/features/tools/catalog";
import { cn } from "@/lib/utils/cn";
import { showcaseSites } from "./showcase";
import { SlideArrow } from "@/components/ui/PixelArrow";
import { SectionHead } from "./ui";

function Tile({ href, tag, title, text, className, children }: { href: string; tag: string; title: string; text: string; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={cn("card-glass group relative flex flex-col overflow-hidden rounded-[28px] p-6 transition-colors hover:border-white/15 md:p-8", className)}>
      <div className="flex items-start justify-between gap-4">
        <p className="eyebrow text-signal">{tag}</p>
        <span className="grid h-9 shrink-0 place-items-center px-1 text-ink-400 transition-colors group-hover:text-signal">
          <SlideArrow className="[&_svg]:size-[15px]" />
        </span>
      </div>
      <h3 className="font-headline mt-6 text-[clamp(1.6rem,2.3vw,2.125rem)] text-ink-50">{title}</h3>
      <p className="mt-3 max-w-md text-[0.9375rem] leading-relaxed text-ink-300">{text}</p>
      <div className="mt-8 min-w-0 flex-1">{children}</div>
    </Link>
  );
}

function AgentVisual() {
  return (
    <div className="grid gap-3 rounded-2xl border border-white/8 bg-void/60 p-4">
      <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-ink-800 px-4 py-2.5 text-[0.8125rem] text-ink-100">Quanto cobro por um site para uma barbearia do bairro?</p>
      <div className="flex max-w-[92%] gap-3">
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-ink-800">
          <LogoMark size={12} />
        </span>
        <div className="grid gap-2 rounded-2xl rounded-tl-md bg-white/[0.04] px-4 py-3 text-[0.8125rem] leading-relaxed text-ink-200">
          <p>
            Ofereça em duas partes: <strong className="text-ink-50">criação do site</strong> (pagamento único) e{" "}
            <strong className="text-ink-50">hospedagem com ajustes</strong> (mensal). Li o site da Ofício Barbearia: dá para destacar o agendamento pelo WhatsApp.
          </p>
          <p className="flex flex-wrap gap-1.5 pt-1">
            {["Proposta pronta", "Mensagem de abordagem", "Roteiro de ligação"].map((c) => (
              <span key={c} className="rounded-full border border-signal/40 px-2.5 py-0.5 text-[0.6875rem] text-signal">
                {c}
              </span>
            ))}
          </p>
        </div>
      </div>
    </div>
  );
}

function LibraryVisual() {
  const docs = libraryDocs.filter((d) => d.status === "publicado").slice(0, 4);
  return (
    <ul className="grid grid-cols-1 gap-2">
      {docs.map((d, i) => (
        <li key={d.slug} className={cn("flex min-w-0 items-center justify-between gap-3 rounded-xl border border-white/8 px-3.5 py-3", i === 0 ? "bg-white/[0.05]" : "bg-void/40")}>
          <span className="min-w-0 truncate text-[0.8125rem] text-ink-100">{d.title}</span>
          <span className="shrink-0 font-mono text-[0.625rem] text-ink-400">{d.minutes} min</span>
        </li>
      ))}
    </ul>
  );
}

function StackVisual() {
  const col = (title: string, items: string[], hi = false) => (
    <div className="grid content-center gap-2">
      <p className="font-mono text-[0.625rem] tracking-[0.14em] text-ink-400 uppercase">{title}</p>
      {items.map((i) => (
        <span key={i} className={cn("rounded-lg border px-2 py-1.5 text-center text-[0.6875rem]", hi ? "border-signal/50 bg-signal/10 text-ink-50" : "border-white/10 bg-void/50 text-ink-200")}>
          {i}
        </span>
      ))}
    </div>
  );
  return (
    <div className="relative grid grid-cols-3 gap-5 rounded-2xl border border-white/8 bg-void/50 p-4">
      <svg aria-hidden="true" className="absolute inset-0 size-full text-white/15" preserveAspectRatio="none" viewBox="0 0 300 120">
        <path d="M95 60 H 110 M190 45 H 205 M190 80 H 205" stroke="currentColor" strokeWidth="1.2" />
      </svg>
      {col("Quem usa", ["Cliente", "Admin"])}
      {col("Seu produto", ["Next.js", "Supabase"], true)}
      {col("Serviços", ["Asaas", "Resend"])}
    </div>
  );
}

function ToolsVisual() {
  const names = CATALOG.slice(0, 14).map((t) => t.name);
  return (
    <div className="flex flex-wrap gap-1.5">
      {names.map((n, i) => (
        <span key={n} className={cn("rounded-full border px-3 py-1 text-[0.75rem]", i % 5 === 0 ? "border-signal/40 bg-signal/10 text-signal" : "border-white/10 text-ink-200")}>
          {n}
        </span>
      ))}
      <span className="rounded-full px-3 py-1 text-[0.75rem] text-ink-400">+{CATALOG.length - 14}</span>
    </div>
  );
}

function HostingVisual() {
  const sites = showcaseSites.slice(0, 2).map((s) => s.slug);
  return (
    <div className="grid grid-cols-1 gap-2">
      {sites.map((s) => (
        <div key={s} className="flex min-w-0 items-center gap-3 rounded-xl border border-white/8 bg-void/40 px-3.5 py-2.5">
          <span aria-hidden="true" className="size-2 rounded-full bg-signal shadow-[0_0_10px_rgb(45_255_133/0.8)]" />
          <span className="min-w-0 truncate font-mono text-[0.6875rem] text-ink-200">forgebuild.com.br/sites/{s}</span>
          <span className="ml-auto shrink-0 text-[0.625rem] whitespace-nowrap text-signal">no ar</span>
        </div>
      ))}
      <div className="flex min-w-0 items-center gap-3 rounded-xl border border-signal/30 bg-signal/[0.06] px-3.5 py-2.5">
        <span aria-hidden="true" className="grid size-4 shrink-0 place-items-center rounded bg-signal/20 text-[0.5625rem] font-bold text-signal">V</span>
        <span className="min-w-0 truncate font-mono text-[0.6875rem] text-ink-100">forgebuild.com.br/vitrine/seu-nome</span>
        <span className="ml-auto shrink-0 text-[0.625rem] whitespace-nowrap text-ink-300">seu portfólio</span>
      </div>
    </div>
  );
}

/** Funil em miniatura: colunas por etapa e a dica do dia para um cliente. */
function FunnelVisual() {
  const cols: { label: string; items: { name: string; sub: string; tone?: "site" | "won" | "late" }[] }[] = [
    { label: "Contato", items: [{ name: "Doceria da Lu", sub: "Confeitaria · sem site" }, { name: "Ótica Visão", sub: "Centro", tone: "late" }] },
    { label: "Site", items: [{ name: "Pet Shop Amigo", sub: "site em rascunho", tone: "site" }] },
    { label: "Proposta", items: [{ name: "Barbearia Navalha", sub: "R$ 900 · site no ar", tone: "site" }] },
    { label: "Fechado", items: [{ name: "Hamburgueria Brasa", sub: "R$ 1.500 recebido", tone: "won" }] },
  ];
  return (
    <div className="grid gap-3">
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/8 bg-void/50 p-3 sm:grid-cols-4">
        {cols.map((c) => (
          <div key={c.label} className="grid content-start gap-2">
            <p className="flex items-center justify-between px-1 font-mono text-[0.625rem] tracking-[0.14em] text-ink-400 uppercase">
              {c.label}
              <span className="text-ink-500">{c.items.length}</span>
            </p>
            {c.items.map((it) => (
              <div key={it.name} className={cn("rounded-xl border px-2.5 py-2", it.tone === "won" ? "border-signal/30 bg-signal/[0.06]" : "border-white/10 bg-ink-900/80")}>
                <p className="truncate text-[0.75rem] font-medium text-ink-50">{it.name}</p>
                <p className={cn("truncate text-[0.625rem]", it.tone === "won" ? "text-signal" : it.tone === "late" ? "text-[#ff8f8f]" : "text-ink-400")}>
                  {it.tone === "late" ? "tarefa atrasada" : it.sub}
                </p>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-white/8 bg-white/[0.03] px-3.5 py-3">
        <span aria-hidden="true" className="mt-1 size-2 shrink-0 rounded-full bg-warn shadow-[0_0_8px_rgb(255_201_77/0.6)]" />
        <p className="min-w-0 text-[0.75rem] leading-relaxed text-ink-200">
          <span className="font-semibold text-warn uppercase">Agora</span> · Proposta da Barbearia Navalha há 4 dias sem resposta. Retome com algo novo.{" "}
          <span className="font-medium text-signal">Pedir a mensagem ao Agente →</span>
        </p>
      </div>
    </div>
  );
}

/** Cobranças em miniatura: Pix, cartão e mensalidade, com o dinheiro indo para a conta da pessoa. */
function ChargesVisual() {
  const rows = [
    { name: "Pizzaria Bella Napoli", kind: "Pix · criação do site", value: "R$ 900,00", status: "Pago", on: true },
    { name: "Studio Aurora", kind: "Cartão · todo mês", value: "R$ 39,00", status: "Assinatura", on: true },
    { name: "Barbearia Navalha", kind: "Pix", value: "R$ 450,00", status: "Vence amanhã", on: false },
  ];
  return (
    <div className="grid gap-2">
      {rows.map((r) => (
        <div key={r.name} className="flex min-w-0 items-center gap-3 rounded-xl border border-white/8 bg-void/40 px-3.5 py-2.5">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.75rem] font-medium text-ink-50">{r.name}</p>
            <p className="truncate text-[0.625rem] text-ink-400">{r.kind}</p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[0.75rem] font-semibold text-ink-50 tabular-nums">{r.value}</p>
            <p className={cn("text-[0.625rem]", r.on ? "text-signal" : "text-warn")}>{r.status}</p>
          </div>
        </div>
      ))}
      <p className="px-1 pt-1 text-[0.6875rem] text-ink-400">O dinheiro cai direto na sua conta Asaas.</p>
    </div>
  );
}

/** Recursos: o resto do que vem no plano (funil, cobranças, Agente…), cada um levando à sua área. */
export function Features() {
  const from = Math.min(...hostingPackages.map((p) => p.price));
  return (
    <section id="recursos" aria-labelledby="recursos-titulo" className="relative scroll-mt-24 px-(--gutter) py-24 md:py-32">
      <div className="mx-auto max-w-7xl">
        <SectionHead
          id="recursos-titulo"
          eyebrow="Tudo o que vem junto"
          title="Não é só um criador de sites."
          text="Funil de clientes, cobrança pelo seu Asaas, um copiloto com IA e onde deixar tudo no ar. Para vender sites hoje e construir o seu produto amanhã."
        />
        <div className="mt-14 grid gap-4 md:mt-20 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
          <Tile
            href="/funil"
            tag="Funil de clientes"
            title="Cada cliente num cartão, até o pagamento"
            text="Avança sozinho quando você publica o site e quando a cobrança é paga. Para cada cliente, uma dica do próximo passo e a mensagem escrita pelo Agente."
            className="md:col-span-2"
          >
            <FunnelVisual />
          </Tile>
          <Tile href="/cobrancas" tag="Cobranças" title="Cobre por Pix, cartão ou todo mês" text="Link de pagamento e mensagem pronta para o WhatsApp. A FORGE cria a cobrança; você recebe sem intermediário.">
            <ChargesVisual />
          </Tile>
          <Tile href="/biblioteca" tag="Biblioteca" title="Guias práticos, sem enrolação" text="Passo a passo com código comentado e playgrounds para testar na hora.">
            <LibraryVisual />
          </Tile>
          <Tile
            href="/agente"
            tag="Agente FORGE"
            title="Um copiloto que conhece os seus sites"
            text="Propostas, preço, roteiro de abordagem e mensagens. Ele lê o site do cliente antes de responder."
            className="md:col-span-2"
          >
            <AgentVisual />
          </Tile>
          <Tile href="/stack-builder" tag="Stack Builder" title="A stack certa e quanto custa" text="Seis perguntas e sai a arquitetura, o custo mensal e o roteiro do seu projeto.">
            <StackVisual />
          </Tile>
          <Tile href="/ferramentas" tag="Ferramentas" title={`${CATALOG.length} ferramentas escolhidas a dedo`} text="O que cada uma faz, quanto custa e qual usar em cada tipo de projeto.">
            <ToolsVisual />
          </Tile>
          <Tile className="md:col-span-2 lg:col-span-1" href="/planos#hospedagem" tag="Hospedagem e vitrine" title="Sites no ar com um clique" text={`Endereço próprio, HTTPS e cache inclusos, a partir de R$ ${from} por mês (o plano Forge já inclui 2 sites). E uma vitrine pública para mostrar o seu trabalho.`}>
            <HostingVisual />
          </Tile>
        </div>
      </div>
    </section>
  );
}
