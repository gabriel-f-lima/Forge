import type { CSSProperties } from "react";
import { Corners } from "@/components/matrix/Corners";
import { Button } from "@/components/ui/Button";
import { Reveal, RevealWords } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { StatusDot } from "@/components/ui/StatusDot";
import { Tag } from "@/components/ui/Tag";
import { getArea } from "@/config/areas";
import { seeded } from "@/lib/matrix/painter";
import { pad } from "@/lib/utils/format";
import type { ShowcaseProject } from "@/types/forge";
import { CaseScreen } from "./CaseScreen";

const statusText: Record<ShowcaseProject["status"], string> = {
  published: "Case publicado",
  documenting: "Case em documentação",
  "open-slot": "Slot aberto",
};

export function RealProjects({ projects }: { projects: ShowcaseProject[] }) {
  const featured = projects.find((p) => p.featured) ?? projects[0];
  const others = projects.filter((p) => p !== featured);

  return (
    <section aria-labelledby="projetos-title" className="relative py-24 md:py-32 lg:py-40">
      <div className="container-forge">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <Reveal>
              <SectionLabel index="05">Projetos reais</SectionLabel>
            </Reveal>
            <RevealWords
              id="projetos-title"
              lines={["Projetos reais.", "Não promessas."]}
              lineClassNames={["", "text-ink-400"]}
              className="font-display mt-6 text-display-lg text-ink-50"
            />
          </div>
          <Reveal className="lg:col-span-4 lg:col-start-9" delay={150}>
            <p className="max-w-md text-base leading-relaxed text-pretty text-ink-300 md:text-lg">
              Produtos construídos com as ferramentas e os conceitos que você encontra na FORGE — documentados do
              problema ao deploy, com as decisões que funcionaram e as que não funcionaram.
            </p>
          </Reveal>
        </div>

        {/* case em destaque */}
        {featured && (
          <Reveal className="mt-14 md:mt-20" delay={100}>
            <article className="grid grid-cols-1 border border-ink-700 bg-ink-950 lg:grid-cols-12" aria-labelledby={`case-${featured.id}`}>
              <div className="relative border-b border-ink-700 lg:col-span-7 lg:border-r lg:border-b-0">
                <div className="flex items-center justify-between border-b border-ink-700 px-4 py-2.5 md:px-5">
                  <p className="font-mono text-[0.6875rem] text-ink-400">
                    case_01 / <span className="text-ink-100">{featured.name.toLowerCase()}</span>
                  </p>
                  <p className="label-sys flex items-center gap-2 text-[0.625rem] text-ink-500">
                    <StatusDot status={featured.status === "published" ? "online" : "building"} />
                    {statusText[featured.status]}
                  </p>
                </div>
                <div className="relative aspect-[16/10] lg:aspect-auto lg:h-[min(34rem,60vh)]">
                  <CaseScreen />
                </div>
              </div>

              <div className="flex flex-col justify-between gap-10 p-5 md:p-8 lg:col-span-5 lg:p-10">
                <div>
                  <p className="label-sys text-ink-500">
                    Case 01 · <span className="text-ink-300">{featured.category}</span>
                  </p>
                  <h3 id={`case-${featured.id}`} className="font-display-wide mt-5 text-[clamp(2.75rem,5vw,4.5rem)] leading-none text-ink-50">
                    {featured.name}
                  </h3>
                  <p className="mt-4 max-w-sm text-lg leading-snug text-pretty text-ink-200">{featured.tagline}</p>
                </div>

                <div>
                  <p className="label-sys mb-3 text-[0.625rem] text-ink-500">O que o case documenta</p>
                  <ul className="border-t border-ink-700">
                    {featured.covers.map((c, i) => (
                      <li key={c} className="flex items-center gap-4 border-b border-ink-700 py-2.5 text-sm text-ink-200">
                        <span className="font-mono text-[0.625rem] text-ink-500">{pad(i + 1)}</span>
                        {c}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-6">
                    <Button href={getArea("projetos").href} variant="secondary" arrow>
                      Acompanhar em Projetos
                    </Button>
                  </div>
                </div>
              </div>
            </article>
          </Reveal>
        )}

        {/* slots */}
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          {others.map((p, i) => (
            <Reveal key={p.id} delay={120 + i * 100}>
              <OpenSlot project={p} index={i + 2} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function OpenSlot({ project, index }: { project: ShowcaseProject; index: number }) {
  const rand = seeded(index * 97);
  const cells = Array.from({ length: 4 * 12 }, () => rand());

  return (
    <article className="group relative flex h-full flex-col justify-between gap-8 border border-dashed border-ink-600 p-5 transition-colors duration-500 hover:border-ink-400 md:p-7">
      <Corners size={5} hover="expand" />
      <div className="flex items-start justify-between gap-6">
        <div>
          <p className="label-sys text-ink-500">Case {pad(index)}</p>
          <h3 className="font-display mt-3 text-2xl text-ink-300 transition-colors group-hover:text-ink-50">{statusText[project.status]}</h3>
        </div>
        <Tag tone="outline">Em breve</Tag>
      </div>

      {/* preenchimento progressivo no hover */}
      <div aria-hidden="true" className="grid grid-cols-12 gap-[3px]">
        {cells.map((r, i) => (
          <i
            key={i}
            className="block aspect-square bg-ink-800 transition-colors duration-300 group-hover:bg-[var(--fill)]"
            style={
              {
                transitionDelay: `${Math.round(((i % 12) / 12) * 260 + r * 160)}ms`,
                "--fill": r < 0.12 ? "var(--color-signal)" : r < 0.55 ? "var(--color-ink-500)" : "var(--color-ink-700)",
              } as CSSProperties
            }
          />
        ))}
      </div>

      <p className="max-w-sm text-sm leading-relaxed text-ink-400">{project.tagline}</p>
    </article>
  );
}
