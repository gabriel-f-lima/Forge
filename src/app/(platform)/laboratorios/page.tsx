import { areaMetadata } from "@/config/metadata";
import { AreaScreen } from "@/features/platform/AreaScreen";

export const metadata = areaMetadata("laboratorios");

export default function Page() {
  return <AreaScreen areaId="laboratorios" />;
}
