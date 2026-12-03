import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { routes } from "@/config/site";
import { TIERS } from "./config";

/**
 * Destaque do programa de afiliados (home, planos e painel). Mesmo texto que os termos
 * e a página do programa: nada de promessa de renda.
 */
export function AffiliateBanner({ variant = "section" }: { variant?: "section" | "compact" }) {
  const top = TIERS[TIERS.length - 1].rate;
  return (
    <section aria-labelledby="afiliados-destaque" className={variant === "section" ? "mx-auto max-w-6xl px-(--gutter) py-16 md:py-24" : ""}>
      <div className="card-3d relative grid gap-8 overflow-hidden rounded-[28px] p-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-12 md:p-10">
        <div aria-hidden="true" className="pixel-dots pointer-events-none absolute inset-0 opacity-30 [mask-image:radial-gradient(60%_80%_at_100%_0%,#000,transparent)]" />
        <div className="relative min-w-0">
          <SectionLabel>Programa de afiliados</SectionLabel>
          <h2 id="afiliados-destaque" className="font-display mt-4 text-3xl text-ink-50 md:text-4xl">
            Indique a FORGE e ganhe até {top}% do lucro de cada mensalidade.
          </h2>
          <p className="mt-4 max-w-2xl text-[0.9375rem] leading-relaxed text-ink-300">
            Você ganha uma comissão recorrente sobre o lucro de cada mensalidade enquanto a assinatura do seu indicado estiver ativa: 30%
            no início, 40% com 3 indicados ativos e {top}% com 10. Nós te damos o link, os materiais prontos para divulgar e o painel para acompanhar tudo.
          </p>
          <ul className="mt-5 grid gap-2 text-[0.875rem] text-ink-200 sm:grid-cols-2">
            {["Link próprio e cadastro em poucos minutos", "Textos e roteiros prontos para WhatsApp e redes", "Repasse por PIX nos dias 1 e 15", "Regras claras nos termos do programa"].map((t) => (
              <li key={t} className="flex items-start gap-2.5">
                <span aria-hidden="true" className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-signal/15 text-[0.6875rem] font-bold text-signal">
                  ✓
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative flex flex-col gap-3 md:items-end">
          <Button href={routes.affiliates} arrow>
            Quero ser afiliado
          </Button>
          <Link href={routes.affiliatePanel} className="text-[0.8125rem] text-ink-400 underline underline-offset-2 hover:text-signal">
            Já sou afiliado: ver meu painel
          </Link>
        </div>
      </div>
    </section>
  );
}
