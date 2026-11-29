import { areaMetadata } from "@/config/metadata";
import { AreaScreen } from "@/features/platform/AreaScreen";
import { SitesPanel } from "@/features/sites/projects/SitesPanel";

export const metadata = areaMetadata("projetos");

export default function Page() {
  return (
    <AreaScreen areaId="projetos" compact>
      <SitesPanel />
    </AreaScreen>
  );
}
