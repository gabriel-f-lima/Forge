import { areaMetadata } from "@/config/metadata";
import { libraryDocs } from "@/content/library";
import { AreaScreen } from "@/features/platform/AreaScreen";
import { CATALOG, COMPARISONS } from "@/features/tools/catalog";
import { parseFilters } from "@/features/tools/query";
import { ToolsCatalog } from "@/features/tools/ToolsCatalog";

export const metadata = areaMetadata("ferramentas");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Page({ searchParams }: Props) {
  // link compartilhado: abre com os mesmos filtros e a mesma comparação
  const initial = parseFilters(await searchParams);
  // só os títulos dos guias citados vão para o navegador (não o conteúdo da Biblioteca)
  const cited = new Set([...CATALOG.flatMap((t) => t.guides ?? []), ...COMPARISONS.flatMap((c) => (c.guide ? [c.guide] : []))]);
  const guideTitles = Object.fromEntries(libraryDocs.filter((d) => cited.has(d.slug)).map((d) => [d.slug, d.title]));
  return (
    <AreaScreen areaId="ferramentas" compact>
      <ToolsCatalog initial={initial} guideTitles={guideTitles} />
    </AreaScreen>
  );
}
