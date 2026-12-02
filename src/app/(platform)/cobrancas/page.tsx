import { areaMetadata } from "@/config/metadata";
import { AutoSync } from "@/features/payments/AutoSync";
import { ChargeForm } from "@/features/payments/ChargeForm";
import { ChargeList } from "@/features/payments/ChargeList";
import { ConnectAsaas } from "@/features/payments/ConnectAsaas";
import { ConnectionCard } from "@/features/payments/ConnectionCard";
import { brl, todaySp } from "@/features/payments/format";
import { SalesChart } from "@/features/payments/SalesChart";
import { getPayOverview } from "@/features/payments/server";
import { AreaScreen } from "@/features/platform/AreaScreen";
import { cn } from "@/lib/utils/cn";

export const metadata = areaMetadata("cobrancas");

/** Número de dinheiro: cabe em 2 colunas no celular (o valor encolhe sem quebrar). */
function MoneyStat({ label, value, hint, alert = false }: { label: string; value: string; hint: string; alert?: boolean }) {
  return (
    <div className="card-glass flex min-w-0 flex-col gap-2 rounded-[22px] p-4 md:gap-3 md:rounded-[24px] md:p-5">
      <p className="text-[0.75rem] text-ink-300 md:text-[0.8125rem]">{label}</p>
      <p className={cn("font-headline text-[1.3125rem] whitespace-nowrap sm:text-[1.75rem] lg:text-[2.125rem]", alert ? "text-danger" : "text-ink-50")}>{value}</p>
      <p className="mt-auto text-[0.75rem] leading-snug text-ink-500 md:text-[0.8125rem]">{hint}</p>
    </div>
  );
}

export default async function Page() {
  const overview = await getPayOverview();
  const t = overview?.totals;
  return (
    <AreaScreen areaId="cobrancas" compact>
      <div className="mt-10 grid min-w-0 grid-cols-1 gap-6 md:mt-12 md:gap-8">
        {!overview ? (
          <p role="alert" className="rounded-2xl border border-warn/40 bg-warn/5 px-4 py-3 text-sm text-ink-100">
            As Cobranças ainda não estão ligadas: aplique no Supabase o SQL <code>20261215000000_cobrancas.sql</code>.
          </p>
        ) : !overview.connection ? (
          <ConnectAsaas />
        ) : (
          <>
            <AutoSync />
            <ConnectionCard connection={overview.connection} />
            {t && (
              <section aria-label="Resumo das vendas" className="grid min-w-0 grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
                <MoneyStat label="Recebido este mês" value={brl(t.received_month)} hint={`${brl(t.received_month_net)} líquido, sem as taxas do Asaas`} />
                <MoneyStat label="A receber" value={brl(t.pending)} hint="aguardando pagamento" />
                <MoneyStat label="Vencido" value={brl(t.overdue)} hint={t.overdue > 0 ? "mande um lembrete no WhatsApp" : "nada atrasado"} alert={t.overdue > 0} />
                <MoneyStat label="Receita mensal" value={brl(t.mrr)} hint={`${t.active_subscriptions} ${t.active_subscriptions === 1 ? "assinatura ativa" : "assinaturas ativas"}`} />
              </section>
            )}
            <SalesChart months={overview.months} />
            <section aria-labelledby="nova-cobranca" className="card-glass grid min-w-0 gap-5 rounded-[24px] p-5 md:p-7">
              <div className="grid gap-1">
                <h2 id="nova-cobranca" className="text-[1.125rem] font-semibold tracking-tight text-ink-50">
                  Nova cobrança
                </h2>
                <p className="text-[0.875rem] text-ink-300">Criada direto no seu Asaas, com link de pagamento e mensagem pronta para o WhatsApp.</p>
              </div>
              <ChargeForm today={todaySp()} sites={overview.sites} />
            </section>
            <ChargeList charges={overview.charges} />
          </>
        )}
      </div>
    </AreaScreen>
  );
}
