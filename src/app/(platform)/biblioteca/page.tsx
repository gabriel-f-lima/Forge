import { Suspense } from "react";
import { areaMetadata } from "@/config/metadata";
import { LibraryCatalog } from "@/features/library/catalog/LibraryCatalog";
import { LibraryHeader } from "@/features/library/catalog/LibraryHeader";
import { ScreenShell } from "@/features/platform/ui";
import { getSession } from "@/auth";
import { docBadges } from "@/features/library/access";
import { getLibraryIndex, getLibraryStats } from "@/services/library.service";

export const metadata = areaMetadata("biblioteca");

export default async function LibraryPage() {
  const [entries, stats, session] = await Promise.all([getLibraryIndex(), getLibraryStats(), getSession()]);

  return (
    <ScreenShell
      eyebrow="Aprender e construir"
      title="Biblioteca"
      summary="Guias, conceitos e referências para concluir uma tarefa do começo ao fim — com diagramas, código comentado, playgrounds e checklists."
    >
      <LibraryHeader stats={stats} />
      <div className="pt-8 md:pt-10">
        <Suspense fallback={null}>
          <LibraryCatalog entries={entries} badges={docBadges(entries.map((e) => e.slug), session)} />
        </Suspense>
      </div>
    </ScreenShell>
  );
}
