import { areaMetadata } from "@/config/metadata";
import { AgentPage } from "@/features/agent/AgentPage";
import { AreaScreen } from "@/features/platform/AreaScreen";

export const metadata = areaMetadata("agente");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Page({ searchParams }: Props) {
  const { c } = await searchParams;
  return (
    <AreaScreen areaId="agente" compact>
      <AgentPage conversationId={typeof c === "string" ? c : null} />
    </AreaScreen>
  );
}
