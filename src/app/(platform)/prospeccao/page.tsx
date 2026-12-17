import { areaMetadata } from "@/config/metadata";
import { AreaScreen } from "@/features/platform/AreaScreen";
import { ProspectPanel } from "@/features/prospect/ProspectPanel";

export const metadata = areaMetadata("prospeccao");

export default function Page() {
  return (
    <AreaScreen areaId="prospeccao" compact wide>
      <ProspectPanel />
    </AreaScreen>
  );
}
