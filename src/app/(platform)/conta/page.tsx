import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/auth";
import { signInPath } from "@/auth/paths";
import { AreaIcon } from "@/components/ui/AreaIcon";
import { Button } from "@/components/ui/Button";
import { routes } from "@/config/site";
import { plans } from "@/data/plans";
import { accessLabels } from "@/domain/access";
import { DeleteAccount } from "@/features/auth/DeleteAccount";
import { SignOutForm } from "@/features/auth/SignOutForm";
import { BillingStatus, getBillingStatus, PaymentNotice } from "@/features/billing/BillingStatus";
import { Eyebrow } from "@/features/platform/ui";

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
  const billing = await getBillingStatus();
  const initial = (session.user.name.trim().charAt(0) || session.user.email.charAt(0)).toLocaleUpperCase("pt-BR");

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
    <div className="relative isolate px-(--gutter) py-8 md:py-12 lg:py-14">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(60%_70%_at_30%_0%,rgb(12_90_50/0.32),transparent_75%)]" />
      <div className="mx-auto max-w-3xl">
        <Eyebrow>Conta</Eyebrow>
        <h1 className="font-headline mt-5 text-[clamp(2.25rem,4.6vw,3.75rem)] text-ink-50">Sua conta</h1>

        {paid && <PaymentNotice status={billing} />}
        {reactivated && (
          <p role="status" className="mt-8 rounded-2xl border border-signal/30 bg-signal/[0.07] px-5 py-4 text-[0.875rem] text-signal">
            Que bom ter você de volta: a exclusão da sua conta foi cancelada.
          </p>
        )}

        <section aria-label="Seus dados" className="card-glass mt-10 overflow-hidden rounded-[28px]">
          <div className="flex items-center gap-4 border-b border-white/[0.06] p-5 md:p-6">
            <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-signal to-signal-dim text-[1.375rem] font-bold text-void">
              {initial}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[1.125rem] font-semibold tracking-tight text-ink-50">{session.user.name}</p>
              <p className="truncate text-[0.875rem] text-ink-400">{session.user.email}</p>
            </div>
            <span className={plan || session.isAdmin ? "rounded-full bg-signal/12 px-3 py-1 text-[0.75rem] font-medium text-signal" : "rounded-full bg-white/[0.06] px-3 py-1 text-[0.75rem] text-ink-300"}>
              {session.isAdmin ? "Admin" : plan ? `Plano ${plan.name}` : "Sem plano"}
            </span>
          </div>
          <dl>
            {rows.map(([label, value]) => (
              <div key={label} className="grid grid-cols-1 gap-1 border-b border-white/[0.06] px-5 py-4 last:border-b-0 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-4 md:px-6">
                <dt className="text-[0.8125rem] text-ink-500">{label}</dt>
                <dd className="truncate text-[0.9375rem] text-ink-100">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <BillingStatus status={billing} />

        <div className="mt-8 flex flex-wrap items-center gap-3">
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

        <section aria-labelledby="excluir" className="mt-14 rounded-[24px] border border-danger/25 bg-danger/[0.04] p-5 md:p-6">
          <h2 id="excluir" className="mb-4 flex items-center gap-2.5 text-[1.0625rem] font-semibold tracking-tight text-danger">
            <AreaIcon name="sair" size={18} />
            Zona de perigo
          </h2>
          <DeleteAccount email={session.user.email} />
        </section>
      </div>
    </div>
  );
}
