import { areaMetadata } from "@/config/metadata";
import { AreaScreen } from "@/features/platform/AreaScreen";
import { Dashboard } from "@/features/platform/Dashboard";

export const metadata = areaMetadata("painel");

export default function Page() {
  return (
    <AreaScreen areaId="painel" compact bare>
      <Dashboard />
    </AreaScreen>
  );
}
