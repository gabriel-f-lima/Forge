import { routes } from "@/config/site";
import { SiteView } from "@/features/sites/SiteView";
import { AutoScrollSite } from "./AutoScrollSite";
import { LoadNear } from "./LoadNear";
import { type ShowcaseSite, showcaseSites, topOf, SHOWCASE_IMAGES } from "./showcase";
import { CtaLink, SectionHead } from "./ui";

function SiteCard({ site, hidden }: { site: ShowcaseSite; hidden?: boolean }) {
  return (
    // O site de exemplo tem <a> próprios (sem destino): o link do cartão fica por cima, não em volta (a dentro de a quebra o HTML).
    <figure className="group relative w-[300px] shrink-0 md:w-[440px]">
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-ink-950 shadow-[0_30px_80px_-40px_rgb(0_0_0/0.9)] transition-[transform,border-color] duration-500 ease-(--ease-forge) group-hover:-translate-y-1 group-hover:border-signal/40">
        <div className="flex items-center gap-1.5 border-b border-white/8 bg-ink-900 px-3 py-2">
          <i className="block size-2 rounded-full bg-white/15" />
          <i className="block size-2 rounded-full bg-white/15" />
          <i className="block size-2 rounded-full bg-white/15" />
          <span className="ml-2 truncate font-mono text-[0.625rem] text-ink-400">/exemplos/{site.slug}</span>
          <span className="ml-auto shrink-0 text-[0.625rem] text-ink-400 transition-colors group-hover:text-signal">Ver inteiro →</span>
        </div>
        <AutoScrollSite className="aspect-[16/10]">
          <SiteView doc={topOf(site.doc)} imageBase={SHOWCASE_IMAGES} preview />
        </AutoScrollSite>
      </div>
      <figcaption className="mt-3 flex items-center justify-between gap-3 px-1 text-[0.8125rem]">
        <span className="truncate font-medium text-ink-100 group-hover:text-ink-50">{site.name}</span>
        <span className="shrink-0 rounded-full border border-white/10 px-2.5 py-0.5 text-[0.6875rem] text-ink-400">{site.label}</span>
      </figcaption>
      {/* <a> e não <Link>: o exemplo abre carregando do zero, sempre no topo (o vídeo da abertura começa do 1º quadro) */}
      <a
        href={`/exemplos/${site.slug}`}
        tabIndex={hidden ? -1 : undefined}
        aria-label={`Ver o site de exemplo ${site.name} (${site.label}) inteiro`}
        className="absolute inset-0 z-10 rounded-2xl outline-offset-4"
      />
    </figure>
  );
}

function Row({ sites, reverse = false, speed }: { sites: ShowcaseSite[]; reverse?: boolean; speed: string }) {
  return (
    <div className="marquee overflow-hidden">
      <div className="marquee-track gap-5 pr-5" data-reverse={reverse ? "" : undefined} style={{ ["--marquee-speed" as string]: speed }}>
        {[...sites, ...sites].map((s, i) => (
          <div key={`${s.id}-${i}`} aria-hidden={i >= sites.length ? true : undefined}>
            <SiteCard site={s} hidden={i >= sites.length} />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Galeria: sites montados pelo mesmo motor que monta os sites dos clientes. */
export function Gallery() {
  const half = Math.ceil(showcaseSites.length / 2);
  return (
    <section id="sites" aria-labelledby="sites-titulo" className="relative scroll-mt-24 overflow-hidden py-24 md:py-32">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/3 -z-10 h-2/3 bg-[radial-gradient(45%_50%_at_50%_50%,rgb(12_90_50/0.4),transparent)]" />
      <div className="px-(--gutter)">
        <SectionHead
          id="sites-titulo"
          eyebrow="Sites feitos na FORGE"
          title={
            <>
              Um site com a cara de cada negócio. <span className="text-ink-400">Em cerca de 1 minuto.</span>
            </>
          }
          text="A IA escolhe paleta, fontes e seções pelo tipo de negócio e escreve os textos com o nome do cliente. Você ajusta o que quiser antes de publicar."
        />
      </div>
      <LoadNear className="mt-14 grid gap-6 md:mt-20">
        <Row sites={showcaseSites.slice(0, half)} speed="70s" />
        <Row sites={showcaseSites.slice(half)} reverse speed="80s" />
      </LoadNear>
      <div className="mt-12 grid justify-items-center gap-4 px-(--gutter) text-center">
        <CtaLink href={routes.getStarted}>Criar o primeiro site</CtaLink>
        <p className="text-[0.8125rem] text-ink-400">Exemplos com negócios fictícios, montados pelo criador de sites da FORGE. Toque em um para ver o site inteiro.</p>
      </div>
    </section>
  );
}
