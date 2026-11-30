import Link from "next/link";
import { routes } from "@/config/site";
import { hostingPackages, plans } from "@/data/plans";
import { createClient } from "@/lib/supabase/server";
import { CancelRenewal } from "./CancelRenewal";

interface Line {
  status: "active" | "past_due" | "canceled";
  period_end: string | null;
}
interface Status {
  plan: (Line & { plan: string }) | null;
  hosting: (Line & { package: string }) | null;
  orders: { id: string; product: string; method: "card" | "pix" }[];
}

const when = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Assinatura e hospedagem: até quando vale, como renova e cancelar a renovação. */
export async function BillingStatus() {
  const supabase = await createClient();
  const { data } = supabase ? await supabase.rpc("billing_my_status") : { data: null };
  const s = data as Status | null;
  if (!s) return null;
  const items = [
    s.plan && { key: s.plan.plan, name: `Plano ${plans.find((p) => p.id === s.plan!.plan)?.name ?? s.plan.plan}`, line: s.plan },
    s.hosting && { key: s.hosting.package, name: `Hospedagem ${hostingPackages.find((h) => h.id === s.hosting!.package)?.name ?? s.hosting.package}`, line: s.hosting },
  ].filter(Boolean) as { key: string; name: string; line: Line }[];
  if (!items.length) return null;

  return (
    <section aria-labelledby="assinatura" className="mt-10">
      <h2 id="assinatura" className="label-sys mb-4 text-ink-400">
        Assinatura
      </h2>
      <ul className="border border-ink-700 bg-ink-950">
        {items.map(({ key, name, line }) => {
          const order = s.orders.find((o) => o.product === key);
          const end = line.period_end ? when(line.period_end) : null;
          return (
            <li key={key} className="grid gap-2 border-b border-ink-700 p-4 last:border-b-0">
              <p className="text-[0.9375rem] text-ink-50">{name}</p>
              <p className="text-[0.8125rem] text-ink-300">
                {line.status === "active"
                  ? end
                    ? order
                      ? `${order.method === "card" ? "Renova no cartão" : "Próxima cobrança Pix chega por e-mail"} · acesso até ${end}`
                      : `Sem renovação · acesso até ${end}`
                    : "Ativo (liberado pela FORGE)"
                  : line.status === "past_due"
                    ? "Período pago terminou. Pague a cobrança pendente para voltar na hora."
                    : "Encerrado."}
              </p>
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
