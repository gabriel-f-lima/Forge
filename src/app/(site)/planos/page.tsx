import { MatrixDivider } from "@/components/matrix/MatrixDivider";
import { Reveal, RevealWords } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { areaMetadata } from "@/config/metadata";
import { planModuleMatrix } from "@/domain/plans";
import { PlanCard } from "@/features/plans/PlanCard";
import { getModules } from "@/services/content.service";
import { getPlans } from "@/services/plans.service";

export const metadata = areaMetadata("planos");

export default async function PlansPage() {
  const [plans, modules] = await Promise.all([getPlans(), getModules()]);

  return (
    <>
      <section className="container-forge pt-[calc(var(--header-h)+4rem)] pb-14 md:pt-[calc(var(--header-h)+6rem)] md:pb-20">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <SectionLabel index="11">Planos</SectionLabel>
            <RevealWords
              as="h1"
              immediate
              lines={["Escolha quanto", "do sistema acender."]}
              lineClassNames={["", "text-ink-400"]}
              className="font-display mt-6 text-display-xl text-ink-50"
            />
          </div>
          <Reveal className="lg:col-span-4" delay={200}>
            <p className="max-w-md text-base leading-relaxed text-pretty text-ink-300 md:text-lg">
              Cada plano libera um conjunto de módulos. Os valores serão anunciados junto com a abertura da plataforma.
            </p>
          </Reveal>
        </div>
      </section>

      <MatrixDivider seed={21} />

      <section className="container-forge py-12 md:py-16" aria-label="Planos disponíveis">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan, i) => (
            <Reveal key={plan.id} delay={i * 120} className="h-full">
              <PlanCard plan={plan} index={i + 1} matrix={planModuleMatrix(plan, modules)} />
            </Reveal>
          ))}
        </div>
        <p className="label-sys mt-10 text-ink-500">
          Estrutura preliminar · módulos e recursos podem mudar até o lançamento
        </p>
      </section>
    </>
  );
}
