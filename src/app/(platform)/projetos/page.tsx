import { areaMetadata } from "@/config/metadata";
import { AreaScreen } from "@/features/platform/AreaScreen";
import { parseBrief } from "@/features/projects/brief";
import { NewSiteBrief } from "@/features/projects/NewSiteBrief";

export const metadata = areaMetadata("projetos");

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const brief = parseBrief(await searchParams);
  return <AreaScreen areaId="projetos">{brief && <NewSiteBrief brief={brief} />}</AreaScreen>;
}
