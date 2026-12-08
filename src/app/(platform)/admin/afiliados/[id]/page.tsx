import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { plans } from "@/data/plans";
import { AdminFrame } from "@/features/admin/AdminFrame";
import { getAdminAffiliate, statusLabel, whatsappLink } from "@/features/admin/affiliates";
import { guardAdmin } from "@/features/admin/mfa";
import { MfaGate } from "@/features/admin/MfaGate";
import { RateControl } from "@/features/admin/RateControl";
import { day, Period, PlanTable } from "@/features/affiliates/AffiliateDashboard";
import { brl, formatPhone, PIX_TYPES, SOCIAL_NETWORKS } from "@/features/affiliates/config";
import { CopyButton } from "@/features/affiliates/CopyButton";
import { LIST, ROW } from "@/components/ui/ListRow";
import { StatusChip } from "@/components/ui/Tone";
import { Panel, StatCard } from "@/features/platform/ui";
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = {
  title: "Afiliado · Admin",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ id: string }> };

const when = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });
const at = (iso: string) => when.format(new Date(iso));
const planName = (p: string) => plans.find((x) => x.id === p)?.name ?? p;
const EVENTS: Record<string, string> = {
  registered: "Cadastro no programa",
  profile_updated: "Dados de pagamento alterados",
  payout_marked: "Repasse marcado como pago",
  payout_unmarked: "Pago desfeito",
  min_rate_updated: "Porcentagem combinada alterada",
};
const rateLabel = (v: unknown) => (typeof v === "number" ? `${v}%` : "escada normal");

const COMMISSION_COLS = "2xl:grid-cols-[minmax(0,1.25fr)_minmax(0,0.7fr)_minmax(0,0.8fr)_minmax(0,0.9fr)_minmax(0,0.9fr)_minmax(0,0.9fr)_minmax(0,0.5fr)_minmax(0,0.9fr)_minmax(0,1.2fr)]";

/** Valor de uma linha de comissão: no celular leva o rótulo; no computador o cabeçalho já diz. */
function Cell({ label, children, className, mono, title }: { label: string; children: React.ReactNode; className?: string; mono?: boolean; title?: string }) {
  return (
    <span title={title} className={cn("min-w-0 text-[0.8125rem] text-ink-200", mono && "font-mono tabular-nums", className)}>
      <span className="font-sans text-ink-500 2xl:hidden">{label}: </span>
      {children}
    </span>
  );
}

function Section({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <Panel title={title} className={className}>
      {children}
    </Panel>
  );
}

