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
      <div className="relative grid gap-8 overflow-hidden border border-signal/60 bg-signal-ghost/30 p-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-12 md:p-10">
        <div className="min-w-0">
          <SectionLabel>Programa de afiliados</SectionLabel>
          <h2 id="afiliados-destaque" className="font-display mt-4 text-3xl text-ink-50 md:text-4xl">
            Indique a FORGE e ganhe até {top}% do lucro de cada mensalidade.
          </h2>
          <p className="mt-4 max-w-2xl text-[0.9375rem] leading-relaxed text-ink-300">
            Você ganha uma comissão recorrente sobre o lucro de cada mensalidade enquanto a assinatura do seu indicado estiver ativa: 30%
            no início, 40% com 3 indicados ativos e {top}% com 10. Nós te damos o link, os materiais prontos para divulgar e o painel para acompanhar tudo.
          </p>
          <ul className="mt-5 grid gap-2 text-[0.875rem] text-ink-200 sm:grid-cols-2">
            <li>Link próprio e cadastro em poucos minutos</li>
            <li>Textos e roteiros prontos para WhatsApp e redes</li>
            <li>Repasse por PIX nos dias 1 e 15</li>
            <li>Regras claras nos termos do programa</li>
          </ul>
        </div>
        <div className="flex flex-col gap-3 md:items-end">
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
