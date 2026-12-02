import { areaMetadata } from "@/config/metadata";
import { ConnectAsaas } from "@/features/payments/ConnectAsaas";
import { PaymentsDashboard } from "@/features/payments/Dashboard";
import { todaySp } from "@/features/payments/format";
import { getPayOverview } from "@/features/payments/server";
import { AreaScreen } from "@/features/platform/AreaScreen";
import { vapidKeys } from "@/lib/push/webpush";

export const metadata = areaMetadata("cobrancas");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Page({ searchParams }: Props) {
  const [overview, params] = await Promise.all([getPayOverview(), searchParams]);
  return (
    <AreaScreen areaId="cobrancas" compact>
      <div className="mt-10 grid min-w-0 grid-cols-1 gap-6 md:mt-12 md:gap-8">
        {!overview || !Array.isArray(overview.upcoming) || (overview.connection && !overview.connection.mode) ? (
          <p role="alert" className="rounded-2xl border border-warn/40 bg-warn/5 px-4 py-3 text-sm text-ink-100">
            As Cobranças ainda não estão ligadas: aplique no Supabase os SQL <code>20261215000000_cobrancas.sql</code>, <code>20261216000000_cobrancas_v2.sql</code> e <code>20261219000000_cobrancas_v3.sql</code>.
          </p>
        ) : !overview.connection ? (
          <ConnectAsaas />
        ) : (
          <PaymentsDashboard overview={{ ...overview, connection: overview.connection }} today={todaySp()} openNew={params.nova === "1"} pushKey={vapidKeys()?.publicKey ?? null} />
        )}
      </div>
    </AreaScreen>
  );
}
