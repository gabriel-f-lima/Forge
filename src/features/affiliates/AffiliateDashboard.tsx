import { siteConfig } from "@/config/site";
import { allPlans } from "@/data/plans";
import type { PlanDefinition } from "@/types/forge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LIST, ROW } from "@/components/ui/ListRow";
import { QrCode } from "@/components/ui/QrCode";
import { Panel, StatCard } from "@/features/platform/ui";
import { cn } from "@/lib/utils/cn";
import { brl, formatPhone, PIX_TYPES, SOCIAL_NETWORKS, TIERS, type SocialNetwork } from "./config";
import { AffiliateMaterials } from "./AffiliateMaterials";
import { CopyButton } from "./CopyButton";
import { EditPayout } from "./EditPayout";

export interface Counts {
  today: number;
  week: number;
  month: number;
  total: number;
}
export interface PlanCounts {
  active: number;
  pending: number;
  canceled: number;
}
export interface AffiliateSummary {
  active_referred: number;
  rate: number;
  /** porcentagem combinada pelo admin (40 ou 50); null = só a escada. Falta se a migração ainda não rodou. */
  min_rate?: number | null;
  signups: Counts;
  plans: Counts;
  /** explorer pode faltar se a migração do plano Explorer ainda não rodou */
  subscriptions: Partial<Record<PlanDefinition["id"], PlanCounts>>;
  earnings: Counts;
  period: string;
  due_cents: number;
  pending_cents: number;
  paid_cents: number;
}
export interface AffiliateData {
  code: string;
  status: "active" | "suspended" | "banned";
  full_name: string;
  email: string;
  phone: string;
  pix_type: string;
  pix_masked: string;
  social_network: SocialNetwork;
  social_url: string;
  summary: AffiliateSummary;
  payouts: { period: string; amount_cents: number; paid_at: string }[];
}

export const day = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });

