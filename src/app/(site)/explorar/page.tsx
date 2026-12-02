import { MatrixField } from "@/components/matrix/MatrixField";
import { RevealWords } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { areas } from "@/config/areas";
import { areaMetadata } from "@/config/metadata";
import { AreaDirectory } from "@/features/explore/AreaDirectory";
import { getModules } from "@/services/content.service";

export const metadata = areaMetadata("explorar");

export default async function ExplorePage() {
  const modules = await getModules();
  const refs = modules.map(({ id, name, code }) => ({ id, name, code }));
  const available = areas.filter((a) => a.status === "available").length;

  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-ink-700">
        <div className="absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black,transparent)]">
          <MatrixField preset="field" />
        </div>
        <div className="container-forge pt-[calc(var(--header-h)+4rem)] pb-14 md:pt-[calc(var(--header-h)+6rem)] md:pb-20">
          <SectionLabel index="02">Mapa do sistema</SectionLabel>
          <RevealWords
            as="h1"
            immediate
            lines={["Explorar", "a FORGE."]}
            lineClassNames={["", "text-ink-400"]}
            className="font-display mt-6 text-display-xl text-ink-50"
          />
          <p className="mt-8 max-w-xl text-lg leading-relaxed text-pretty text-ink-300">
            {areas.length} áreas organizadas em {modules.length} módulos. Algumas já estão no ar; as outras estão sendo
            construídas — e você pode acompanhar cada uma.
          </p>
          <p className="label-sys mt-6 text-ink-400">
            <span className="text-signal">{available}</span> disponíveis · {areas.length - available} em construção
          </p>
        </div>
      </section>
      <section className="container-forge py-12 md:py-16" aria-label="Diretório de áreas">
        <AreaDirectory areas={areas} modules={refs} />
      </section>
    </>
  );
}
