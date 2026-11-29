import { areaMetadata } from "@/config/metadata";
import { AreaScreen } from "@/features/platform/AreaScreen";
import { ProjectsBoard } from "@/features/projects/ProjectsBoard";

export const metadata = areaMetadata("projetos");

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { projeto } = await searchParams;
  const openId = typeof projeto === "string" && projeto.length <= 120 ? projeto : null;
  return (
    <AreaScreen areaId="projetos">
      <ProjectsBoard openId={openId} />
    </AreaScreen>
  );
}
