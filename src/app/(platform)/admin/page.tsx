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
import { AreaIcon } from "@/components/ui/AreaIcon";
import { LIST, ROW } from "@/components/ui/ListRow";
import { StatusChip } from "@/components/ui/Tone";
import { KeyValue, Panel, StatCard } from "@/features/platform/ui";
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = {
  title: "Painel administrativo",
  robots: { index: false, follow: false },
};

const providerLabel = (p: string) => (p === "google" ? "Google" : p === "email" ? "E-mail" : p);
const planName = (id: string | null) => plans.find((p) => p.id === id)?.name ?? "—";
const statusLabel: Record<string, string> = { active: "Ativa", past_due: "Pagamento pendente", canceled: "Cancelada" };

const fmtShort = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
const short = (iso: string | null) => (iso ? fmtShort.format(new Date(iso)).replace(",", "") : "—");
const COLS = "md:grid-cols-[minmax(0,1.8fr)_minmax(0,0.7fr)_minmax(0,0.9fr)_minmax(0,0.9fr)_minmax(0,0.7fr)_minmax(0,0.9fr)]";

/** Rótulo que só aparece no celular (no computador o cabeçalho da lista já diz). */
const Cell = ({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) => (
  <span className={cn("min-w-0 truncate text-[0.8125rem] text-ink-300 md:text-[0.875rem]", className)}>
    <span className="text-ink-500 md:hidden">{label}: </span>
    {children}
  </span>
);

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
    <AdminFrame title="Panorama" current={routes.admin} summary="Usuários, pagamentos, afiliados e sites num lugar só. O painel só lê dados; o que muda algo pede confirmação.">
      <BillingHealth />
      {!overview ? (
        <p role="alert" className="mt-8 rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-ink-50">
          Não foi possível carregar os dados. Confira se o SQL de administração foi aplicado no Supabase.
        </p>
      ) : (
        <>
          <section aria-label="Usuários" className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-6">
            <StatCard icon="conta" label="Usuários" value={overview.users_total} />
            <StatCard icon="novo" label="Novos · 7 dias" value={overview.users_7d} tint="tint-mint" />
            <StatCard icon="novo" label="Novos · 30 dias" value={overview.users_30d} tint="tint-mint" />
            <StatCard icon="painel" label="Ativos · 7 dias" value={overview.active_7d} hint="entraram na semana" />
            <StatCard
              icon="planos"
              label="Assinaturas ativas"
              value={overview.subscriptions.filter((s) => s.status === "active").reduce((n, s) => n + s.count, 0)}
            />
            <StatCard icon="sair" label="Exclusões pendentes" value={overview.deletions_pending} hint="na carência de 15 dias" tint="tint-mint" />
          </section>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <SignupsChart data={overview.signups_daily} className="lg:col-span-2" />

            <div className="grid content-start gap-6">
              <Panel title="Forma de entrada" id="entrada">
                {Object.entries(overview.providers).length === 0 ? (
                  <p className="text-sm text-ink-400">Nenhum usuário ainda.</p>
                ) : (
                  <dl>
                    {Object.entries(overview.providers).map(([provider, n]) => (
                      <KeyValue key={provider} label={providerLabel(provider)} value={n} />
                    ))}
                  </dl>
                )}
              </Panel>

              <Panel title="Assinaturas" id="assinaturas">
                {overview.subscriptions.length === 0 ? (
                  <p className="text-sm text-ink-400">Nenhuma assinatura ainda.</p>
                ) : (
                  <dl>
                    {overview.subscriptions.map((s) => (
                      <KeyValue key={`${s.plan}-${s.status}`} label={`${planName(s.plan)} · ${statusLabel[s.status] ?? s.status}`} value={s.count} />
                    ))}
                  </dl>
                )}
              </Panel>

              <Panel title="Conteúdo" id="conteudo">
                <dl>
                  {[
                    ["Documentos na Biblioteca", library.total],
                    ["Publicados", library.published],
                    ["Com playground", library.playgrounds],
                    ["Áreas disponíveis", `${available} de ${areas.length}`],
                  ].map(([label, value]) => (
                    <KeyValue key={label} label={label} value={value} />
                  ))}
                </dl>
              </Panel>
            </div>
          </div>

          <Panel title="Últimos cadastros" id="recentes" className="mt-6">
            {overview.recent_users.length === 0 ? (
              <p className="text-sm text-ink-400">Nenhum usuário ainda.</p>
            ) : (
              <>
                <div aria-hidden="true" className={cn("mb-2 hidden gap-4 px-4 text-[0.75rem] text-ink-500 md:grid", COLS)}>
                  {["E-mail", "Entrada", "Cadastro", "Último acesso", "Plano", "Conta"].map((h) => (
                    <span key={h}>{h}</span>
                  ))}
                </div>
                <ul className={LIST}>
                  {overview.recent_users.map((u) => (
                    <li key={u.email + u.created_at} className={cn(ROW, "grid grid-cols-2 gap-x-4 gap-y-1.5 md:items-center", COLS)}>
                      <span className="col-span-2 min-w-0 truncate text-[0.9375rem] text-ink-50 md:col-span-1">{u.email}</span>
                      <Cell label="Entrada">{providerLabel(u.provider)}</Cell>
                      <Cell label="Cadastro" className="tabular-nums">
                        {short(u.created_at)}
                      </Cell>
                      <Cell label="Último acesso" className="tabular-nums">
                        {short(u.last_sign_in_at)}
                      </Cell>
                      <Cell label="Plano">{planName(u.plan)}</Cell>
                      <span className="min-w-0">
                        {u.deletion_pending ? <StatusChip tone="late">Exclusão pendente</StatusChip> : <StatusChip tone="off">Normal</StatusChip>}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Panel>

          {affiliates && (
            <section aria-labelledby="afiliados" className="mt-6">
              <h2 id="afiliados" className="sr-only">
                Afiliados
              </h2>
              <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
                <StatCard icon="cobrancas" label={`A pagar · ${day(affiliates.current_period)}`} value={brl(payable(affiliates.affiliates))} hint="repasse atual dos afiliados" />
                <StatCard icon="afiliados" label="Afiliados" value={affiliates.affiliates.length} hint={`${affiliates.affiliates.filter((a) => a.status === "active").length} ativos`} tint="tint-mint" />
                <StatCard icon="conta" label="Contas por afiliados · 30 dias" value={affiliates.origins.affiliates_30d} hint={`${affiliates.origins.dono_30d} diretas`} tint="tint-mint" />
                <Link href={`${routes.admin}/afiliados`} className="card-3d group flex min-w-0 flex-col justify-between gap-4 rounded-[22px] p-4 sm:rounded-[24px] sm:p-5">
                  <span className="flex items-center gap-2.5 text-[0.8125rem] text-ink-300">
                    <span className="tile-3d size-8 shrink-0 rounded-xl sm:size-9">
                      <AreaIcon name="afiliados" size={16} />
                    </span>
                    Repasses
                  </span>
                  <span className="flex items-center justify-between gap-2 text-[1.0625rem] font-medium text-ink-50 group-hover:text-signal">
                    Ver afiliados
                    <span aria-hidden="true">→</span>
                  </span>
                </Link>
              </div>
            </section>
          )}

          <PublishedSites />
        </>
      )}
    </AdminFrame>
  );
}
