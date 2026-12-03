import Link from "next/link";
import { routes } from "@/config/site";
import { TIERS } from "@/features/affiliates/config";
import { cn } from "@/lib/utils/cn";
import { Eyebrow, CtaLink } from "./ui";

/** Programa de afiliados: comissão recorrente por faixa (mesmos números dos termos; sem promessa de renda). */
export function Affiliates() {
  const top = TIERS[TIERS.length - 1].rate;
  return (
    <section aria-labelledby="afiliados-titulo" className="px-(--gutter) pb-24 md:pb-32">
      <div className="bg-glow grain relative mx-auto grid max-w-7xl gap-12 overflow-hidden rounded-[36px] border border-signal/25 bg-ink-950 p-8 md:p-14 lg:grid-cols-[1.1fr_1fr] lg:items-center">
        <div className="relative z-10">
          <Eyebrow>Programa de afiliados</Eyebrow>
          <h2 id="afiliados-titulo" className="font-headline mt-6 text-[clamp(2.2rem,4.6vw,4rem)] text-ink-50">
            Indique a FORGE e ganhe até <span className="text-gradient-signal">{top}%</span> do lucro de cada mensalidade.
          </h2>
          <p className="mt-6 max-w-xl text-[1.0625rem] leading-relaxed text-ink-300">
            Comissão recorrente enquanto a assinatura do seu indicado estiver ativa. Link próprio, materiais prontos para divulgar e repasse por
            PIX nos dias 1 e 15.
          </p>
          <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
            <CtaLink href={routes.affiliates} size="lg">
              Quero ser afiliado
            </CtaLink>
            <Link href={routes.affiliatePanel} className="text-[0.875rem] text-ink-300 underline decoration-ink-600 underline-offset-4 hover:text-ink-50">
              Já sou afiliado: ver meu painel
            </Link>
          </div>
        </div>

        {/* faixas de comissão: sobem com os indicados ativos */}
        <div className="relative z-10 flex h-72 gap-3 md:h-80 md:gap-4">
          {TIERS.map((t, i) => (
            <div key={t.rate} className="flex flex-1 flex-col justify-end gap-3 text-center">
              <div
                className={cn(
                  "grid place-items-center rounded-3xl",
                  i === TIERS.length - 1 ? "bg-signal text-void shadow-[0_0_60px_rgb(45_255_133/0.45)]" : "border border-white/10 bg-white/[0.05] text-ink-50",
                )}
                style={{ height: `${38 + i * 26}%` }}
              >
                <span className="font-headline text-[clamp(1.75rem,4vw,3.25rem)]">{t.rate}%</span>
              </div>
              <span className="min-h-10 text-[0.8125rem] leading-tight text-ink-300">{t.min === 0 ? "desde o 1º indicado" : `com ${t.min} indicados ativos`}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
