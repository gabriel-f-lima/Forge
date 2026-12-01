import { LogoMark } from "@/components/ui/Logo";
import { routes } from "@/config/site";
import { SiteView } from "@/features/sites/SiteView";
import { cn } from "@/lib/utils/cn";
import { AutoScrollSite } from "./AutoScrollSite";
import { LoadNear } from "./LoadNear";
import { heroSite, SHOWCASE_IMAGES } from "./showcase";
import { BrowserFrame, CtaLink } from "./ui";

function Check({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-3.5", className)}>
      <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Cartão de prospecção: empresas perto, quem não tem site em destaque. */
function ProspectCard({ className, compact = false }: { className?: string; compact?: boolean }) {
  const rows = [
    { name: "Lume Pizzaria", dist: "350 m", site: false, on: true },
    { name: "Osteria Fiori", dist: "900 m", site: false },
    { name: "Bistrô Alecrim", dist: "1,4 km", site: true },
  ];
  return (
    <div className={cn("card-glass rounded-2xl p-3.5 text-left", className)}>
      <div className="flex items-center justify-between gap-3 px-1">
        <p className="flex items-center gap-2 text-[0.75rem] font-semibold text-ink-50">
          <span aria-hidden="true" className="grid size-5 place-items-center rounded-md bg-signal/15 text-signal">
            <svg viewBox="0 0 16 16" className="size-3">
              <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="8" cy="8" r="2" fill="currentColor" />
            </svg>
          </span>
          Prospecção
        </p>
        <span className={cn("text-[0.625rem] text-ink-400", compact && "hidden")}>Restaurantes · Centro</span>
      </div>
      <ul className="mt-3 grid gap-1">
        {rows.map((r) => (
          <li key={r.name} className={cn("flex items-center justify-between gap-2 rounded-xl px-2.5 py-2", r.on ? "bg-white/[0.06]" : "")}>
            <span className="min-w-0">
              <span className="block truncate text-[0.75rem] font-medium text-ink-50">{r.name}</span>
              <span className="block text-[0.625rem] text-ink-400">{r.dist}</span>
            </span>
            <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[0.625rem] font-semibold", r.site ? "bg-white/[0.06] text-ink-400" : "bg-signal/15 text-signal")}>
              {r.site ? "Tem site" : "Sem site"}
            </span>
          </li>
        ))}
      </ul>
      <p className="btn-forge mt-2.5 flex w-full py-2 text-[0.6875rem] [--cut:5px]">Começar a produzir</p>
    </div>
  );
}

/** Cartão da IA trabalhando: as etapas reais da geração. */
function BuildCard({ className }: { className?: string }) {
  return (
    <div className={cn("card-glass rounded-2xl p-4 text-left", className)}>
      <p className="flex items-center justify-between text-[0.75rem] font-semibold text-ink-50">
        Gerando o site
        <span className="rounded-full bg-signal/15 px-2 py-0.5 text-[0.625rem] text-signal">IA</span>
      </p>
      <ul className="mt-3 grid gap-2">
        {["Visual planejado", "Textos escritos", "Fotos geradas"].map((s) => (
          <li key={s} className="flex items-center gap-2 text-[0.75rem] text-ink-200">
            <span className="grid size-4 place-items-center rounded-full bg-signal text-void">
              <Check className="size-2.5" />
            </span>
            {s}
          </li>
        ))}
      </ul>
      <div className="mt-3.5 h-1 overflow-hidden rounded-full bg-white/10">
        <div className="h-full w-full rounded-full bg-gradient-to-r from-signal-dim to-signal" />
      </div>
      <p className="mt-2 text-[0.625rem] text-ink-400">pronto em cerca de 1 minuto</p>
    </div>
  );
}

function LiveCard({ className }: { className?: string }) {
  return (
    <div className={cn("card-glass rounded-2xl p-3.5 text-left", className)}>
      <p className="flex items-center gap-2 text-[0.75rem] font-semibold text-ink-50">
        <span aria-hidden="true" className="relative flex size-2">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-signal opacity-60" />
          <span className="relative inline-flex size-2 rounded-full bg-signal" />
        </span>
        Site no ar
      </p>
      <p className="mt-1.5 truncate font-mono text-[0.625rem] text-ink-300">forgebuild.com.br/sites/{heroSite.slug}</p>
    </div>
  );
}

function AgentCard({ className }: { className?: string }) {
  return (
    <div className={cn("card-glass flex gap-3 rounded-2xl p-3.5 text-left", className)}>
      <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-ink-800">
        <LogoMark size={14} />
      </span>
      <span className="min-w-0">
        <span className="block text-[0.75rem] font-semibold text-ink-50">Agente FORGE</span>
        <span className="mt-0.5 block text-[0.6875rem] leading-snug text-ink-300">Proposta e mensagem para o WhatsApp prontas. Quer revisar o preço?</span>
      </span>
    </div>
  );
}

/** Abertura: promessa em três tempos e o produto funcionando. */
export function Hero() {
  return (
    <section aria-labelledby="hero-titulo" className="bg-glow grain relative isolate overflow-hidden px-(--gutter) pt-32 pb-24 md:pt-44 md:pb-32">
      <div aria-hidden="true" className="bg-lines pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(180deg,#000_30%,transparent_95%)]" />

      <div className="relative mx-auto max-w-7xl text-center">
        <p className="inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] py-1.5 pr-4 pl-1.5 text-[0.8125rem] text-ink-200 backdrop-blur-md">
          <span className="rounded-full bg-signal px-2.5 py-0.5 text-[0.6875rem] font-semibold text-void">Novo</span>
          Prospecção, sites com IA e hospedagem<span className="hidden sm:inline"> num só lugar</span>
        </p>

        <h1 id="hero-titulo" className="font-headline mx-auto mt-8 max-w-6xl text-[clamp(2.3rem,8.2vw,7.5rem)] text-ink-50">
          <span className="block">Ache o cliente.</span>{" "}
          <span className="block">A IA cria o site.</span>{" "}
          <span className="text-gradient-signal block pb-[0.08em]">Você fecha a venda.</span>
        </h1>

        <p className="mx-auto mt-8 max-w-2xl text-[1.0625rem] leading-relaxed text-pretty text-ink-300 md:text-xl">
          A FORGE encontra negócios da sua cidade que ainda não têm site, monta o site deles com IA em cerca de 1 minuto e coloca no ar. Você chega
          na primeira conversa com o site do cliente pronto.
        </p>

        <div className="mx-auto mt-10 flex max-w-sm flex-col items-stretch gap-3 sm:max-w-none sm:flex-row sm:items-center sm:justify-center">
          <CtaLink href={routes.getStarted} size="lg" className="w-full sm:w-auto">
            Começar agora
          </CtaLink>
          <CtaLink href="#como-funciona" tone="glass" size="lg" className="w-full sm:w-auto">
            Ver como funciona
          </CtaLink>
        </div>
        <p className="mt-6 text-[0.8125rem] text-ink-400">Pix ou cartão · 7 dias para desistir · Sem fidelidade</p>
      </div>

      {/* palco: o site de um cliente sendo feito */}
      <div className="relative mx-auto mt-16 max-w-6xl md:mt-24">
        <div aria-hidden="true" className="absolute inset-x-[12%] top-[8%] -z-10 h-[75%] rounded-full bg-signal/25 blur-[110px]" />
        <BrowserFrame url={`forgebuild.com.br/sites/${heroSite.slug}`} className="relative mx-auto w-full max-w-4xl">
          <LoadNear>
            <AutoScrollSite auto time={26} className="aspect-[16/10] bg-white">
              <SiteView doc={heroSite.doc} imageBase={SHOWCASE_IMAGES} preview />
            </AutoScrollSite>
          </LoadNear>
        </BrowserFrame>

        <div className="float-slow absolute top-[12%] -left-1 z-10 hidden w-64 md:block xl:-left-6" data-delay="0">
          <ProspectCard />
        </div>
        <div className="float-slow absolute top-[6%] -right-1 z-10 hidden w-56 lg:block xl:-right-4" data-delay="1">
          <BuildCard />
        </div>
        <div className="float-slow absolute -right-1 bottom-[14%] z-10 hidden w-60 md:block xl:right-2" data-delay="2">
          <LiveCard />
        </div>
        <div className="float-slow absolute -bottom-9 left-[3%] z-10 hidden w-72 lg:block" data-delay="1">
          <AgentCard />
        </div>

        {/* celular: dois cartões em camadas sobre a moldura */}
        <div className="relative z-10 -mt-14 px-1 md:hidden">
          <ProspectCard className="w-[80%] p-3" compact />
          <LiveCard className="relative -mt-2 ml-auto w-[62%]" />
        </div>
      </div>
    </section>
  );
}
