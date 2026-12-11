import Link from "next/link";
import { routes } from "@/config/site";
import { hostingPackages, plans, prospectPlans, scarcity } from "@/data/plans";
import { formatPlanFirst, formatPlanPrice } from "@/domain/plans";
import { cn } from "@/lib/utils/cn";
import type { PlanDefinition } from "@/types/forge";
import { PixelEdge } from "./PixelEdge";
import { Eyebrow, CtaLink } from "./ui";

function Check({ dark }: { dark: boolean }) {
  return (
    <span aria-hidden="true" className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full", dark ? "bg-signal/15 text-signal" : "bg-void/[0.07] text-signal-deep")}>
      <svg viewBox="0 0 16 16" className="size-3">
        <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function Plan({ plan, wide }: { plan: PlanDefinition; wide?: boolean }) {
  const dark = !!plan.highlight;
  const first = formatPlanFirst(plan);
  return (
    <article
      aria-labelledby={`plano-${plan.id}`}
      className={cn(
        "relative flex flex-col overflow-hidden rounded-[32px] p-7 md:p-9",
        wide && "md:col-span-2 lg:col-span-1",
        dark ? "bg-void text-ink-50 shadow-[0_40px_120px_-30px_rgb(45_255_133/0.45)] ring-1 ring-signal/40" : "bg-white text-void ring-1 ring-void/[0.08]",
      )}
    >
      {dark && <div aria-hidden="true" className="pointer-events-none absolute -top-40 -right-32 size-96 rounded-full bg-signal/25 blur-[100px]" />}
      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <p className={cn("eyebrow", dark ? "text-signal" : "text-signal-deep")}>{plan.kicker}</p>
        {dark && scarcity.enabled && (
          <span className="flex items-center gap-2 rounded-full bg-warn/15 px-3 py-1 text-[0.75rem] font-semibold text-warn">
            <i aria-hidden="true" className="block size-1.5 animate-pulse rounded-full bg-warn" />
            {scarcity.badge}
          </span>
        )}
      </div>
      <h3 id={`plano-${plan.id}`} className="font-headline relative mt-6 text-[3rem] md:text-[3.5rem] lg:text-[3rem]">
        {plan.name}
      </h3>
      <p className={cn("relative mt-3 max-w-md text-[0.9375rem] leading-relaxed", dark ? "text-ink-300" : "text-ink-600")}>{plan.tagline}</p>

      <div className="relative mt-8">
        {first ? (
          <>
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-headline text-[3rem]">{first}</span>
              <span className={cn("whitespace-nowrap", dark ? "text-ink-400" : "text-ink-400")}>no 1º pagamento</span>
            </p>
            <p className={cn("mt-1 text-[0.9375rem]", dark ? "text-ink-200" : "text-ink-700")}>
              A partir do 2º mês: <strong className="font-semibold">{formatPlanPrice(plan)}/mês</strong>
            </p>
            {plan.price?.note && <p className="mt-2 text-[0.8125rem] text-warn">{plan.price.note}</p>}
          </>
        ) : (
          <p className="flex items-baseline gap-2">
            <span className="font-headline text-[3rem]">{formatPlanPrice(plan)}</span>
            <span className={dark ? "text-ink-400" : "text-ink-400"}>/mês</span>
          </p>
        )}
      </div>

      <div className="relative mt-8">
        <CtaLink href={`${routes.checkout}?produto=${plan.id}`} tone={dark ? "primary" : "dark"} size="lg" className="w-full">
          {dark ? `Quero o ${plan.name}` : `Começar com o ${plan.name}`}
        </CtaLink>
      </div>

      <div className={cn("relative mt-8 grid gap-2 rounded-2xl p-4", dark ? "bg-white/[0.04]" : "bg-void/[0.04]")}>
        {plan.tools.map((t) => (
          <p key={t.name} className="flex items-baseline justify-between gap-4 text-[0.875rem]">
            <span className={dark ? "text-ink-200" : "text-ink-700"}>{t.name}</span>
            <span className={cn("text-right font-semibold", dark ? "text-signal" : "text-void")}>{t.detail}</span>
          </p>
        ))}
      </div>

      <ul className="relative mt-6 grid gap-3">
        {plan.features.map((f) => (
          <li key={f} className={cn("flex gap-3 text-[0.9375rem] leading-snug", dark ? "text-ink-200" : "text-ink-700")}>
            <Check dark={dark} />
            {f}
          </li>
        ))}
      </ul>
    </article>
  );
}

/** Planos: os mesmos dados da página de planos, com a hospedagem logo abaixo. */
export function Pricing() {
  return (
    <section id="planos" aria-labelledby="planos-titulo" className="bg-lines-dark relative scroll-mt-24 bg-ink-50 px-(--gutter) py-24 text-void md:py-32">
      <PixelEdge side="top" seed={21} />
      <PixelEdge side="bottom" seed={34} />
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto grid max-w-3xl justify-items-center gap-6 text-center">
          <Eyebrow light>Planos</Eyebrow>
          <h2 id="planos-titulo" className="font-headline text-[clamp(2.4rem,5.6vw,4.75rem)] text-balance">
            Comece com pouco. <span className="text-signal-deep">Escale quando quiser.</span>
          </h2>
          <p className="max-w-xl text-[1.0625rem] leading-relaxed text-ink-600">
            Comece só com a prospecção ou leve tudo com IA. Nos três planos completos, muda a potência da IA, o alcance e os limites.
          </p>
        </div>

        {/* planos só de prospecção: sem IA, mais baratos, vêm primeiro; para criar o site, sobe para um plano completo */}
        <div className="mt-14 grid gap-6 rounded-[32px] bg-white p-7 ring-1 ring-void/[0.08] md:mt-20 md:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:items-center">
          <div>
            <p className="eyebrow text-signal-deep">Só prospecção</p>
            <p className="font-headline mt-4 text-[1.75rem] md:text-[2.125rem]">Quer só achar clientes e chamar no WhatsApp?</p>
            <p className="mt-2 text-[0.9375rem] text-ink-600">
              Planos sem IA, só com a prospecção e o botão de WhatsApp. Quando quiser criar o site do cliente, suba para um plano completo.
            </p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {prospectPlans.map((p) => (
              <li key={p.id} className="grid gap-3 rounded-2xl bg-void/[0.04] p-5">
                <span className="text-[0.875rem] font-semibold">{p.name}</span>
                <span className="font-headline text-[1.75rem] leading-none">
                  {formatPlanPrice(p)}
                  <span className="text-[0.75rem] font-normal tracking-normal text-ink-400">/mês</span>
                </span>
                <span className="text-[0.8125rem] leading-snug text-ink-600">{p.features.slice(0, 2).join(" · ")}</span>
                <CtaLink href={`${routes.checkout}?produto=${p.id}`} tone="dark" className="mt-1 w-full">
                  Assinar
                </CtaLink>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {plans.map((p) => (
            <Plan key={p.id} plan={p} wide={!!p.highlight} />
          ))}
        </div>

        <div className="mt-5 grid gap-6 rounded-[32px] bg-white p-7 ring-1 ring-void/[0.08] md:grid-cols-[1fr_auto] md:items-center md:p-10">
          <div>
            <p className="eyebrow text-signal-deep">Hospedagem dos sites</p>
            <p className="font-headline mt-4 text-[1.75rem] md:text-[2.125rem]">Sites dos seus clientes no ar, com endereço próprio.</p>
            <p className="mt-2 text-[0.9375rem] text-ink-600">Contratada à parte; o plano Forge já inclui 2 sites. Sem limite de visitas (uso justo).</p>
          </div>
          <ul className="grid grid-cols-3 gap-2">
            {hostingPackages.map((h) => (
              <li key={h.id} className={cn("grid gap-1 rounded-2xl px-2 py-4 text-center sm:px-4", "highlight" in h && h.highlight ? "bg-void text-ink-50" : "bg-void/[0.04]")}>
                <span className="text-[0.75rem] font-semibold">{h.name}</span>
                <span className="font-headline text-[1.375rem] md:text-[1.5rem]">
                  R$ {h.price}
                  <span className="text-[0.6875rem] font-normal tracking-normal">/mês</span>
                </span>
                <span className={cn("text-[0.6875rem]", "highlight" in h && h.highlight ? "text-ink-400" : "text-ink-400")}>
                  {h.sites} {h.sites === 1 ? "site" : "sites"}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <ul className="mx-auto mt-10 grid w-fit gap-y-3 text-[0.875rem] text-ink-600 sm:flex sm:w-auto sm:flex-wrap sm:justify-center sm:gap-x-8">
          {["Pix ou cartão, pelo Asaas", "7 dias para desistir com 100% de volta", "Sem fidelidade: cancele a renovação quando quiser", "A FORGE nunca vê os dados do seu cartão"].map((t) => (
            <li key={t} className="flex items-center gap-2">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-signal-deep" />
              {t}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-center">
          <Link href={routes.plans} className="text-[0.9375rem] font-semibold text-void underline decoration-void/30 underline-offset-4 hover:decoration-void">
            Ver todos os detalhes dos planos
          </Link>
        </p>
      </div>
    </section>
  );
}
