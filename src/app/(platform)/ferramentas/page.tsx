import { areaMetadata } from "@/config/metadata";
import { AreaScreen } from "@/features/platform/AreaScreen";

export const metadata = areaMetadata("ferramentas");

export default function Page() {
  return <AreaScreen areaId="ferramentas" />;
}
