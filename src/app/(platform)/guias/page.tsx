import { areaMetadata } from "@/config/metadata";
import { AreaScreen } from "@/features/platform/AreaScreen";

export const metadata = areaMetadata("guias");

export default function Page() {
  return <AreaScreen areaId="guias" />;
}
