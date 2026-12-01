import type { ReactNode } from "react";
import { SiteView } from "@/features/sites/SiteView";
import { AutoScrollSite } from "./AutoScrollSite";
import { StepBuild, StepEdit, StepFind, StepPublish } from "./mocks";
import { showcaseSites, topOf, SHOWCASE_IMAGES } from "./showcase";
import { SectionHead } from "./ui";

function Step({ n, tag, title, text, children }: { n: string; tag: string; title: string; text: string; children: ReactNode }) {
  return (
    <li className="card-glass group relative flex flex-col overflow-hidden rounded-[28px] p-6 md:p-8">
      <span aria-hidden="true" className="font-headline pointer-events-none absolute -top-6 -right-2 text-[9rem] text-white/[0.03] select-none md:text-[11rem]">
        {n}
      </span>
      <div className="relative flex items-center gap-4">
        <span className="grid size-12 place-items-center rounded-full bg-signal font-semibold text-void shadow-[0_0_0_6px_rgb(45_255_133/0.12),0_0_30px_rgb(45_255_133/0.35)]">{n}</span>
        <span className="eyebrow text-signal">{tag}</span>
      </div>
      <h3 className="font-headline relative mt-8 text-[clamp(1.75rem,2.6vw,2.375rem)] text-ink-50">{title}</h3>
      <p className="relative mt-3 max-w-md text-[0.9375rem] leading-relaxed text-ink-300">{text}</p>
      <div className="relative mt-8 h-64 md:h-72">{children}</div>
    </li>
  );
}

/** Como funciona: os 4 passos reais, cada um com a tela que a pessoa vai ver. */
export function HowItWorks() {
  const doces = showcaseSites.find((s) => s.id === "confeitaria")!;
  return (
    <section id="como-funciona" aria-labelledby="como-funciona-titulo" className="relative scroll-mt-24 px-(--gutter) py-24 md:py-32">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[600px] bg-[radial-gradient(50%_60%_at_50%_0%,rgb(12_90_50/0.35),transparent)]" />
      <div className="mx-auto max-w-7xl">
        <SectionHead
          id="como-funciona-titulo"
          eyebrow="Como funciona"
          title={
            <>
              Do primeiro contato ao <span className="text-gradient-signal">site no ar</span> em uma tarde.
            </>
          }
          text="Quatro passos, tudo dentro da FORGE. Sem programar, sem contratar designer e sem juntar cinco ferramentas diferentes."
        />
        <ol className="mt-14 grid gap-4 md:mt-20 md:grid-cols-2 md:gap-5">
          <Step n="01" tag="Encontrar" title="Ache quem ainda não tem site" text="Escolha o nicho e o bairro. A FORGE lista as empresas perto, com telefone, e mostra quem ainda não está na internet.">
            <StepFind />
          </Step>
          <Step n="02" tag="Criar" title="A IA monta o site inteiro" text="Um toque em “Começar a produzir”: a IA planeja o visual, escreve os textos e cria as fotos com o nome e o nicho do negócio.">
            <StepBuild />
          </Step>
          <Step n="03" tag="Ajustar" title="Edite clicando na página" text="Troque textos, cores e fotos direto no site, como num documento. Confirme telefone e horário com o dono antes de publicar.">
            <StepEdit
              preview={
                <AutoScrollSite className="h-full">
                  <SiteView doc={topOf(doces.doc, 3)} imageBase={SHOWCASE_IMAGES} preview />
                </AutoScrollSite>
              }
            />
          </Step>
          <Step n="04" tag="Vender" title="Publique e feche o cliente" text="Ponha no ar com a hospedagem da FORGE ou baixe para a Vercel ou a Cloudflare. O Agente escreve a proposta e a mensagem.">
            <StepPublish />
          </Step>
        </ol>
      </div>
    </section>
  );
}
