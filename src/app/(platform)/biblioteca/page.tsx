import { Suspense } from "react";
import { areaMetadata } from "@/config/metadata";
import { LibraryCatalog } from "@/features/library/catalog/LibraryCatalog";
import { LibraryHeader } from "@/features/library/catalog/LibraryHeader";
import { pad } from "@/lib/utils/format";
import { getArea } from "@/config/areas";
import { getSession } from "@/auth";
import { docBadges } from "@/features/library/access";
import { getLibraryIndex, getLibraryStats } from "@/services/library.service";

export const metadata = areaMetadata("biblioteca");

export default async function LibraryPage() {
  const [entries, stats, session] = await Promise.all([getLibraryIndex(), getLibraryStats(), getSession()]);

  return (
    <div className="px-(--gutter) py-8 md:py-12">
      <div className="mx-auto max-w-[72rem]">
        <LibraryHeader
          index={`A.${pad(getArea("biblioteca").index)}`}
          label="Biblioteca"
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
