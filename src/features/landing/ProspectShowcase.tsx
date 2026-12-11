import { routes } from "@/config/site";
import { prospectPlans } from "@/data/plans";
import { formatPlanPrice } from "@/domain/plans";
import { cn } from "@/lib/utils/cn";
import { CityMap, LeadCard, MAP_COUNTS } from "./CityMap";
import { MapReveal } from "./MapReveal";
import { CtaLink, SectionHead } from "./ui";

const glass = "rounded-2xl border border-white/10 bg-[#070a08]/80 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.9)] backdrop-blur-md";
const from = formatPlanPrice(prospectPlans[0]);

const LEGEND = [
  { c: "#2dff85", t: "Boa chance" },
  { c: "#ffc94d", t: "Chance média" },
  { c: "#7d8781", t: "Chance baixa" },
];

const POINTS = [
  { t: "A chance, com o motivo", d: "Cada empresa vem com a chance de fechar e o porquê: sem site, tem WhatsApp, está perto de você." },
  { t: "Mais de uma área por busca", d: "Divida um bairro grande em áreas menores para achar mais empresas. No Avançado, toque no mapa para escolher." },
  { t: "Do pino à conversa", d: "O WhatsApp abre com a mensagem pronta. Nos planos com IA, um toque começa o site do cliente." },
];

function Field({ label, value, icon }: { label: string; value: string; icon: "busca" | "local" }) {
  return (
    <div className="grid gap-1.5">
      <span className="text-[0.625rem] font-semibold tracking-[0.14em] text-ink-400 uppercase">{label}</span>
      <span className="flex items-center gap-2 rounded-xl border border-white/10 bg-void/70 px-3 py-2 text-[0.8125rem] text-ink-100">
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 shrink-0 text-signal">
          {icon === "busca" ? (
            <path d="M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10Zm3.6-1.4L14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          ) : (
            <path d="M8 14.5s5-4.4 5-8.2A5 5 0 0 0 3 6.3c0 3.8 5 8.2 5 8.2Zm0-6.3a1.9 1.9 0 1 0 0-3.8 1.9 1.9 0 0 0 0 3.8Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
          )}
        </svg>
        {value}
      </span>
    </div>
  );
}

