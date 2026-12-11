import { routes } from "@/config/site";
import { ForgeStage } from "./forge3d/ForgeStage";
import { CtaLink } from "./ui";

/**
 * Abertura: a promessa em três tempos e a marca em 3D.
 * No computador, o palco cobre a abertura toda e o F fica à direita do texto; no celular, o F vem
 * num bloco em cima e o texto entra por cima do reflexo do chão.
 */
export function Hero() {
  return (
    <section aria-labelledby="hero-titulo" className="relative isolate overflow-hidden bg-void">
      <ForgeStage className="mt-16 h-[48svh] max-h-[28rem] min-h-[20rem] [mask-image:linear-gradient(180deg,#000_62%,transparent_98%)] sm:h-[52svh] sm:max-h-[34rem] lg:absolute lg:inset-0 lg:mt-0 lg:h-auto lg:max-h-none lg:[mask-image:none]" />

      {/* leitura do texto: escurece só o lado esquerdo do palco, e a base se funde com a próxima faixa */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden bg-[linear-gradient(90deg,#030403_0%,rgb(3_4_3/0.86)_30%,rgb(3_4_3/0.35)_48%,transparent_62%)] lg:block" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-void via-void/70 to-transparent" />

      <div className="pointer-events-none relative z-10 mx-auto flex max-w-7xl px-(--gutter) lg:min-h-[max(40rem,min(100svh,60rem))] lg:items-center">
        <div className="pointer-events-auto -mt-14 max-w-xl pb-14 sm:-mt-20 lg:mt-0 lg:max-w-[40rem] lg:pt-28 lg:pb-24">
          <p className="inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-void/50 py-1.5 pr-4 pl-1.5 text-[0.8125rem] text-ink-200 backdrop-blur-md">
            <span className="rounded-full bg-signal px-2.5 py-0.5 text-[0.6875rem] font-semibold text-void">Novo</span>
            <span>
              Prospecção, sites com IA e hospedagem<span className="hidden sm:inline"> num só lugar</span>
            </span>
          </p>

          <h1 id="hero-titulo" className="font-headline mt-7 text-[clamp(2.3rem,8.2vw,4.25rem)] text-ink-50 lg:text-[clamp(3rem,4.6vw,4.5rem)]">
            <span className="block">Ache o cliente.</span>{" "}
            <span className="block">A IA cria o site.</span>{" "}
            <span className="text-gradient-signal block pb-[0.08em]">Você fecha a venda.</span>
          </h1>

          <p className="mt-6 max-w-[34rem] text-[1.0625rem] leading-relaxed text-pretty text-ink-300 md:text-lg">
            A FORGE encontra negócios da sua cidade que ainda não têm site, monta o site deles com IA em cerca de 1 minuto e coloca no ar. Você chega
            na primeira conversa com o site do cliente pronto.
          </p>

          <div className="mt-9 flex max-w-sm flex-col items-stretch gap-3 sm:max-w-none sm:flex-row sm:items-center">
            <CtaLink href={routes.getStarted} size="lg" className="w-full sm:w-auto">
              Começar agora
            </CtaLink>
            <CtaLink href="#apresentacao" tone="glass" size="lg" arrow={false} className="w-full sm:w-auto">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="mr-2.5 inline-block size-4 -translate-y-px align-middle text-signal">
                <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor" />
              </svg>
              Assistir à apresentação
            </CtaLink>
          </div>
          <p className="mt-6 text-[0.8125rem] text-ink-400">Pix ou cartão · 7 dias para desistir · Sem fidelidade</p>
        </div>
      </div>
    </section>
  );
}
