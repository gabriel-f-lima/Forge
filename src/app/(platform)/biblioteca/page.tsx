import { areaMetadata } from "@/config/metadata";
import { AreaScreen } from "@/features/platform/AreaScreen";

export const metadata = areaMetadata("biblioteca");

export default function Page() {
  return <AreaScreen areaId="biblioteca" />;
}