/** Prospecção em destaque: o mapa grande com a busca acontecendo e o que cada parte faz. */
export function ProspectShowcase() {
  return (
    <section id="prospeccao" aria-labelledby="prospeccao-titulo" className="relative scroll-mt-24 px-(--gutter) py-24 md:py-32">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <SectionHead
            align="left"
            id="prospeccao-titulo"
            eyebrow="Prospecção"
            title={
              <>
                Veja no mapa quem precisa de um site. <span className="text-ink-400">E chame primeiro.</span>
              </>
            }
            text="Escolha o nicho e o bairro. A FORGE marca quem ainda não tem site, quem tem WhatsApp e a chance de fechar de cada um."
          />
          <div className="grid gap-2.5 lg:justify-items-end lg:pb-2">
            <CtaLink href={`${routes.plans}#prospeccao`} size="lg" className="w-full sm:w-auto">
              Começar só com a prospecção
            </CtaLink>
            <p className="text-[0.8125rem] text-ink-400 lg:text-right">A partir de {from} por mês · sem fidelidade</p>
          </div>
        </div>

        <MapReveal className="relative mt-12 md:mt-16">
          <div aria-hidden="true" className="absolute inset-x-[8%] top-[12%] -z-10 h-[80%] rounded-full bg-signal/15 blur-[120px]" />
          <div className="relative h-[28rem] overflow-hidden rounded-[22px] border border-white/10 bg-void shadow-[0_40px_120px_-30px_rgb(0_0_0/0.95)] sm:h-[34rem] md:rounded-[30px] lg:h-[40rem]">
            <CityMap uid="vitrine" view="0 40 1200 760" card />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_55%,transparent_45%,rgb(3_4_3/0.75)_100%)]" />

            {/* busca */}
            <div aria-hidden="true" className={cn(glass, "absolute top-4 left-4 hidden w-64 gap-3.5 p-4 md:grid lg:top-6 lg:left-6 lg:w-72")}>
              <div className="flex items-center justify-between">
                <span className="text-[0.8125rem] font-semibold text-ink-50">Nova busca</span>
                <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[0.625rem] text-ink-300">2 áreas</span>
              </div>
              <Field label="O que buscar" value="Restaurantes" icon="busca" />
              <Field label="Onde buscar" value="Centro e Jardim Europa" icon="local" />
              <span className="btn-forge flex py-2 text-[0.75rem] [--cut:6px]">Buscar nas 2 áreas</span>
              <span className="text-[0.6875rem] text-ink-400">Usou 2 requisições · 98 restantes no mês</span>
            </div>
            {/* celular: a busca numa linha */}
            <p aria-hidden="true" className={cn(glass, "absolute top-3 right-3 left-3 flex items-center gap-2 px-3.5 py-2.5 text-[0.8125rem] text-ink-100 md:hidden")}>
              <span className="size-1.5 rounded-full bg-signal" />
              Restaurantes · Centro · 5 km
            </p>

            {/* resumo da busca */}
            <div aria-hidden="true" className={cn(glass, "absolute top-4 right-4 hidden grid-cols-3 divide-x divide-white/10 py-3 sm:grid lg:top-6 lg:right-6")}>
              {[
                { v: MAP_COUNTS.all, t: "encontradas" },
                { v: MAP_COUNTS.noSite, t: "sem site", on: true },
                { v: MAP_COUNTS.whats, t: "com WhatsApp" },
              ].map((c) => (
                <span key={c.t} className="grid gap-1 px-4 lg:px-5">
                  <span className="font-headline text-[1.375rem] leading-none text-ink-50 lg:text-[1.75rem]">{c.v}</span>
                  <span className={cn("text-[0.6875rem]", c.on ? "text-signal" : "text-ink-400")}>{c.t}</span>
                </span>
              ))}
            </div>

            {/* zoom */}
            <div aria-hidden="true" className={cn(glass, "absolute top-1/2 right-4 hidden -translate-y-1/2 flex-col p-1 lg:right-6 lg:flex")}>
              {["M8 3.5v9M3.5 8h9", "M3.5 8h9", "M8 1.5v2.5M8 12v2.5M1.5 8H4M12 8h2.5M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"].map((d, i) => (
                <span key={i} className={cn("grid size-9 place-items-center text-ink-200", i > 0 && "border-t border-white/[0.07]")}>
                  <svg viewBox="0 0 16 16" className="size-4">
                    <path d={d} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </span>
              ))}
            </div>

            {/* legenda */}
            <ul aria-hidden="true" className={cn(glass, "absolute bottom-4 left-4 hidden gap-x-4 gap-y-1.5 px-4 py-2.5 text-[0.75rem] text-ink-300 sm:flex lg:bottom-6 lg:left-6")}>
              {LEGEND.map((l) => (
                <li key={l.t} className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full ring-2 ring-black/70" style={{ background: l.c }} />
                  {l.t}
                </li>
              ))}
              <li className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full border-[1.5px] border-ink-400" />
                Tem site
              </li>
            </ul>
            <p className="absolute right-4 bottom-4 hidden rounded-full bg-void/70 px-2.5 py-1 text-[0.625rem] text-ink-400 sm:block lg:right-6 lg:bottom-6">
              Mapa ilustrativo · empresas fictícias
            </p>

            {/* celular: o cartão da empresa embaixo do mapa */}
            <LeadCard className="absolute right-3 bottom-3 left-3 sm:hidden" />
          </div>
        </MapReveal>

        <ul className="mt-6 grid gap-3 md:mt-8 md:grid-cols-3">
          {POINTS.map((p, i) => (
            <li key={p.t} className="rounded-[22px] border border-white/[0.07] bg-white/[0.025] p-5 md:p-6">
              <span className="font-mono text-[0.6875rem] text-signal">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-3 text-[1.0625rem] font-semibold text-ink-50">{p.t}</h3>
              <p className="mt-2 text-[0.875rem] leading-relaxed text-pretty text-ink-300">{p.d}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
