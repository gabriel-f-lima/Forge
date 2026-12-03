import { areaMetadata } from "@/config/metadata";
import { AreaScreen } from "@/features/platform/AreaScreen";
import { prospectCategories } from "@/features/prospect/config";
import { cleanText } from "@/features/sites/doc";
import { SitesPanel } from "@/features/sites/projects/SitesPanel";
import { parseStyleChoice } from "@/features/sites/styles";
import { UUID } from "@/lib/http/same-origin";

export const metadata = areaMetadata("projetos");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Page({ searchParams }: Props) {
  const sp = await searchParams;
  const filtro = sp.filtro;
  // formulário preenchido pelo link do Agente (preparar_site): nada é criado sem a pessoa tocar em Criar
  const draft =
    sp.novo === "1"
      ? {
          name: cleanText(sp.nome, 120),
          niche: prospectCategories.some((c) => c.id === sp.nicho) ? String(sp.nicho) : "",
          style: parseStyleChoice(sp.estilo),
          notes: cleanText(sp.notas, 500),
          fromAgent: sp.de === "agente",
          fromFunnel: sp.de === "funil",
          lead: typeof sp.cliente === "string" && UUID.test(sp.cliente) ? sp.cliente : null,
        }
      : null;
  return (
    <AreaScreen areaId="projetos" compact>
      <SitesPanel filter={typeof filtro === "string" ? filtro : undefined} draft={draft} />
    </AreaScreen>
  );
}
