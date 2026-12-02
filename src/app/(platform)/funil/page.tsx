import { areaMetadata } from "@/config/metadata";
import { siteConfig } from "@/config/site";
import { FunnelBoard } from "@/features/crm/FunnelBoard";
import { getCrmBoard } from "@/features/crm/server";
import { AreaScreen } from "@/features/platform/AreaScreen";

export const metadata = areaMetadata("funil");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Page({ searchParams }: Props) {
  const [board, params] = await Promise.all([getCrmBoard(), searchParams]);
  const openId = typeof params.c === "string" ? params.c : null;
  return (
    <AreaScreen areaId="funil" compact>
      <div className="mt-10 grid min-w-0 grid-cols-1 gap-6 md:mt-12 md:gap-8">
        {!board ? (
          <p role="alert" className="rounded-2xl border border-warn/40 bg-warn/5 px-4 py-3 text-sm text-ink-100">
            O Funil ainda não está ligado: aplique no Supabase o SQL <code>20261220000000_funil.sql</code> (depois das migrações das Cobranças).
          </p>
        ) : (
          <FunnelBoard key={`${params.novo === "1" ? "novo" : ""}:${openId ?? ""}`} initial={board} origin={siteConfig.url} openNew={params.novo === "1"} openId={openId} />
        )}
      </div>
    </AreaScreen>
  );
}
