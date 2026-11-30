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

  return (
    <div className="px-(--gutter) py-8 md:py-12 lg:py-14">
      <div className="mx-auto max-w-3xl">
        <SectionLabel>Assinatura</SectionLabel>
        <h1 className="font-display mt-6 text-display-lg text-ink-50">{product.kind === "plan" ? "Assinar o plano" : "Contratar hospedagem"}</h1>

        {params.voltou === "1" && (
          <p role="status" className="mt-6 border border-ink-600 bg-ink-950 px-4 py-3 text-[0.875rem] text-ink-200">
            O pagamento não foi concluído. Você pode tentar de novo quando quiser.
          </p>
        )}

        <section aria-label="Resumo" className="mt-8 border border-signal/50 bg-signal-ghost/30 p-5 md:p-6">
          <p className="text-[0.9375rem] text-ink-50">{product.name.replace("FORGE · ", "")}</p>
          {promo ? (
            <>
              <p className="font-display mt-2 text-3xl text-ink-50">{formatCents(product.firstCents)}</p>
              <p className="text-[0.875rem] text-ink-400">no 1º pagamento</p>
              <p className="mt-1 text-[0.9375rem] text-ink-100">
                A partir do 2º mês: <strong>{formatCents(product.monthlyCents)}/mês</strong>
              </p>
            </>
          ) : (
            <p className="font-display mt-2 text-3xl text-ink-50">
              {formatCents(product.monthlyCents)}
              <span className="text-base text-ink-400">/mês</span>
            </p>
          )}
          <p className="mt-3 text-[0.8125rem] text-ink-400">
            O acesso começa assim que o pagamento é confirmado e vale até o fim do período pago. Cancele a renovação quando quiser em{" "}
            <Link href={routes.account} className="text-signal underline underline-offset-2">
              Sua conta
            </Link>
            .
          </p>
        </section>

        <div className="mt-8">
          <CheckoutForm product={product.id} defaultName={session.user.name.includes(" ") ? session.user.name : ""} askDocument={askDocument} cardReady={cardReady} />
        </div>
      </div>
    </div>
  );
}
