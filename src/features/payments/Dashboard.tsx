"use client";

import { useState } from "react";
import { AutoSync } from "./AutoSync";
import { ChargeForm } from "./ChargeForm";
import { ChargeList } from "./ChargeList";
import { DuePanel } from "./DuePanel";
import { Kpis } from "./Kpis";
import { AccountPanel, PayBanners, PayHeader } from "./PayHeader";
import { SalesChart } from "./SalesChart";
import { Sheet } from "./Sheet";
import type { PayOverview } from "./types";

/** Painel de vendas (com o Asaas conectado). Nova cobrança e conexão abrem em janela. */
export function PaymentsDashboard({
  overview,
  today,
  openNew = false,
}: {
  overview: PayOverview & { connection: NonNullable<PayOverview["connection"]> };
  today: string;
  /** Veio da busca (Ctrl/⌘+K) com "nova cobrança": já abre a janela. */
  openNew?: boolean;
}) {
  const [sheet, setSheet] = useState<null | "new" | "account">(openNew ? "new" : null);
  const close = () => setSheet(null);
  return (
    <div className="grid min-w-0 grid-cols-1 gap-5 md:gap-6">
      <AutoSync />
      <PayHeader connection={overview.connection} onNew={() => setSheet("new")} onAccount={() => setSheet("account")} />
      <PayBanners connection={overview.connection} />
      <Kpis totals={overview.totals} months={overview.months} upcomingTotal={overview.upcoming_total} upcomingCount={overview.upcoming.length} lateCount={overview.late.length} />
      <div className="grid min-w-0 grid-cols-1 gap-5 md:gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <SalesChart months={overview.months} />
        <DuePanel upcoming={overview.upcoming} late={overview.late} today={today} />
      </div>
      <ChargeList charges={overview.charges} onNew={() => setSheet("new")} />

      <Sheet open={sheet === "new"} onClose={close} title="Nova cobrança" description="Criada direto no seu Asaas, com link de pagamento e mensagem pronta para o WhatsApp." wide>
        <ChargeForm today={today} sites={overview.sites} />
      </Sheet>
      <Sheet open={sheet === "account"} onClose={close} title="Sua conexão com o Asaas">
        <AccountPanel connection={overview.connection} />
      </Sheet>
    </div>
  );
}
