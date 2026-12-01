import { Suspense } from "react";
import { areaMetadata } from "@/config/metadata";
import { LibraryCatalog } from "@/features/library/catalog/LibraryCatalog";
import { LibraryHeader } from "@/features/library/catalog/LibraryHeader";
import { getSession } from "@/auth";
import { docBadges } from "@/features/library/access";
import { getLibraryIndex, getLibraryStats } from "@/services/library.service";

export const metadata = areaMetadata("biblioteca");

export default async function LibraryPage() {
  const [entries, stats, session] = await Promise.all([getLibraryIndex(), getLibraryStats(), getSession()]);

  return (
    <div className="relative isolate px-(--gutter) py-8 md:py-12 lg:py-14">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(60%_70%_at_30%_0%,rgb(12_90_50/0.32),transparent_75%)]" />
      <div className="mx-auto max-w-6xl">
        <LibraryHeader
          label="Aprender e construir"
          title={["Documentação para", "construir de verdade."]}
          description="Guias, conceitos e referências escritos para você concluir uma tarefa do começo ao fim — com diagramas, código comentado, playgrounds e checklists. Vídeo, quando existir, é complemento."
          stats={stats}
        />
        <div className="pt-10">
          <Suspense fallback={null}>
            <LibraryCatalog entries={entries} badges={docBadges(entries.map((e) => e.slug), session)} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
