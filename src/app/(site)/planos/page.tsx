import Link from "next/link";
import { MatrixDivider } from "@/components/matrix/MatrixDivider";
import { Button } from "@/components/ui/Button";
import { PixelArrow } from "@/components/ui/PixelArrow";
import { Reveal, RevealWords } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { areaMetadata } from "@/config/metadata";
import { routes } from "@/config/site";
import { AffiliateBanner } from "@/features/affiliates/AffiliateBanner";
import { recommendedKnowledge } from "@/features/plans/knowledge";
import { hostingIncludes, hostingPackages, prospectPlans, scarcity } from "@/data/plans";
import { PlanCard } from "@/features/plans/PlanCard";
import { cn } from "@/lib/utils/cn";
import { getLibraryEntries } from "@/services/library.service";
import { getPlans } from "@/services/plans.service";

export const metadata = areaMetadata("planos");

export default async function PlansPage() {
  const [plans, guides] = await Promise.all([
    getPlans(),
    getLibraryEntries(recommendedKnowledge.flatMap((k) => [...k.guides])),
  ]);
  const guideTitle = new Map(guides.map((g) => [g.slug, g.title]));

  return (
    <>
      <section className="container-forge pt-[calc(var(--header-h)+4rem)] pb-14 md:pt-[calc(var(--header-h)+6rem)] md:pb-20">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <SectionLabel index="11">Planos</SectionLabel>
            <RevealWords
              as="h1"
              immediate
              lines={["Mesmas ferramentas.", "Outra potência."]}
              lineClassNames={["", "text-ink-400"]}
              className="font-display mt-6 text-display-xl text-ink-50"
            />
          </div>
          <Reveal className="lg:col-span-4" delay={200}>
            <p className="max-w-md text-base leading-relaxed text-pretty text-ink-300 md:text-lg">
              Comece só com a prospecção, a partir de R$ 39,90. Quando quiser criar o site do cliente, os planos com IA trazem a
              construtora de sites, o Agente e a prospecção: o Explorer é a porta de entrada, o Builder amplia os limites e o Forge
              roda tudo na IA mais avançada da FORGE.
            </p>
          </Reveal>
        </div>
      </section>

      <MatrixDivider seed={21} />

      <section id="prospeccao" aria-labelledby="prospeccao-titulo" className="scroll-mt-24">
        <div className="container-forge py-16 md:py-24">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <SectionLabel>Só prospecção</SectionLabel>
              <h2 id="prospeccao-titulo" className="font-display mt-6 text-display-lg">
                <span className="block text-ink-50">Só quer achar clientes?</span>
                <span className="block text-ink-400">Prospecte sem pagar pela IA.</span>
              </h2>
            </div>
            <p className="max-w-md text-base leading-relaxed text-pretty text-ink-300 lg:col-span-5">
              Estes planos abrem só a Prospecção, com o botão de WhatsApp de cada empresa. Não incluem sites, fotos, Agente, Laboratórios, Funil
              nem Cobranças. Quando quiser mostrar o site pronto ao cliente, suba para o Explorer, o Builder ou o Forge.
            </p>
          </div>
          <div className="mx-auto mt-14 grid max-w-4xl grid-cols-1 items-stretch gap-6 md:grid-cols-2">
            {prospectPlans.map((plan, i) => (
              <Reveal key={plan.id} delay={i * 120} className="h-full">
                <PlanCard plan={plan} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="container-forge border-t border-ink-700 py-16 md:py-24" aria-label="Planos disponíveis">
        <div className="mb-14 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <SectionLabel>Planos com IA</SectionLabel>
            <h2 className="font-display mt-6 text-display-lg">
              <span className="block text-ink-50">Prospecte, crie o site</span>
              <span className="block text-ink-400">e feche o cliente.</span>
            </h2>
          </div>
          <p className="max-w-md text-base leading-relaxed text-pretty text-ink-300 lg:col-span-5">
            Tudo da prospecção, mais a IA que cria os sites, o Agente FORGE, os Laboratórios, o Funil e as Cobranças.
          </p>
        </div>
        {scarcity.enabled && (
          <div role="note" className="mx-auto mb-10 flex max-w-6xl flex-col gap-2 border border-warn/60 bg-warn/10 px-5 py-4 md:flex-row md:items-center md:gap-5 md:px-6">
            <span className="label-sys flex shrink-0 items-center gap-2 text-[0.6875rem] text-warn">
              <i aria-hidden="true" className="block size-2 animate-pulse bg-warn shadow-[0_0_12px_rgb(255_200_87/0.9)]" />
              {scarcity.badge}
            </span>
            <p className="text-[0.9375rem] leading-relaxed text-ink-100">
              <strong className="font-medium text-ink-50">{scarcity.title}.</strong> {scarcity.text}
            </p>
          </div>
        )}
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {plans.map((plan, i) => (
            <Reveal key={plan.id} delay={i * 120} className={plan.highlight ? "order-first h-full md:col-span-2 lg:order-none lg:col-span-1" : "h-full lg:py-8"}>
              <PlanCard plan={plan} />
            </Reveal>
          ))}
        </div>
        <p className="mx-auto mt-12 max-w-2xl text-center text-sm leading-relaxed text-pretty text-ink-400">
          Na prospecção, cada busca usa uma ou mais requisições, conforme a densidade da área. Você sempre é avisado antes
          de gastar mais que o normal.
        </p>
        <p className="label-sys mt-6 text-center text-ink-400">
          Valores anunciados na abertura da plataforma · recursos podem mudar até o lançamento
        </p>
        <div className="mx-auto mt-16 max-w-6xl">
          <AffiliateBanner variant="compact" />
        </div>
      </section>

      <section id="hospedagem" aria-labelledby="hospedagem-titulo" className="scroll-mt-24 border-t border-ink-700">
        <div className="container-forge py-16 md:py-24">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <SectionLabel>Hospedagem de sites</SectionLabel>
              <h2 id="hospedagem-titulo" className="font-display mt-6 text-display-lg">
                <span className="block text-ink-50">Os sites dos seus clientes no ar.</span>
                <span className="block text-ink-400">A gente cuida do resto.</span>
              </h2>
            </div>
            <p className="max-w-md text-base leading-relaxed text-pretty text-ink-300 lg:col-span-5">
              Contratada à parte dos planos. O Forge já inclui 2 sites no ar; para mais, escolha um pacote. Prefere hospedar por conta
              própria? Exporte o site para a Vercel ou a Cloudflare direto do editor.
            </p>
          </div>

          <ul className="mx-auto mt-14 grid max-w-5xl grid-cols-1 gap-px border border-ink-700 bg-ink-700 md:grid-cols-3">
            {hostingPackages.map((p) => (
              <li key={p.id} className={cn("relative flex flex-col bg-void p-6 md:p-7", "highlight" in p && p.highlight && "bg-ink-950")}>
                {"highlight" in p && p.highlight && <span className="label-sys absolute top-0 right-0 bg-signal px-2.5 py-1 text-[0.625rem] font-semibold text-void">Mais escolhido</span>}
                <p className="label-sys text-[0.625rem] text-ink-400">{p.name}</p>
                <p className="font-display mt-4 text-5xl text-ink-50">
                  {p.sites} <span className="text-2xl text-ink-400">{p.sites === 1 ? "site no ar" : "sites no ar"}</span>
                </p>
                <p className="mt-3 text-sm leading-relaxed text-ink-300">{p.tagline}</p>
                <p className="mt-8 text-ink-50">
                  <span className="font-display text-3xl">R$ {p.price}</span>
                  <span className="text-sm text-ink-400"> /mês</span>
                </p>
                <p className="mt-1 text-[0.75rem] text-ink-400">R$ {(p.price / p.sites).toFixed(2).replace(".", ",")} por site</p>
                <Button href={`${routes.checkout}?produto=${p.id}`} variant={"highlight" in p && p.highlight ? "primary" : "secondary"} className="mt-6 w-full">
                  Contratar
                </Button>
              </li>
            ))}
          </ul>
          <ul className="mx-auto mt-6 flex max-w-5xl flex-wrap justify-center gap-x-6 gap-y-2">
            {hostingIncludes.map((item) => (
              <li key={item} className="flex items-center gap-2 text-sm text-ink-300">
                <i aria-hidden="true" className="block size-1.5 bg-signal" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="ferramentas" className="border-t border-ink-700">
        <div className="container-forge py-16 md:py-24">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <SectionLabel>Como funciona</SectionLabel>
              <h2 id="ferramentas" className="font-display mt-6 text-display-lg">
                <span className="block text-ink-400">Não vendemos curso.</span>
                <span className="block text-ink-50">Vendemos ferramentas.</span>
              </h2>
            </div>
            <p className="max-w-md text-base leading-relaxed text-pretty text-ink-300 lg:col-span-5">
              Você assina para usar, não para assistir aula. Cada ferramenta já chega pronta para trabalhar, e o conhecimento
              vem como manual: o mínimo que vale saber para tirar o máximo dela, em guias curtos e abertos na Biblioteca.
            </p>
          </div>

          <p className="label-sys mt-14 mb-4 text-ink-400">Conhecimento recomendado</p>
          <ol className="grid grid-cols-1 gap-px border border-ink-700 bg-ink-700 md:grid-cols-3">
            {recommendedKnowledge.map((k, i) => (
              <li key={k.tool} className="flex flex-col bg-void p-5 md:p-6">
                <span className="font-mono text-[0.6875rem] text-ink-400">0{i + 1}</span>
                <h3 className="mt-3 text-lg font-medium text-ink-50">{k.tool}</h3>
                <ul className="mt-4 flex-1 space-y-2.5">
                  {k.know.map((item) => (
                    <li key={item} className="flex items-start gap-3 text-sm leading-relaxed text-ink-300">
                      <i aria-hidden="true" className="mt-[0.5rem] block size-1.5 shrink-0 bg-signal" />
                      {item}
                    </li>
                  ))}
                </ul>
                <div className="mt-6 border-t border-ink-700 pt-4">
                  <p className="label-sys mb-2 text-[0.625rem] text-ink-400">Onde aprender</p>
                  <ul className="space-y-1">
                    {k.guides.map((slug) =>
                      guideTitle.has(slug) ? (
                        <li key={slug}>
                          <Link href={`/biblioteca/${slug}`} className="group flex items-baseline justify-between gap-3 py-1 text-sm text-ink-200 hover:text-signal">
                            {guideTitle.get(slug)}
                            <PixelArrow className="size-2.5 shrink-0 text-ink-400 transition-transform group-hover:translate-x-1 group-hover:text-signal" />
                          </Link>
                        </li>
                      ) : null,
                    )}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
