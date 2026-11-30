import { areaMetadata } from "@/config/metadata";
import { AreaScreen } from "@/features/platform/AreaScreen";
import { SitesPanel } from "@/features/sites/projects/SitesPanel";

export const metadata = areaMetadata("projetos");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Page({ searchParams }: Props) {
  const filtro = (await searchParams).filtro;
  return (
    <AreaScreen areaId="projetos" compact>
      <SitesPanel filter={typeof filtro === "string" ? filtro : undefined} />
    </AreaScreen>
  );
}
