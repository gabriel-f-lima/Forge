import { areaMetadata } from "@/config/metadata";
import { AreaScreen } from "@/features/platform/AreaScreen";

export const metadata = areaMetadata("stack-builder");

export default function Page() {
  return <AreaScreen areaId="stack-builder" />;
}
