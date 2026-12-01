import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminFrame } from "@/features/admin/AdminFrame";
import { getAdminAffiliate, statusLabel, whatsappLink } from "@/features/admin/affiliates";
import { guardAdmin } from "@/features/admin/mfa";
import { MfaGate } from "@/features/admin/MfaGate";
import { day, Period, PlanTable } from "@/features/affiliates/AffiliateDashboard";
import { brl, formatPhone, PIX_TYPES, SOCIAL_NETWORKS } from "@/features/affiliates/config";
import { CopyButton } from "@/features/affiliates/CopyButton";
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = {
  title: "Afiliado · Admin",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ id: string }> };

const when = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });
const at = (iso: string) => when.format(new Date(iso));
const planName = (p: string) => (p === "forge" ? "Forge" : p === "builder" ? "Builder" : p);
const EVENTS: Record<string, string> = {
  registered: "Cadastro no programa",
  profile_updated: "Dados de pagamento alterados",
  payout_marked: "Repasse marcado como pago",
  payout_unmarked: "Pago desfeito",
};

function Section({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("border border-ink-700 bg-ink-950 p-5", className)}>
      <h2 className="label-sys mb-4 text-[0.625rem] text-ink-400">{title}</h2>
      {children}
    </section>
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
      <p className="mt-3 flex flex-wrap items-center gap-3 text-[0.875rem] text-ink-400">
        <Link href="/admin/afiliados" className="text-ink-300 underline underline-offset-2 hover:text-signal">
          ← Afiliados
        </Link>
        <span className="font-mono">/r/{a.code}</span>
        <span className={a.status === "active" ? "text-signal" : "text-danger"}>{statusLabel[a.status]}</span>
        <span>
          {s.rate}% · {s.active_referred} assinatura{s.active_referred === 1 ? "" : "s"} ativa{s.active_referred === 1 ? "" : "s"}
        </span>
        <span>Afiliado desde {day(a.created_at)}</span>
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid content-start gap-6">
          <section aria-label="Valores" className="grid gap-px border border-ink-700 bg-ink-700 sm:grid-cols-3">
            {(
              [
                [`Próximo repasse · ${day(s.period)}`, brl(Math.max(0, s.due_cents)), s.due_cents < 0 ? `Saldo negativo ${brl(-s.due_cents)}` : "comissões disponíveis"],
                ["Em carência", brl(s.pending_cents), "7 dias após cada pagamento"],
                ["Total já pago", brl(s.paid_cents), `${a.payouts.length} repasse(s)`],
              ] as const
            ).map(([k, v, hint]) => (
              <div key={k} className="bg-ink-950 p-5">
                <p className="label-sys text-[0.5625rem] text-ink-500">{k}</p>
                <p className="font-display mt-3 text-3xl text-ink-50">{v}</p>
                <p className="mt-1 text-xs text-ink-500">{hint}</p>
              </div>
            ))}
          </section>

          <section aria-label="Resumos" className="grid gap-px border border-ink-700 bg-ink-700 md:grid-cols-3">
            <Period label="Cadastros pelo link" counts={s.signups} />
            <Period label="Planos gerados" counts={s.plans} />
            <Period label="Comissões" counts={s.earnings} money />
          </section>

          <Section title="Assinaturas dos indicados">
            <PlanTable subs={s.subscriptions} />
          </Section>

          <Section title="Comissões (últimas 100)">
            {a.commissions.length === 0 ? (
              <p className="text-[0.875rem] text-ink-500">Nenhuma comissão ainda.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[40rem] text-left text-[0.8125rem]">
                  <thead>
                    <tr className="label-sys text-[0.5625rem] text-ink-500">
                      {["Pagamento", "Plano", "Tipo", "Líquido", "Custos", "Lucro", "Taxa", "Comissão", "Situação"].map((h) => (
                        <th key={h} className="py-2 pr-3 font-normal">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {a.commissions.map((c, i) => (
                      <tr key={i} className="border-t border-ink-800">
                        <td className="py-2 pr-3 font-mono text-ink-300">{at(c.paid_at)}</td>
                        <td className="py-2 pr-3 text-ink-200">{planName(c.plan)}</td>
                        <td className={cn("py-2 pr-3", c.kind === "reversal" ? "text-danger" : "text-ink-200")}>{c.kind === "reversal" ? "Estorno" : "Comissão"}</td>
                        <td className="py-2 pr-3 font-mono text-ink-300">{brl(c.net_cents)}</td>
                        <td className="py-2 pr-3 font-mono text-ink-500" title={`Plano ${brl(c.plan_cost_cents)} + fixos ${brl(c.fixed_share_cents)}`}>
                          {brl(c.plan_cost_cents + c.fixed_share_cents)}
                        </td>
                        <td className="py-2 pr-3 font-mono text-ink-200">{brl(c.base_cents)}</td>
                        <td className="py-2 pr-3 font-mono text-ink-300">{c.rate}%</td>
                        <td className={cn("py-2 pr-3 font-mono", c.amount_cents < 0 ? "text-danger" : "text-signal")}>{brl(c.amount_cents)}</td>
                        <td className="py-2 pr-3 text-ink-400">
                          {c.paid ? "Pago" : c.in_hold ? `Carência até ${day(c.available_at)}` : "Disponível"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>

          <Section title="Repasses">
            {a.payouts.length === 0 ? (
              <p className="text-[0.875rem] text-ink-500">Nenhum repasse ainda.</p>
            ) : (
              <ul className="grid gap-2 text-[0.8125rem]">
                {a.payouts.map((p) => (
                  <li key={p.id} className="flex flex-wrap justify-between gap-2 border-b border-ink-800 pb-2">
                    <span className="text-ink-100">Repasse de {day(p.period)}</span>
                    <span className="font-mono text-signal">{brl(p.amount_cents)}</span>
                    <span className="w-full text-ink-500">
                      Marcado em {at(p.paid_at)} · PIX usado: {PIX_TYPES.find((t) => t.id === p.pix_type)?.label ?? p.pix_type} {p.pix_key}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        <aside className="grid content-start gap-6">
          <Section title="Pagamento e contato">
            <dl className="grid gap-4 text-[0.875rem]">
              <div>
                <dt className="label-sys text-[0.5625rem] text-ink-500">Titular (igual ao do banco)</dt>
                <dd className="mt-1 flex flex-wrap items-center gap-2 text-ink-50">
                  {a.full_name} <CopyButton value={a.full_name} label="Copiar nome" />
                </dd>
              </div>
              <div>
                <dt className="label-sys text-[0.5625rem] text-ink-500">PIX · {pixLabel}</dt>
                <dd className="mt-1 flex flex-wrap items-center gap-2">
                  <code className="break-all font-mono text-ink-50">{a.pix_key}</code>
                  <CopyButton value={a.pix_key} label="Copiar PIX" />
                </dd>
              </div>
              <div>
                <dt className="label-sys text-[0.5625rem] text-ink-500">Telefone (avisos)</dt>
                <dd className="mt-1">
                  <a
                    href={whatsappLink(a.phone, `Olá, ${a.full_name.split(" ")[0]}! Aqui é da FORGE, sobre o programa de afiliados.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-signal underline underline-offset-2"
                  >
                    WhatsApp {formatPhone(a.phone)}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="label-sys text-[0.5625rem] text-ink-500">E-mail (comprovantes)</dt>
                <dd className="mt-1 flex flex-wrap items-center gap-2">
                  <a href={`mailto:${a.email}`} className="break-all text-ink-100 underline underline-offset-2 hover:text-signal">
                    {a.email}
                  </a>
                  <CopyButton value={a.email} label="Copiar" />
                </dd>
              </div>
              <div>
                <dt className="label-sys text-[0.5625rem] text-ink-500">Rede social · {network}</dt>
                <dd className="mt-1">
                  <a href={a.social_url} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-ink-100 underline underline-offset-2 hover:text-signal">
                    {a.social_url}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="label-sys text-[0.5625rem] text-ink-500">Conta FORGE</dt>
                <dd className="mt-1 break-all text-ink-300">{a.account_email ?? "—"}</dd>
              </div>
              <div>
                <dt className="label-sys text-[0.5625rem] text-ink-500">Termos aceitos</dt>
                <dd className="mt-1 text-ink-300">
                  Versão {a.terms_version} em {at(a.accepted_at)}
                </dd>
              </div>
            </dl>
          </Section>

          <Section title="Histórico (auditoria)">
            {a.events.length === 0 ? (
              <p className="text-[0.875rem] text-ink-500">Sem registros.</p>
            ) : (
              <ul className="grid gap-2 text-[0.8125rem]">
                {a.events.map((e, i) => (
                  <li key={i} className="border-b border-ink-800 pb-2">
                    <span className="text-ink-100">{EVENTS[e.action] ?? e.action}</span>
                    {e.action === "profile_updated" && e.detail.pix_changed === true && <span className="text-warn"> · chave PIX trocada</span>}
                    {e.action === "profile_updated" && e.detail.name_changed === true && <span className="text-warn"> · nome trocado</span>}
                    {typeof e.detail.amount_cents === "number" && <span className="text-ink-300"> · {brl(e.detail.amount_cents)}</span>}
                    <span className="block text-ink-500">{at(e.created_at)}</span>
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
