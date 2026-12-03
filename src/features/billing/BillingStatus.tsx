import Link from "next/link";
import { cn } from "@/lib/utils/cn";
import { routes } from "@/config/site";
import { hostingPackages, plans } from "@/data/plans";
import { createClient } from "@/lib/supabase/server";
import { CancelRenewal } from "./CancelRenewal";
import { formatCents, getProduct } from "./products";

interface Line {
  status: "active" | "past_due" | "canceled";
  period_end: string | null;
}
interface Order {
  id: string;
  product: string;
  method: "card" | "pix";
  first_cents: number;
  monthly_cents: number;
  created_at: string;
}
export interface BillingStatusData {
  plan: (Line & { plan: string }) | null;
  hosting: (Line & { package: string }) | null;
  orders: Order[];
}

const when = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
const nameOf = (product: string) =>
  plans.find((p) => p.id === product) ? `Plano ${plans.find((p) => p.id === product)!.name}` : `Hospedagem ${hostingPackages.find((h) => h.id === product)?.name ?? product}`;
const cents = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;
/** Valor da renovação gravado no pedido; sem ele (banco sem a migração 20261211), o preço atual do produto. */
const renewal = (o: Order) => (cents(o.monthly_cents) ? o.monthly_cents : (getProduct(o.product)?.monthlyCents ?? null));
// desconto só no 1º pagamento: avisa enquanto o 1º período não acabou
const inFirstMonth = (o: Order) =>
  cents(o.first_cents) && cents(o.monthly_cents) && o.first_cents !== o.monthly_cents && Date.now() - new Date(o.created_at).getTime() < 35 * 86_400_000;

/** Situação da assinatura e da hospedagem da pessoa (uma leitura por página). */
export async function getBillingStatus(): Promise<BillingStatusData | null> {
  const supabase = await createClient();
  const { data } = supabase ? await supabase.rpc("billing_my_status") : { data: null };
  return (data as BillingStatusData | null) ?? null;
}

/** Aviso ao voltar do pagamento: confirmado (com o valor da renovação) ou aguardando o Asaas. */
export function PaymentNotice({ status }: { status: BillingStatusData | null }) {
  const promo = status?.orders.find(inFirstMonth);
  const active = !!status?.orders.length && (status.plan?.status === "active" || status.hosting?.status === "active");
  return (
    <div role="status" className="mt-8 grid gap-2 rounded-2xl border border-signal/30 bg-signal/[0.07] px-5 py-4 text-[0.875rem] text-ink-50">
      {active ? (
        <p>
          <strong className="text-signal">Pagamento confirmado!</strong> Seu acesso já está liberado.
        </p>
      ) : (
        <p>
          <strong className="text-signal">Pagamento enviado.</strong> Assim que o Asaas confirmar (no cartão, em segundos; no Pix, logo após o pagamento), seu
          acesso é liberado: recarregue a página.
        </p>
      )}
      {promo && (
        <p className="text-ink-200">
          O 1º pagamento do {nameOf(promo.product)} foi de <strong>{formatCents(promo.first_cents)}</strong> (valor de lançamento). A partir do próximo mês, a
          renovação é de <strong>{formatCents(promo.monthly_cents)}/mês</strong>. Você pode cancelar a renovação abaixo quando quiser.
        </p>
      )}
    </div>
  );
}

/** Assinatura e hospedagem: até quando vale, quanto e como renova, e cancelar a renovação. */
export function BillingStatus({ status: s, className = "mt-10" }: { status: BillingStatusData | null; className?: string }) {
  if (!s) return null;
  const items = [
    s.plan && { key: s.plan.plan, line: s.plan as Line },
    s.hosting && { key: s.hosting.package, line: s.hosting as Line },
  ].filter(Boolean) as { key: string; line: Line }[];
  if (!items.length) return null;

  return (
    <section aria-labelledby="assinatura" className={cn("card-glass min-w-0 rounded-[22px] border border-white/[0.07] p-5 md:p-6", className)}>
      <h2 id="assinatura" className="mb-4 text-[1.0625rem] font-semibold tracking-tight text-ink-50">
        Assinatura
      </h2>
      <ul className="grid gap-px overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.06]">
        {items.map(({ key, line }) => {
          const order = s.orders.find((o) => o.product === key);
          const end = line.period_end ? when(line.period_end) : null;
          const value = order ? renewal(order) : null;
          const price = value ? formatCents(value) : "";
          return (
            <li key={key} className="grid gap-1.5 bg-[#0d110f] px-4 py-3">
              <p className="text-[0.9375rem] font-medium text-ink-50">{nameOf(key)}</p>
              <p className="text-[0.8125rem] text-ink-300">
                {line.status === "active"
                  ? end
                    ? order
                      ? `${order.method === "card" ? (price ? `Renova no cartão por ${price}/mês` : "Renova no cartão") : price ? `Próxima cobrança Pix de ${price} chega por e-mail` : "Próxima cobrança Pix chega por e-mail"} · acesso até ${end}`
                      : `Sem renovação · acesso até ${end}`
                    : "Ativo (liberado pela FORGE)"
                  : line.status === "past_due"
                    ? "Período pago terminou. Pague a cobrança pendente para voltar na hora."
                    : "Encerrado."}
              </p>
              {order && line.status === "active" && inFirstMonth(order) && (
                <p className="text-[0.75rem] text-warn">
                  Desconto de lançamento só no 1º pagamento ({formatCents(order.first_cents)}). A renovação é de {price}/mês.
                </p>
              )}
              {line.status === "active" && order && end && <CancelRenewal orderId={order.id} until={end} />}
              {line.status !== "active" && (
                <Link href={`${routes.checkout}?produto=${key}`} className="text-[0.8125rem] text-signal underline underline-offset-2">
                  Assinar de novo
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
