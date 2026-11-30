import type { Metadata } from "next";
import Link from "next/link";
import { areas } from "@/config/areas";
import { routes } from "@/config/site";
import { plans } from "@/data/plans";
import { AdminFrame } from "@/features/admin/AdminFrame";
import { BillingHealth } from "@/features/admin/BillingHealth";
import { getAdminAffiliates, payable } from "@/features/admin/affiliates";
import { guardAdmin } from "@/features/admin/mfa";
import { MfaGate } from "@/features/admin/MfaGate";
import { PublishedSites } from "@/features/admin/PublishedSites";
import { day } from "@/features/affiliates/AffiliateDashboard";
import { brl } from "@/features/affiliates/config";
import { SignupsChart } from "@/features/admin/SignupsChart";
import { getAdminOverview } from "@/services/admin.service";
import { getLibraryStats } from "@/services/library.service";

export const metadata: Metadata = {
  title: "Painel administrativo",
  robots: { index: false, follow: false },
};

const dateTime = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });
const when = (iso: string | null) => (iso ? dateTime.format(new Date(iso)) : "—");
const providerLabel = (p: string) => (p === "google" ? "Google" : p === "email" ? "E-mail" : p);
const planName = (id: string | null) => plans.find((p) => p.id === id)?.name ?? "—";
const statusLabel: Record<string, string> = { active: "Ativa", past_due: "Pagamento pendente", canceled: "Cancelada" };

function Stat({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="bg-ink-950 p-4 md:p-5">
      <p className="label-sys text-[0.625rem] text-ink-500">{label}</p>
      <p className="font-display mt-3 text-3xl text-ink-50">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-500">{hint}</p>}
    </div>
  );
}

