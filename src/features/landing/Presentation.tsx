import { Eyebrow } from "./ui";
import { VideoStage } from "./VideoStage";

/** Apresentação: o vídeo de como usar a FORGE, no lugar onde antes ficava o site de exemplo. */
export function Presentation() {
  return (
    <section id="apresentacao" aria-labelledby="apresentacao-titulo" className="relative scroll-mt-20 bg-void px-(--gutter) pt-6 pb-16 md:pt-10 md:pb-24">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto grid max-w-5xl gap-5 lg:grid-cols-[1fr_19rem] lg:items-end lg:gap-10">
          <div className="grid gap-5">
            <Eyebrow>Apresentação</Eyebrow>
            <h2 id="apresentacao-titulo" className="font-headline text-[clamp(2rem,3.5vw,3.125rem)] text-ink-50">
              <span className="md:block">Veja a FORGE funcionando,</span> <span className="text-ink-400 md:block">do mapa até a venda.</span>
            </h2>
          </div>
          <p className="max-w-md text-[0.9375rem] leading-relaxed text-pretty text-ink-300 lg:pb-1.5">
            A busca de clientes no mapa, o site criado pela IA, a publicação, o funil e a cobrança. Tudo em menos de 2 minutos.
          </p>
        </div>

        <div className="mt-10 md:mt-14">
          <VideoStage />
        </div>
      </div>
    </section>
  );
}
