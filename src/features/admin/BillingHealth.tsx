import { cn } from "@/lib/utils/cn";
import { getBillingHealth } from "./billing";
import { ConnectBilling } from "./ConnectBilling";

const dateTime = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });
const when = (iso: string | null | undefined) => (iso ? dateTime.format(new Date(iso)) : "—");

/** Quadro de pagamentos do admin: cada peça conferida e o botão de conectar ao banco. */
export async function BillingHealth() {
  const h = await getBillingHealth();
  const allOk = h.checks.every((c) => c.ok);
  return (
    <section aria-labelledby="pagamentos" className={cn("mt-10 border p-5 md:p-6", allOk ? "border-ink-700 bg-ink-950" : "border-warn/50 bg-warn/5")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="pagamentos" className="label-sys text-ink-300">
          Pagamentos (Asaas) · {allOk ? "tudo certo" : "atenção"}
        </h2>
        {h.canConnect && <ConnectBilling connected={h.connected} />}
      </div>
      <ul className="mt-4 grid gap-2">
        {h.checks.map((c) => (
          <li key={c.label} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[0.875rem]">
            <span aria-hidden="true" className={c.ok ? "text-signal" : "text-danger"}>
              {c.ok ? "✓" : "✕"}
            </span>
            <span className="text-ink-100">{c.label}</span>
            <span className={c.ok ? "text-ink-400" : "text-ink-200"}>{c.detail}</span>
          </li>
        ))}
      </ul>
      {h.status && (
        <p className="mt-4 text-[0.8125rem] text-ink-500">
          Último aviso do Asaas: {h.status.last_event_type ? `${h.status.last_event_type} · ${when(h.status.last_event_at)}` : "nenhum ainda"} · avisos recebidos:{" "}
          {h.status.events_total} · último pagamento aplicado: {when(h.status.last_payment_at)} · pedidos pendentes: {h.status.orders_pending} · ativos:{" "}
          {h.status.orders_active}
        </p>
      )}
    </section>
  );
}
