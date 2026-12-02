import { areaMetadata } from "@/config/metadata";
import { ConnectAsaas } from "@/features/payments/ConnectAsaas";
import { PaymentsDashboard } from "@/features/payments/Dashboard";
import { todaySp } from "@/features/payments/format";
import { getPayOverview } from "@/features/payments/server";
import { AreaScreen } from "@/features/platform/AreaScreen";
import { vapidKeys } from "@/lib/push/webpush";

export const metadata = areaMetadata("cobrancas");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const one = (v: string | string[] | undefined, max: number) => (typeof v === "string" ? v.slice(0, max) : undefined);

export default async function Page({ searchParams }: Props) {
  const [overview, params] = await Promise.all([getPayOverview(), searchParams]);
  // "Cobrar este cliente" no funil: nome, telefone, site e valor previsto já vêm preenchidos
  const cents = Number(one(params.valor, 12));
  const preset = {
    name: one(params.nome, 100),
    phone: one(params.tel, 20)?.replace(/\D/g, ""),
    site: one(params.site, 40),
    value: Number.isInteger(cents) && cents > 0 ? (cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 }) : undefined,
  };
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
          <PaymentsDashboard overview={{ ...overview, connection: overview.connection }} today={todaySp()} openNew={params.nova === "1"} pushKey={vapidKeys()?.publicKey ?? null} preset={preset} />
        )}
      </div>
    </AreaScreen>
  );
}
