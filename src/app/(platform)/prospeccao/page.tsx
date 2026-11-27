import { areaMetadata } from "@/config/metadata";
import { AreaScreen } from "@/features/platform/AreaScreen";

export const metadata = areaMetadata("prospeccao");

export default function Page() {
  return <AreaScreen areaId="prospeccao" />;
}
