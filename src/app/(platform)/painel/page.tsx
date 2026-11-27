import { areaMetadata } from "@/config/metadata";
import { WorkspaceOverview } from "@/features/platform/WorkspaceOverview";
import { AreaScreen } from "@/features/platform/AreaScreen";

export const metadata = areaMetadata("painel");

export default function Page() {
  return (
    <AreaScreen areaId="painel">
      <WorkspaceOverview />
    </AreaScreen>
  );
}