export default async function AdminPage() {
  const gate = await guardAdmin(routes.admin);
  if (gate.state !== "ok") {
    return (
      <AdminFrame title="Painel administrativo">
        <MfaGate gate={gate} />
      </AdminFrame>
    );
  }

  const [overview, library, affiliates] = await Promise.all([getAdminOverview(), getLibraryStats(), getAdminAffiliates(null)]);
  const available = areas.filter((a) => a.status === "available").length;

  return (
    <AdminFrame title="Panorama" current={routes.admin}>
      <BillingHealth />
      {!overview ? (
        <p role="alert" className="mt-10 border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
          Não foi possível carregar os dados. Confira se o SQL de administração foi aplicado no Supabase.
        </p>
      ) : (
        <>
          <section aria-label="Usuários" className="mt-10 grid grid-cols-2 gap-px border border-ink-700 bg-ink-700 md:grid-cols-3 lg:grid-cols-6">
            <Stat label="Usuários" value={overview.users_total} />
            <Stat label="Novos · 7 dias" value={overview.users_7d} />
            <Stat label="Novos · 30 dias" value={overview.users_30d} />
            <Stat label="Ativos · 7 dias" value={overview.active_7d} hint="entraram na semana" />
            <Stat
              label="Assinaturas ativas"
              value={overview.subscriptions.filter((s) => s.status === "active").reduce((n, s) => n + s.count, 0)}
            />
            <Stat label="Exclusões pendentes" value={overview.deletions_pending} hint="na carência de 15 dias" />
          </section>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <SignupsChart data={overview.signups_daily} />
            </div>

            <div className="grid content-start gap-6">
              <section aria-labelledby="entrada" className="border border-ink-700 bg-ink-950 p-5">
                <h2 id="entrada" className="label-sys text-ink-400">
                  Forma de entrada
                </h2>
                <dl className="mt-4 grid gap-2 text-sm">
                  {Object.entries(overview.providers).length === 0 && <p className="text-ink-500">Nenhum usuário ainda.</p>}
                  {Object.entries(overview.providers).map(([provider, n]) => (
                    <div key={provider} className="flex justify-between border-b border-ink-800 pb-2 last:border-0">
                      <dt className="text-ink-300">{providerLabel(provider)}</dt>
                      <dd className="font-mono text-ink-50">{n}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section aria-labelledby="assinaturas" className="border border-ink-700 bg-ink-950 p-5">
                <h2 id="assinaturas" className="label-sys text-ink-400">
                  Assinaturas
                </h2>
                {overview.subscriptions.length === 0 ? (
                  <p className="mt-4 text-sm text-ink-500">Nenhuma assinatura ainda.</p>
                ) : (
                  <dl className="mt-4 grid gap-2 text-sm">
                    {overview.subscriptions.map((s) => (
                      <div key={`${s.plan}-${s.status}`} className="flex justify-between gap-3 border-b border-ink-800 pb-2 last:border-0">
                        <dt className="text-ink-300">
                          {planName(s.plan)} · {statusLabel[s.status] ?? s.status}
                        </dt>
                        <dd className="font-mono text-ink-50">{s.count}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </section>

              <section aria-labelledby="conteudo" className="border border-ink-700 bg-ink-950 p-5">
                <h2 id="conteudo" className="label-sys text-ink-400">
                  Conteúdo
                </h2>
                <dl className="mt-4 grid gap-2 text-sm">
                  {[
                    ["Documentos na Biblioteca", library.total],
                    ["Publicados", library.published],
                    ["Com playground", library.playgrounds],
                    ["Áreas disponíveis", `${available} de ${areas.length}`],
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between border-b border-ink-800 pb-2 last:border-0">
                      <dt className="text-ink-300">{label}</dt>
                      <dd className="font-mono text-ink-50">{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            </div>
          </div>

          <section aria-labelledby="recentes" className="mt-6 border border-ink-700 bg-ink-950">
            <h2 id="recentes" className="label-sys p-5 pb-0 text-ink-400">
              Últimos cadastros
            </h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[44rem] text-left text-sm">
                <thead>
                  <tr className="label-sys text-[0.625rem] text-ink-500">
                    {["E-mail", "Entrada", "Cadastro", "Último acesso", "Plano", "Situação"].map((h) => (
                      <th key={h} className="px-5 py-3 font-normal">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {overview.recent_users.map((u) => (
                    <tr key={u.email + u.created_at} className="border-t border-ink-800">
                      <td className="max-w-[16rem] truncate px-5 py-3 text-ink-100">{u.email}</td>
                      <td className="px-5 py-3 text-ink-300">{providerLabel(u.provider)}</td>
                      <td className="px-5 py-3 font-mono text-[0.8125rem] text-ink-300">{when(u.created_at)}</td>
                      <td className="px-5 py-3 font-mono text-[0.8125rem] text-ink-300">{when(u.last_sign_in_at)}</td>
                      <td className="px-5 py-3 text-ink-300">{planName(u.plan)}</td>
                      <td className="px-5 py-3">
                        {u.deletion_pending ? <span className="text-danger">Exclusão pendente</span> : <span className="text-ink-300">Ativa</span>}
                      </td>
                    </tr>
                  ))}
                  {overview.recent_users.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-5 py-6 text-ink-500">
                        Nenhum usuário ainda.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {affiliates && (
            <section aria-labelledby="afiliados" className="mt-6 grid grid-cols-2 gap-px border border-ink-700 bg-ink-700 lg:grid-cols-4">
              <h2 id="afiliados" className="sr-only">
                Afiliados
              </h2>
              <Stat label={`A pagar · ${day(affiliates.current_period)}`} value={brl(payable(affiliates.affiliates))} hint="repasse atual dos afiliados" />
              <Stat label="Afiliados" value={affiliates.affiliates.length} hint={`${affiliates.affiliates.filter((a) => a.status === "active").length} ativos`} />
              <Stat label="Contas por afiliados · 30 dias" value={affiliates.origins.affiliates_30d} hint={`${affiliates.origins.dono_30d} diretas`} />
              <Link href={`${routes.admin}/afiliados`} className="group flex flex-col justify-between bg-ink-950 p-4 hover:bg-ink-900 md:p-5">
                <span className="label-sys text-[0.625rem] text-ink-500">Repasses</span>
                <span className="mt-3 text-lg text-ink-50 group-hover:text-signal">Ver afiliados →</span>
              </Link>
            </section>
          )}

          <PublishedSites />
        </>
      )}
    </AdminFrame>
  );
}
