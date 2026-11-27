import { Suspense } from "react";
import { getArea } from "@/config/areas";
import { areaMetadata } from "@/config/metadata";
import { LibraryCatalog } from "@/features/library/catalog/LibraryCatalog";
import { LibraryHeader } from "@/features/library/catalog/LibraryHeader";
import { pad } from "@/lib/utils/format";
import { getLibraryIndex } from "@/services/library.service";

export const metadata = areaMetadata("guias");

/** Guias = a Biblioteca filtrada pelo formato "guia". Mesmo acervo, mesma estrutura. */
export default async function GuidesPage() {
  const entries = await getLibraryIndex();
  const guides = entries.filter((e) => e.format === "guia");

  return (
    <div className="px-(--gutter) py-8 md:py-12">
      <div className="mx-auto max-w-[72rem]">
        <LibraryHeader
          index={`A.${pad(getArea("guias").index)}`}
          label="Guias"
          title={["Do zero ao resultado,", "passo a passo."]}
          description="Cada guia leva você a concluir uma tarefa real: pré-requisitos, passo a passo explicado, erros comuns com solução e checklist final."
          stats={{
            total: guides.length,
            published: guides.filter((g) => g.status === "publicado").length,
            playgrounds: guides.filter((g) => g.hasPlayground).length,
          }}
        />
        <div className="pt-10">
          <Suspense fallback={null}>
            <LibraryCatalog entries={entries} lockedFormat="guia" />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
