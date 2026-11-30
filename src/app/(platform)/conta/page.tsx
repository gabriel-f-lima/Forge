import type { Metadata } from "next";
import { SignOutForm } from "@/features/auth/SignOutForm";
import { redirect } from "next/navigation";
import { getSession } from "@/auth";
import { signInPath } from "@/auth/paths";
import { Corners } from "@/components/matrix/Corners";
import { Button } from "@/components/ui/Button";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { routes } from "@/config/site";
import { plans } from "@/data/plans";
import { accessLabels } from "@/domain/access";
import { DeleteAccount } from "@/features/auth/DeleteAccount";
import { BillingStatus } from "@/features/billing/BillingStatus";

export const metadata: Metadata = {
  title: "Sua conta",
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AccountPage({ searchParams }: Props) {
  const session = await getSession();
  if (!session) redirect(signInPath(routes.account));
  const plan = plans.find((p) => p.id === session.plan);
  const params = await searchParams;
  const reactivated = params.reativada === "1";
  const paid = params.pagamento === "ok";

  const rows = [
    ["Nome", session.user.name],
    ["E-mail", session.user.email],
    ["Plano", plan?.name ?? "Sem assinatura"],
    [
      "Acesso",
      session.isAdmin ? "Administrador · acesso total" : session.adminPending ? "Administrador · confirme o código de 2 fatores no painel" : accessLabels[session.access],
    ],
  ];

  return (
    <div className="px-(--gutter) py-8 md:py-12 lg:py-14">
      <div className="mx-auto max-w-2xl">
        <SectionLabel>Conta</SectionLabel>
        <h1 className="font-display mt-6 text-display-lg text-ink-50">Sua conta</h1>

        {paid && (
          <p role="status" className="mt-8 border border-signal/40 bg-signal-ghost px-4 py-3 text-[0.875rem] text-signal">
            Pagamento enviado. Assim que o Asaas confirmar (no cartão, em segundos), seu acesso é liberado: recarregue a página.
          </p>
        )}
        {reactivated && (
          <p role="status" className="mt-8 border border-signal/40 bg-signal-ghost px-4 py-3 text-[0.875rem] text-signal">
            Que bom ter você de volta: a exclusão da sua conta foi cancelada.
          </p>
        )}

        <dl className="relative mt-10 border border-ink-700 bg-ink-950">
          <Corners size={5} />
          {rows.map(([label, value]) => (
            <div key={label} className="grid grid-cols-1 gap-1 border-b border-ink-700 p-4 last:border-b-0 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-4">
              <dt className="label-sys text-[0.625rem] text-ink-500 sm:pt-0.5">{label}</dt>
              <dd className="truncate text-[0.9375rem] text-ink-100">{value}</dd>
            </div>
          ))}
        </dl>

        <BillingStatus />

        <div className="mt-8 flex flex-wrap items-center gap-4">
          {(session.isAdmin || session.adminPending) && (
            <Button href={routes.admin} arrow>
              Painel administrativo
            </Button>
          )}
          <Button href={routes.plans} variant="secondary">
            Ver planos
          </Button>
          <Button href={routes.affiliatePanel} variant="secondary">
            Programa de afiliados
          </Button>
          <SignOutForm />
        </div>

        <section aria-labelledby="excluir" className="mt-16 border-t border-ink-700 pt-8">
          <h2 id="excluir" className="label-sys mb-4 text-danger">
            Zona de perigo
          </h2>
          <DeleteAccount email={session.user.email} />
        </section>
      </div>
    </div>
  );
}
