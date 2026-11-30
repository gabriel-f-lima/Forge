import { areaMetadata } from "@/config/metadata";
import { AgentPage } from "@/features/agent/AgentPage";
import { AGENT_PREFILL_MAX } from "@/features/agent/link";
import { AreaScreen } from "@/features/platform/AreaScreen";

export const metadata = areaMetadata("agente");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Page({ searchParams }: Props) {
  const { c, pergunta } = await searchParams;
  // texto vindo de outra área (Stack Builder, Biblioteca, Projetos…): só preenche a caixa
  const prefill = typeof pergunta === "string" ? pergunta.replace(/\r\n?/g, "\n").trim().slice(0, AGENT_PREFILL_MAX) : "";
  return (
    <AreaScreen areaId="agente" compact>
      <AgentPage conversationId={typeof c === "string" ? c : null} prefill={prefill} />
    </AreaScreen>
  );
}