export function Period({ label, counts, money = false }: { label: string; counts: Counts; money?: boolean }) {
  const f = (n: number) => (money ? brl(n) : n.toLocaleString("pt-BR"));
  return (
    <div className={cn("card-3d min-w-0 rounded-[22px] p-5", money ? "tint-green" : "tint-mint")}>
      <p className="text-[0.8125rem] text-ink-300">{label}</p>
      <p data-money={money ? "" : undefined} className={cn("font-headline mt-2 text-[2.25rem] leading-none", money ? "text-signal" : "text-ink-50")}>
        {f(counts.total)}
      </p>
      <dl className="mt-4 grid gap-1.5 text-[0.8125rem]">
        {(
          [
            ["Hoje", counts.today],
            ["7 dias", counts.week],
            ["30 dias", counts.month],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="flex min-w-0 items-baseline justify-between gap-3 rounded-xl bg-black/25 px-3 py-1.5">
            <dt className="text-ink-400">{k}</dt>
            <dd data-money={money ? "" : undefined} className="font-medium text-ink-100 tabular-nums">
              {f(v)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function PlanTable({ subs }: { subs: AffiliateSummary["subscriptions"] }) {
  return (
    <div>
      <table className="w-full text-left text-[0.8125rem] sm:text-[0.875rem]">
        <thead>
          <tr className="text-[0.75rem] text-ink-500">
            <th className="pb-2 font-normal">Plano</th>
            <th className="pb-2 pl-2 text-right font-normal">Ativos</th>
            <th className="pb-2 pl-2 text-right font-normal">Pendentes</th>
            <th className="pb-2 pl-2 text-right font-normal">Cancelados</th>
          </tr>
        </thead>
        <tbody>
          {allPlans.map(({ id, name }) => {
            const c = subs[id] ?? { active: 0, pending: 0, canceled: 0 };
            return (
              <tr key={id} className="border-t border-white/[0.06]">
                <td className="py-3 text-ink-100">{name} mensal</td>
                <td className="py-3 text-right font-medium text-signal tabular-nums">{c.active}</td>
                <td className="py-3 text-right font-medium text-warn tabular-nums">{c.pending}</td>
                <td className="py-3 text-right text-ink-400 tabular-nums">{c.canceled}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Painel do afiliado (só números: nada de dados dos indicados). */
export function AffiliateDashboard({ data }: { data: AffiliateData }) {
  const s = data.summary;
  const link = `${siteConfig.url.replace(/\/$/, "")}/r/${data.code}`;
  const next = TIERS.find((t) => s.active_referred < t.min);
  const prev = [...TIERS].reverse().find((t) => s.active_referred >= t.min) ?? TIERS[0];
  // progresso até o próximo degrau (a partir do degrau atual)
  const progress = next ? Math.round(((s.active_referred - prev.min) / (next.min - prev.min)) * 100) : 100;
  const network = SOCIAL_NETWORKS.find((n) => n.id === data.social_network);
  const pixLabel = PIX_TYPES.find((p) => p.id === data.pix_type)?.label ?? data.pix_type;

  return (
    <div className="mt-8 grid min-w-0 gap-6 md:mt-10">
      {data.status !== "active" && (
        <p role="alert" className="rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-[0.9375rem] text-ink-50">
          {data.status === "suspended"
            ? "Sua conta de afiliado está suspensa: os repasses estão barrados até a revisão. Fale com o suporte."
            : "Sua conta de afiliado foi encerrada por descumprir os termos do programa."}
        </p>
      )}

      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-6">
        <section aria-labelledby="link" className="panel-forge min-w-0 rounded-[28px] p-5 sm:p-7">
          <div aria-hidden="true" className="pixel-dots pointer-events-none absolute inset-0 -z-10 opacity-40 [mask-image:radial-gradient(70%_80%_at_100%_0%,#000,transparent)]" />
          <div className="flex min-w-0 items-start gap-5">
            <div className="min-w-0 flex-1">
              <h2 id="link" className="eyebrow inline-flex items-center gap-2.5 text-[#c9ffe0]">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-[#c9ffe0]" />
                Seu link
              </h2>
              <p className="mt-4 rounded-2xl border border-white/10 bg-black/35 px-4 py-3 font-mono text-[0.9375rem] break-all text-white shadow-[inset_0_2px_6px_rgb(0_0_0/0.45)] sm:text-[1.0625rem]">
                {link}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <CopyButton value={link} label="Copiar link" className="btn-dark h-10 px-4 text-[0.8125rem] [--cut:8px]" />
                <span className="text-[0.8125rem] text-[#d6ffe7]/80">Envie para quem tem um negócio ou trabalha com sites.</span>
              </div>
            </div>
            <QrCode value={link} label="QR Code do link de afiliado" className="hidden size-28 shrink-0 rounded-2xl shadow-[0_12px_30px_-12px_rgb(0_0_0/0.8)] sm:block" />
          </div>
          <p className="mt-5 text-[0.8125rem] leading-relaxed text-[#d6ffe7]/80">
            Quem criar a conta por esse link fica no seu tópico. Cada mensalidade paga gera comissão para você.
          </p>
        </section>

        <section aria-labelledby="ganho" className="plate-3d min-w-0 rounded-[28px] p-5 sm:p-7">
          <h2 id="ganho" className="text-[0.875rem] text-ink-300">
            Sua porcentagem
          </h2>
          <p className="font-headline mt-2 text-[3.5rem] leading-none text-signal">{s.rate}%</p>
          <p className="mt-3 text-[0.875rem] leading-relaxed text-ink-300">
            {s.active_referred} assinatura{s.active_referred === 1 ? "" : "s"} ativa{s.active_referred === 1 ? "" : "s"} no seu link.
            {next ? ` Faltam ${next.min - s.active_referred} para ${next.rate}%.` : " Você está no degrau máximo."}
          </p>
          <span aria-hidden="true" className="bar-3d mt-4 block h-2 overflow-hidden rounded-full">
            <span className="block h-full rounded-full" style={{ width: `${Math.max(progress, 3)}%` }} />
          </span>
          <ol aria-label="Degraus" className="mt-4 grid grid-cols-3 gap-2">
            {TIERS.map((t) => (
              <li
                key={t.rate}
                data-on={s.rate === t.rate || undefined}
                className={cn("chip-3d grid gap-0.5 rounded-xl px-2 py-2 text-center", s.rate >= t.rate ? "text-ink-50" : "text-ink-400")}
              >
                <span className="text-[0.9375rem] font-semibold">{t.rate}%</span>
                <span className="text-[0.6875rem] text-ink-400">{t.min ? `${t.min}+ ativas` : "início"}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section aria-label="Repasse" className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:gap-4">
        <StatCard
          icon="cobrancas"
          label={`Próximo repasse · ${day(s.period)}`}
          value={brl(Math.max(0, s.due_cents))}
          money
          hint={s.due_cents < 0 ? `Há ${brl(-s.due_cents)} de estornos a descontar dos próximos ganhos.` : "Pago por PIX nos dias 1 e 15."}
        />
        <StatCard icon="sino" label="Em carência (7 dias)" value={brl(s.pending_cents)} money hint="Libera 7 dias depois de cada pagamento." tint="tint-mint" />
        <StatCard icon="planos" label="Já recebido" value={brl(s.paid_cents)} money hint={`${data.payouts.length} repasse${data.payouts.length === 1 ? "" : "s"} até agora`} tint="tint-mint" />
      </section>

      <section aria-label="Resumos" className="grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-4">
        <Period label="Cadastros pelo seu link" counts={s.signups} />
        <Period label="Planos gerados" counts={s.plans} />
        <Period label="Seus ganhos" counts={s.earnings} money />
      </section>

      <div className="grid min-w-0 gap-6 lg:grid-cols-2">
        <Panel title="Assinaturas dos seus indicados" id="assinaturas">
          <PlanTable subs={s.subscriptions} />
        </Panel>

        <Panel title="Repasses recebidos" id="repasses">
          {data.payouts.length === 0 ? (
            <EmptyState inline icon="afiliados" title="Nenhum repasse ainda.">
              Os repasses saem por PIX nos dias 1 e 15, depois da carência de 7 dias de cada comissão.
            </EmptyState>
          ) : (
            <ul className={cn(LIST, "text-[0.875rem]")}>
              {data.payouts.map((p) => (
                <li key={p.period} className={cn(ROW, "flex items-center justify-between gap-3")}>
                  <span className="text-ink-200">{day(p.period)}</span>
                  <span data-money className="font-medium text-signal tabular-nums">
                    {brl(p.amount_cents)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <AffiliateMaterials link={link} />

      <Panel title="Dados de pagamento" id="dados">
        <dl className="mb-6 grid gap-x-6 gap-y-4 text-[0.875rem] sm:grid-cols-2">
          {[
            ["Titular", data.full_name],
            ["Chave PIX", `${pixLabel}: ${data.pix_masked}`],
            ["Telefone", formatPhone(data.phone)],
            ["E-mail", data.email],
            ["Rede social", `${network?.label ?? ""} · ${data.social_url}`],
          ].map(([k, v]) => (
            <div key={k} className="min-w-0 rounded-2xl border border-white/[0.06] bg-black/20 px-4 py-3">
              <dt className="text-[0.75rem] text-ink-400">{k}</dt>
              <dd className="mt-1 break-all text-ink-100">{v}</dd>
            </div>
          ))}
        </dl>
        <EditPayout defaults={{ name: data.full_name, phone: data.phone.replace(/^55/, ""), email: data.email, network: data.social_network, social: data.social_url }} />
      </Panel>
    </div>
  );
}
