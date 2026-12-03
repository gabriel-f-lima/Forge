import { areas } from "@/config/areas";
import { areaMetadata } from "@/config/metadata";
import { AreaDirectory } from "@/features/explore/AreaDirectory";
import { Eyebrow } from "@/features/landing/ui";
import { getModules } from "@/services/content.service";

export const metadata = areaMetadata("explorar");

export default async function ExplorePage() {
  const modules = await getModules();
  const refs = modules.map(({ id, name, code }) => ({ id, name, code }));
  const available = areas.filter((a) => a.status === "available").length;

  return (
    <>
      <section className="relative px-(--gutter) pt-[calc(var(--header-h)+3.5rem)] pb-10 md:pt-[calc(var(--header-h)+5.5rem)] md:pb-14">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px] bg-[radial-gradient(55%_60%_at_30%_0%,rgb(12_90_50/0.42),transparent)]" />
        <div className="mx-auto max-w-7xl">
          <Eyebrow>Mapa da plataforma</Eyebrow>
          <h1 className="font-headline mt-6 text-[clamp(2.6rem,6vw,5.25rem)] text-ink-50">
            Explorar a <span className="text-gradient-signal">FORGE</span>.
          </h1>
          <p className="mt-6 max-w-2xl text-[1.0625rem] leading-relaxed text-pretty text-ink-300 md:text-lg">
            {areas.length} áreas organizadas em {modules.length} módulos. Algumas já estão no ar; as outras estão sendo construídas — e você pode
            acompanhar cada uma.
          </p>
          <p className="mt-7 flex flex-wrap gap-2 text-[0.8125rem] text-ink-200">
            <span className="chip-3d inline-flex h-9 items-center gap-2 rounded-full px-4">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-signal shadow-[0_0_10px_rgb(45_255_133/0.7)]" />
              <strong className="font-semibold text-ink-50">{available}</strong> disponíveis
            </span>
            {areas.length > available && (
              <span className="chip-3d inline-flex h-9 items-center gap-2 rounded-full px-4">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-warn" />
                <strong className="font-semibold text-ink-50">{areas.length - available}</strong> em construção
              </span>
            )}
          </p>
        </div>
      </section>
      <section className="px-(--gutter) pb-24 md:pb-32" aria-label="Diretório de áreas">
        <div className="mx-auto max-w-7xl">
          <AreaDirectory areas={areas} modules={refs} />
        </div>
      </section>
    </>
  );
}
