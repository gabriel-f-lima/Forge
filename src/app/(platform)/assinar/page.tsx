import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/auth";
import { signInPath } from "@/auth/paths";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { routes } from "@/config/site";
import { CheckoutForm } from "@/features/billing/CheckoutForm";
import { formatCents, getProduct } from "@/features/billing/products";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Assinar",
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function CheckoutPage({ searchParams }: Props) {
  const params = await searchParams;
  const id = typeof params.produto === "string" ? params.produto : "";
  const session = await getSession();
  if (!session) redirect(signInPath(`${routes.checkout}?produto=${encodeURIComponent(id)}`));
  const product = getProduct(id);
  if (!product) redirect(routes.plans);
  const promo = product.firstCents !== product.monthlyCents;
  const supabase = await createClient();
  const { data: status } = supabase ? await supabase.rpc("billing_my_status") : { data: null };
  const billing = status as { has_customer?: boolean; card_ready?: boolean } | null;
  const askDocument = !billing?.has_customer;
  const cardReady = billing?.card_ready === true;

  const trust = [
    "Pagamento processado pelo Asaas, com página segura",
    "Garantia de 7 dias: desistiu, recebe 100% de volta",
    "Cancele a renovação quando quiser, sem multa",
  ];
  const guarantees = (
    <>
      <ul className="grid gap-2.5 p-5 text-[0.8125rem] text-ink-300">
        {trust.map((t) => (
          <li key={t} className="flex items-start gap-2.5">
            <span aria-hidden="true" className="mt-[0.45rem] block size-1.5 shrink-0 bg-signal" />
            {t}
          </li>
        ))}
      </ul>
      <p className="border-t border-ink-800 px-5 py-4 text-[0.75rem] leading-relaxed text-ink-400">
        O acesso começa assim que o pagamento é confirmado e vale até o fim do período pago. A renovação é gerenciada em{" "}
        <Link href={routes.accountPlan} className="text-signal underline underline-offset-2">
          Configurações → Plano
        </Link>
        .
      </p>
    </>
  );

  return (
    <div className="px-(--gutter) py-8 md:py-12 lg:py-14">
      <div className="mx-auto max-w-5xl">
        <SectionLabel>Assinatura</SectionLabel>
        <h1 className="font-display mt-6 text-display-lg text-ink-50">{product.kind === "plan" ? "Assinar o plano" : "Contratar hospedagem"}</h1>

        {params.voltou === "1" && (
          <p role="status" className="mt-6 border border-ink-600 bg-ink-950 px-4 py-3 text-[0.875rem] text-ink-200">
            O pagamento não foi concluído. Você pode tentar de novo quando quiser.
          </p>
        )}

        <div className="mt-8 grid gap-8 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-12">
          {/* resumo: em cima no celular, ao lado (fixo) no computador */}
          <aside aria-label="Resumo do pedido" className="grid h-fit gap-px border border-ink-700 bg-ink-700 lg:sticky lg:top-8 lg:order-last">
            <div className="bg-ink-950 p-5">
              <p className="label-sys text-[0.625rem] text-ink-400">Seu pedido</p>
              <p className="mt-2 text-[0.9375rem] text-ink-50">{product.name.replace("FORGE · ", "")}</p>
              {promo ? (
                <>
                  <p className="font-display mt-3 text-3xl text-ink-50">{formatCents(product.firstCents)}</p>
                  <p className="text-[0.8125rem] text-ink-400">no 1º pagamento</p>
                  <p className="mt-3 border-t border-ink-800 pt-3 text-[0.875rem] text-ink-100">
                    A partir do 2º mês: <strong>{formatCents(product.monthlyCents)}/mês</strong>
                  </p>
                  {product.note && <p className="mt-2 text-[0.75rem] leading-relaxed text-warn">{product.note}</p>}
                </>
              ) : (
                <p className="font-display mt-3 text-3xl text-ink-50">
                  {formatCents(product.monthlyCents)}
                  <span className="text-base text-ink-400">/mês</span>
                </p>
              )}
            </div>
            {/* no celular, as garantias vão para baixo do botão (o resumo fica curto em cima) */}
            <div className="hidden bg-ink-950 lg:block">{guarantees}</div>
          </aside>

          <div className="grid gap-8">
            <CheckoutForm
              product={product.id}
              defaultName={session.user.name.includes(" ") ? session.user.name : ""}
              askDocument={askDocument}
              cardReady={cardReady}
              price={formatCents(product.firstCents)}
            />
            <div className="border border-ink-700 bg-ink-950 lg:hidden">{guarantees}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
