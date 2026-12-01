import { getSession } from "@/auth";
import { areaMetadata } from "@/config/metadata";
import { getLabOverview } from "@/features/labs/data";
import { LabsPage } from "@/features/labs/LabsPage";
import { AreaScreen } from "@/features/platform/AreaScreen";

export const metadata = areaMetadata("laboratorios");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Page({ searchParams }: Props) {
  const [session, overview, params] = await Promise.all([getSession(), getLabOverview(), searchParams]);
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  return (
    <AreaScreen areaId="laboratorios" compact>
      {overview ? (
        <LabsPage
          overview={overview}
          canHigh={Boolean(session && (session.plan === "forge" || session.isAdmin))}
          initialTab={one(params.aba)}
          initialExperiment={one(params.experimento) ?? null}
        />
      ) : (
        <p role="alert" className="mt-10 rounded-2xl border border-warn/40 bg-warn/5 px-4 py-3 text-sm text-ink-100">
          Os Laboratórios ainda não estão ligados: aplique no Supabase o SQL <code>20261214000000_labs.sql</code>.
        </p>
      )}
    </AreaScreen>
  );
}
