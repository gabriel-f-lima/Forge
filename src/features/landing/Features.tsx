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
  const sites = showcaseSites.slice(0, 3).map((s) => s.slug);
  return (
    <div className="grid grid-cols-1 gap-2">
      {sites.map((s) => (
        <div key={s} className="flex min-w-0 items-center gap-3 rounded-xl border border-white/8 bg-void/40 px-3.5 py-2.5">
          <span aria-hidden="true" className="size-2 rounded-full bg-signal shadow-[0_0_10px_rgb(45_255_133/0.8)]" />
          <span className="min-w-0 truncate font-mono text-[0.6875rem] text-ink-200">forgebuild.com.br/sites/{s}</span>
          <span className="ml-auto shrink-0 text-[0.625rem] whitespace-nowrap text-signal">no ar</span>
        </div>
      ))}
    </div>
  );
}

/** Recursos: o resto do que vem no plano, cada um levando à sua área. */
export function Features() {
  const from = Math.min(...hostingPackages.map((p) => p.price));
  return (
    <section id="recursos" aria-labelledby="recursos-titulo" className="relative scroll-mt-24 px-(--gutter) py-24 md:py-32">
      <div className="mx-auto max-w-7xl">
        <SectionHead
          id="recursos-titulo"
          eyebrow="Tudo o que vem junto"
          title="Não é só um criador de sites."
          text="Um copiloto com IA, guias práticos, a stack certa para cada projeto e onde deixar tudo no ar. Para vender sites hoje e construir o seu produto amanhã."
        />
        <div className="mt-14 grid gap-4 md:mt-20 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
          <Tile
            href="/agente"
            tag="Agente FORGE"
            title="Um copiloto que conhece os seus sites"
            text="Propostas, preço, roteiro de abordagem e mensagens. Ele lê o site do cliente antes de responder."
            className="md:col-span-2"
          >
            <AgentVisual />
          </Tile>
          <Tile href="/biblioteca" tag="Biblioteca" title="Guias práticos, sem enrolação" text="Passo a passo com código comentado e playgrounds para testar na hora.">
            <LibraryVisual />
          </Tile>
          <Tile href="/stack-builder" tag="Stack Builder" title="A stack certa e quanto custa" text="Seis perguntas e sai a arquitetura, o custo mensal e o roteiro do seu projeto.">
            <StackVisual />
          </Tile>
          <Tile href="/ferramentas" tag="Ferramentas" title={`${CATALOG.length} ferramentas escolhidas a dedo`} text="O que cada uma faz, quanto custa e qual usar em cada tipo de projeto.">
            <ToolsVisual />
          </Tile>
          <Tile href="/planos#hospedagem" tag="Hospedagem" title="Sites no ar com um clique" text={`Endereço próprio, HTTPS e cache inclusos. Pacotes a partir de R$ ${from} por mês; o plano Forge já inclui 2 sites.`}>
            <HostingVisual />
          </Tile>
        </div>
      </div>
    </section>
  );
}
