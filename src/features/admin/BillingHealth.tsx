import { StatusChip } from "@/components/ui/Tone";
import { cn } from "@/lib/utils/cn";
import { getBillingHealth } from "./billing";
import { ConnectBilling } from "./ConnectBilling";

const dateTime = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });
const when = (iso: string | null | undefined) => (iso ? dateTime.format(new Date(iso)) : "—");

/** Quadro de pagamentos do admin: cada peça conferida e o botão de conectar ao banco. */
export async function BillingHealth() {
  const h = await getBillingHealth();
  const allOk = h.checks.every((c) => c.ok);
  const facts = h.status
    ? [
        ["Último aviso do Asaas", h.status.last_event_type ? `${h.status.last_event_type} · ${when(h.status.last_event_at)}` : "nenhum ainda"],
        ["Avisos recebidos", String(h.status.events_total)],
        ["Último pagamento aplicado", when(h.status.last_payment_at)],
        ["Pedidos pendentes", String(h.status.orders_pending)],
        ["Ativos", String(h.status.orders_active)],
      ]
    : [];
  return (
    <section
      aria-labelledby="pagamentos"
      className={cn("card-3d mt-8 rounded-[24px] p-5 md:mt-10 md:p-6", allOk ? "tint-green" : "border-warn/40 [--tint:255_201_77]")}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="pagamentos" className="flex flex-wrap items-center gap-3 text-[1.125rem] font-semibold tracking-tight text-ink-50">
          Pagamentos (Asaas)
          <StatusChip tone={allOk ? "ok" : "wait"}>{allOk ? "tudo certo" : "atenção"}</StatusChip>
        </h2>
        {h.canConnect && <ConnectBilling connected={h.connected} />}
      </div>
      <ul className="mt-5 grid gap-2 md:grid-cols-2">
        {h.checks.map((c) => (
          <li key={c.label} className="flex min-w-0 items-start gap-3 rounded-2xl border border-white/[0.06] bg-black/20 px-3.5 py-3">
            <span
              aria-hidden="true"
              className={cn("grid size-6 shrink-0 place-items-center rounded-full text-[0.75rem] font-bold", c.ok ? "bg-signal/15 text-signal" : "bg-danger/15 text-[#ff8f8f]")}
            >
              {c.ok ? "✓" : "✕"}
            </span>
            <span className="min-w-0 text-[0.875rem] leading-snug">
              <span className="block text-ink-100">{c.label}</span>
              <span className={cn("block break-words", c.ok ? "text-ink-400" : "text-ink-200")}>{c.detail}</span>
            </span>
          </li>
        ))}
      </ul>
      {h.status && (
        <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/[0.06] pt-4 text-[0.8125rem]">
          {facts.map(([k, v]) => (
            <div key={k} className="flex gap-1.5">
              <dt className="text-ink-400">{k}: </dt>
              <dd className="text-ink-100">{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
