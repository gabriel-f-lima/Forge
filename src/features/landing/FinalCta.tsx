import { routes } from "@/config/site";
import { CtaLink } from "./ui";

/** Chamada final: a frase da venda e o botão. */
export function FinalCta() {
  return (
    <section aria-labelledby="cta-titulo" className="px-(--gutter) pb-24 md:pb-32">
      <div className="bg-glow grain relative isolate mx-auto max-w-7xl overflow-hidden rounded-[40px] border border-white/10 bg-void px-6 py-24 text-center md:py-36">
        {/* malha de pontos que acende no centro (a "malha" da FORGE) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(circle,rgb(244_247_245/0.13)_1.2px,transparent_1.4px)] bg-[size:20px_20px] [mask-image:radial-gradient(60%_70%_at_50%_55%,#000,transparent)]"
        />
        <div aria-hidden="true" className="absolute inset-x-[20%] bottom-0 -z-10 h-1/2 rounded-full bg-signal/30 blur-[120px]" />
        <h2 id="cta-titulo" className="font-headline relative mx-auto max-w-5xl text-[clamp(2.6rem,7vw,6.25rem)] text-ink-50">
          Seu próximo cliente <span className="text-gradient-signal">ainda não tem site.</span>
        </h2>
        <p className="relative mx-auto mt-6 max-w-xl text-[1.0625rem] leading-relaxed text-ink-300 md:text-lg">
          Encontre ele hoje, mostre o site pronto amanhã. Comece em poucos minutos, com 7 dias para desistir.
        </p>
        <div className="relative mx-auto mt-10 flex max-w-sm flex-col items-stretch gap-3 sm:max-w-none sm:flex-row sm:items-center sm:justify-center">
          <CtaLink href={routes.getStarted} size="lg" className="w-full sm:w-auto">
            Começar agora
          </CtaLink>
          <CtaLink href={routes.plans} tone="glass" size="lg" className="w-full sm:w-auto">
            Ver planos
          </CtaLink>
        </div>
      </div>
    </section>
  );
}
