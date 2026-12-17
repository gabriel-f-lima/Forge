import { routes } from "@/config/site";
import { prospectPlans } from "@/data/plans";
import { formatPlanPrice } from "@/domain/plans";
import { MapReveal } from "./MapReveal";
import { CtaLink, SectionHead } from "./ui";

const from = formatPlanPrice(prospectPlans[0]);

const POINTS = [
  { t: "A chance, com o motivo", d: "Cada empresa vem com a chance de fechar e o porquê: sem site, tem WhatsApp, está perto de você." },
  { t: "Mais de uma área por busca", d: "Divida um bairro grande em áreas menores para achar mais empresas. No Avançado, toque no mapa para escolher." },
  { t: "Do pino à conversa", d: "O WhatsApp abre com a mensagem pronta. Nos planos com IA, um toque começa o site do cliente." },
];

/**
 * Prospecção em destaque: a tela real da plataforma (print, sem o menu nem o topo) e o que cada parte faz.
 * No computador, painel e mapa juntos; no celular, só o painel, para o texto continuar legível.
 */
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
          <figure className="shot-reveal relative mx-auto max-w-[26rem] overflow-hidden rounded-[22px] border border-white/10 bg-[#030303] shadow-[0_40px_120px_-30px_rgb(0_0_0/0.95)] md:max-w-none md:rounded-[30px]">
            <picture>
              <source media="(min-width: 768px)" srcSet="/landing/prospeccao/tela-1024.webp 1024w, /landing/prospeccao/tela.webp 1613w" sizes="(min-width: 1344px) 1280px, 94vw" width={1613} height={881} />
              <img
                src="/landing/prospeccao/painel.webp"
                width={525}
                height={788}
                loading="lazy"
                decoding="async"
                alt="Tela da prospecção na FORGE: painel Buscar empresas com o nicho Clínicas de estética, a cidade São Paulo e três áreas de 15 km marcadas no mapa."
                className="block h-auto w-full"
              />
            </picture>
          </figure>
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