export default async function AdminAffiliatePage({ params }: Props) {
  const { id } = await params;
  const gate = await guardAdmin(`/admin/afiliados/${encodeURIComponent(id)}`);
  if (gate.state !== "ok") {
    return (
      <AdminFrame title="Afiliado">
        <MfaGate gate={gate} />
      </AdminFrame>
    );
  }
  const a = await getAdminAffiliate(id);
  if (!a) notFound();
  const s = a.summary;
  const pixLabel = PIX_TYPES.find((p) => p.id === a.pix_type)?.label ?? a.pix_type;
  const network = SOCIAL_NETWORKS.find((n) => n.id === a.social_network)?.label ?? a.social_network;

  return (
    <AdminFrame title={a.full_name} current="/admin/afiliados">
      <div className="mt-5 flex flex-wrap items-center gap-2 text-[0.8125rem]">
        <Link href="/admin/afiliados" className="chip-3d inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-ink-200 hover:text-ink-50">
          <span aria-hidden="true">←</span> Afiliados
        </Link>
        <span className="rounded-full bg-white/[0.06] px-2.5 py-1 font-mono text-ink-300">/r/{a.code}</span>
        <StatusChip tone={a.status === "active" ? "ok" : "late"}>{statusLabel[a.status]}</StatusChip>
        <span className="rounded-full bg-signal/12 px-2.5 py-1 font-medium text-signal">{s.rate}%</span>
        {s.min_rate != null && <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-ink-200">{s.min_rate}% combinado</span>}
        <span className="text-ink-400">
          {s.active_referred} assinatura{s.active_referred === 1 ? "" : "s"} ativa{s.active_referred === 1 ? "" : "s"} · afiliado desde {day(a.created_at)}
        </span>
      </div>

      <div className="mt-8 grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid min-w-0 content-start gap-6">
          <section aria-label="Valores" className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:gap-4">
            {(
              [
                [`Próximo repasse · ${day(s.period)}`, brl(Math.max(0, s.due_cents)), s.due_cents < 0 ? `Saldo negativo ${brl(-s.due_cents)}` : "comissões disponíveis"],
                ["Em carência", brl(s.pending_cents), "7 dias após cada pagamento"],
                ["Total já pago", brl(s.paid_cents), `${a.payouts.length} repasse(s)`],
              ] as const
            ).map(([k, v, hint], i) => (
              <StatCard key={k} label={k} value={v} hint={hint} icon={i === 0 ? "cobrancas" : i === 1 ? "sino" : "planos"} tint={i === 0 ? "tint-green" : "tint-mint"} />
            ))}
          </section>

          <section aria-label="Resumos" className="grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-4">
            <Period label="Cadastros pelo link" counts={s.signups} />
            <Period label="Planos gerados" counts={s.plans} />
            <Period label="Comissões" counts={s.earnings} money />
          </section>

          <Section title="Assinaturas dos indicados">
            <PlanTable subs={s.subscriptions} />
          </Section>

          <Section title="Comissões (últimas 100)">
            {a.commissions.length === 0 ? (
              <p className="text-[0.875rem] text-ink-400">Nenhuma comissão ainda.</p>
            ) : (
              <>
                <div aria-hidden="true" className={cn("mb-2 hidden gap-3 px-4 text-[0.75rem] text-ink-500 2xl:grid", COMMISSION_COLS)}>
                  {["Pagamento", "Plano", "Tipo", "Líquido", "Custos", "Lucro", "Taxa", "Comissão", "Situação"].map((h) => (
                    <span key={h}>{h}</span>
                  ))}
                </div>
                <ul className={LIST}>
                  {a.commissions.map((c, i) => (
                    <li key={i} className={cn(ROW, "grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3 2xl:items-center", COMMISSION_COLS)}>
                      <Cell label="Pagamento" className="col-span-2 text-ink-100 sm:col-span-3 2xl:col-span-1 2xl:text-ink-300">
                        {at(c.paid_at)}
                      </Cell>
                      <Cell label="Plano">{planName(c.plan)}</Cell>
                      <Cell label="Tipo" className={c.kind === "reversal" ? "text-danger" : undefined}>
                        {c.kind === "reversal" ? "Estorno" : "Comissão"}
                      </Cell>
                      <Cell label="Líquido" mono>
                        {brl(c.net_cents)}
                      </Cell>
                      <Cell label="Custos" mono title={`Plano ${brl(c.plan_cost_cents)} + fixos ${brl(c.fixed_share_cents)}`}>
                        {brl(c.plan_cost_cents + c.fixed_share_cents)}
                      </Cell>
                      <Cell label="Lucro" mono>
                        {brl(c.base_cents)}
                      </Cell>
                      <Cell label="Taxa" mono>
                        {c.rate}%
                      </Cell>
                      <Cell label="Comissão" mono className={c.amount_cents < 0 ? "text-danger" : "text-signal"}>
                        {brl(c.amount_cents)}
                      </Cell>
                      <Cell label="Situação" className="col-span-2 sm:col-span-2 2xl:col-span-1">
                        {c.paid ? "Pago" : c.in_hold ? `Carência até ${day(c.available_at)}` : "Disponível"}
                      </Cell>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Section>

          <Section title="Repasses">
            {a.payouts.length === 0 ? (
              <p className="text-[0.875rem] text-ink-400">Nenhum repasse ainda.</p>
            ) : (
              <ul className={cn(LIST, "text-[0.8125rem]")}>
                {a.payouts.map((p) => (
                  <li key={p.id} className={cn(ROW, "flex flex-wrap justify-between gap-2")}>
                    <span className="text-ink-100">Repasse de {day(p.period)}</span>
                    <span className="font-mono text-signal">{brl(p.amount_cents)}</span>
                    <span className="w-full text-ink-400">
                      Marcado em {at(p.paid_at)} · PIX usado: {PIX_TYPES.find((t) => t.id === p.pix_type)?.label ?? p.pix_type} {p.pix_key}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        <aside className="grid min-w-0 content-start gap-6">
          <Section title="Porcentagem combinada">
            {s.min_rate === undefined ? (
              <p className="text-[0.8125rem] leading-relaxed text-warn">
                O banco ainda não tem esta função. Rode no Supabase a migração <code className="font-mono">20261225000000_afiliado_taxa_combinada.sql</code> e recarregue a página.
              </p>
            ) : (
              <RateControl affiliateId={a.user_id} name={a.full_name} minRate={s.min_rate ?? null} rate={s.rate} />
            )}
          </Section>
          <Section title="Pagamento e contato">
            <dl className="grid gap-4 text-[0.875rem]">
              <div>
                <dt className="text-[0.75rem] text-ink-400">Titular (igual ao do banco)</dt>
                <dd className="mt-1 flex flex-wrap items-center gap-2 text-ink-50">
                  {a.full_name} <CopyButton value={a.full_name} label="Copiar nome" />
                </dd>
              </div>
              <div>
                <dt className="text-[0.75rem] text-ink-400">PIX · {pixLabel}</dt>
                <dd className="mt-1 flex flex-wrap items-center gap-2">
                  <code className="break-all font-mono text-ink-50">{a.pix_key}</code>
                  <CopyButton value={a.pix_key} label="Copiar PIX" />
                </dd>
              </div>
              <div>
                <dt className="text-[0.75rem] text-ink-400">Telefone (avisos)</dt>
                <dd className="mt-1">
                  <a
                    href={whatsappLink(a.phone, `Olá, ${a.full_name.split(" ")[0]}! Aqui é da FORGE, sobre o programa de afiliados.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="chip-3d inline-flex h-9 items-center rounded-xl px-3 text-signal"
                  >
                    WhatsApp {formatPhone(a.phone)}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-[0.75rem] text-ink-400">E-mail (comprovantes)</dt>
                <dd className="mt-1 flex flex-wrap items-center gap-2">
                  <a href={`mailto:${a.email}`} className="break-all text-ink-100 underline underline-offset-2 hover:text-signal">
                    {a.email}
                  </a>
                  <CopyButton value={a.email} label="Copiar" />
                </dd>
              </div>
              <div>
                <dt className="text-[0.75rem] text-ink-400">Rede social · {network}</dt>
                <dd className="mt-1">
                  <a href={a.social_url} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-ink-100 underline underline-offset-2 hover:text-signal">
                    {a.social_url}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-[0.75rem] text-ink-400">Conta FORGE</dt>
                <dd className="mt-1 break-all text-ink-300">{a.account_email ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-[0.75rem] text-ink-400">Termos aceitos</dt>
                <dd className="mt-1 text-ink-300">
                  Versão {a.terms_version} em {at(a.accepted_at)}
                </dd>
              </div>
            </dl>
          </Section>

          <Section title="Histórico (auditoria)">
            {a.events.length === 0 ? (
              <p className="text-[0.875rem] text-ink-400">Sem registros.</p>
            ) : (
              <ul className={cn(LIST, "text-[0.8125rem]")}>
                {a.events.map((e, i) => (
                  <li key={i} className={cn(ROW, "py-2.5")}>
                    <span className="text-ink-100">{EVENTS[e.action] ?? e.action}</span>
                    {e.action === "profile_updated" && e.detail.pix_changed === true && <span className="text-warn"> · chave PIX trocada</span>}
                    {e.action === "profile_updated" && e.detail.name_changed === true && <span className="text-warn"> · nome trocado</span>}
                    {typeof e.detail.amount_cents === "number" && <span className="text-ink-300"> · {brl(e.detail.amount_cents)}</span>}
                    {e.action === "min_rate_updated" && (
                      <span className="text-ink-300">
                        {" "}
                        · {rateLabel(e.detail.before)} → {rateLabel(e.detail.after)}
                      </span>
                    )}
                    <span className="block text-ink-400">{at(e.created_at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </aside>
      </div>
    </AdminFrame>
  );
}
