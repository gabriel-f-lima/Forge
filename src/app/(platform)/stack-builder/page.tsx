import { areaMetadata } from "@/config/metadata";
import { AreaScreen } from "@/features/platform/AreaScreen";
import { fromQuery } from "@/features/stack/engine";
import { StackBuilder } from "@/features/stack/StackBuilder";

export const metadata = areaMetadata("stack-builder");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Page({ searchParams }: Props) {
  // link compartilhado: abre com as mesmas respostas
  const initial = fromQuery(await searchParams);
  return (
    <AreaScreen areaId="stack-builder" compact>
      <StackBuilder initial={initial} />
    </AreaScreen>
  );
}
