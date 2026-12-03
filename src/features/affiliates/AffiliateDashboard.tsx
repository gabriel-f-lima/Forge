import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils/cn";
import { brl, formatPhone, PIX_TYPES, SOCIAL_NETWORKS, TIERS, type SocialNetwork } from "./config";
import { AffiliateMaterials } from "./AffiliateMaterials";
import { CopyButton } from "./CopyButton";
import { EditPayout } from "./EditPayout";
import { EmptyState } from "@/components/ui/EmptyState";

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
  signups: Counts;
  plans: Counts;
  subscriptions: { builder: PlanCounts; forge: PlanCounts };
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
    <div className="bg-ink-950 p-4 md:p-5">
      <p className="label-sys text-[0.625rem] text-ink-400">{label}</p>
      <p data-money={money ? "" : undefined} className={cn("font-display mt-3 text-3xl", money ? "text-signal" : "text-ink-50")}>{f(counts.total)}</p>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-[0.75rem]">
        {(
          [
            ["Hoje", counts.today],
            ["7 dias", counts.week],
            ["30 dias", counts.month],
          ] as const
        ).map(([k, v]) => (
          <div key={k}>
            <dt className="text-ink-400">{k}</dt>
            <dd data-money={money ? "" : undefined} className="mt-0.5 font-mono text-ink-200">{f(v)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function PlanTable({ subs }: { subs: AffiliateSummary["subscriptions"] }) {
  return (
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="label-sys text-[0.625rem] text-ink-400">
          <th className="py-2 font-normal">Plano</th>
          <th className="py-2 font-normal">Ativos</th>
          <th className="py-2 font-normal">Pagamento pendente</th>
          <th className="py-2 font-normal">Cancelados</th>
        </tr>
      </thead>
      <tbody>
        {(["builder", "forge"] as const).map((p) => (
          <tr key={p} className="border-t border-ink-800">
            <td className="py-2.5 text-ink-100">{p === "builder" ? "Builder mensal" : "Forge mensal"}</td>
            <td className="py-2.5 font-mono text-signal">{subs[p].active}</td>
            <td className="py-2.5 font-mono text-warn">{subs[p].pending}</td>
            <td className="py-2.5 font-mono text-ink-400">{subs[p].canceled}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Painel do afiliado (só números: nada de dados dos indicados). */
export function AffiliateDashboard({ data }: { data: AffiliateData }) {
  const s = data.summary;
  const link = `${siteConfig.url.replace(/\/$/, "")}/r/${data.code}`;
  const next = TIERS.find((t) => s.active_referred < t.min);
  const network = SOCIAL_NETWORKS.find((n) => n.id === data.social_network);
  const pixLabel = PIX_TYPES.find((p) => p.id === data.pix_type)?.label ?? data.pix_type;

  return (
    <div className="mt-8 grid gap-6">
      {data.status !== "active" && (
        <p role="alert" className="border border-danger/50 bg-danger/10 p-4 text-[0.9375rem] text-ink-50">
          {data.status === "suspended"
            ? "Sua conta de afiliado está suspensa: os repasses estão barrados até a revisão. Fale com o suporte."
            : "Sua conta de afiliado foi encerrada por descumprir os termos do programa."}
        </p>
      )}

      <section aria-labelledby="link" className="border border-signal/50 bg-signal-ghost/40 p-5 md:p-6">
        <h2 id="link" className="label-sys text-[0.625rem] text-signal">
          Seu link
        </h2>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p className="min-w-0 break-all font-mono text-lg text-ink-50">{link}</p>
          <CopyButton value={link} label="Copiar link" />
        </div>
        <p className="mt-2 text-[0.8125rem] text-ink-400">Quem criar a conta por esse link fica no seu tópico. Cada mensalidade paga gera comissão para você.</p>
      </section>

      <AffiliateMaterials link={link} />

      <section aria-labelledby="ganho" className="grid gap-px overflow-hidden rounded-[22px] border border-white/[0.08] bg-white/[0.06] md:grid-cols-3">
        <div className="bg-ink-950 p-5">
          <h2 id="ganho" className="label-sys text-[0.625rem] text-ink-400">
            Sua porcentagem
          </h2>
          <p className="font-display mt-3 text-5xl text-signal">{s.rate}%</p>
          <p className="mt-2 text-[0.8125rem] text-ink-400">
            {s.active_referred} assinatura{s.active_referred === 1 ? "" : "s"} ativa{s.active_referred === 1 ? "" : "s"} no seu link.
            {next ? ` Faltam ${next.min - s.active_referred} para ${next.rate}%.` : " Você está no degrau máximo."}
          </p>
          <ol aria-label="Degraus" className="mt-4 flex gap-1">
            {TIERS.map((t) => (
              <li key={t.rate} className={cn("flex-1 border px-2 py-1.5 text-center text-[0.6875rem]", s.rate >= t.rate ? "border-signal text-signal" : "border-ink-700 text-ink-400")}>
                {t.rate}%{t.min ? ` · ${t.min}+` : ""}
              </li>
            ))}
          </ol>
        </div>
        <div className="bg-ink-950 p-5">
          <p className="label-sys text-[0.625rem] text-ink-400">Próximo repasse · {day(s.period)}</p>
          <p data-money className="font-display mt-3 text-4xl text-ink-50">{brl(Math.max(0, s.due_cents))}</p>
          <p className="mt-2 text-[0.8125rem] text-ink-400">
            {s.due_cents < 0 ? `Há ${brl(-s.due_cents)} de estornos a descontar dos próximos ganhos.` : "Pago por PIX nos dias 1 e 15."}
          </p>
        </div>
        <div className="bg-ink-950 p-5">
          <p className="label-sys text-[0.625rem] text-ink-400">Em carência (7 dias)</p>
          <p data-money className="font-display mt-3 text-4xl text-ink-200">{brl(s.pending_cents)}</p>
          <p className="mt-2 text-[0.8125rem] text-ink-400">Já recebido: <span data-money>{brl(s.paid_cents)}</span></p>
        </div>
      </section>

      <section aria-label="Resumos" className="grid gap-px overflow-hidden rounded-[22px] border border-white/[0.08] bg-white/[0.06] md:grid-cols-3">
        <Period label="Cadastros pelo seu link" counts={s.signups} />
        <Period label="Planos gerados" counts={s.plans} />
        <Period label="Seus ganhos" counts={s.earnings} money />
      </section>

      <section aria-labelledby="assinaturas" className="rounded-[22px] border border-white/[0.08] bg-ink-950 p-5">
        <h2 id="assinaturas" className="label-sys mb-2 text-[0.625rem] text-ink-400">
          Assinaturas dos seus indicados
        </h2>
        <PlanTable subs={s.subscriptions} />
      </section>

      <section aria-labelledby="repasses" className="rounded-[22px] border border-white/[0.08] bg-ink-950 p-5">
        <h2 id="repasses" className="label-sys mb-3 text-[0.625rem] text-ink-400">
          Repasses recebidos
        </h2>
        {data.payouts.length === 0 ? (
          <EmptyState inline icon="afiliados" title="Nenhum repasse ainda.">
            Os repasses saem por PIX nos dias 1 e 15, depois da carência de 7 dias de cada comissão.
          </EmptyState>
        ) : (
          <ul className="grid gap-2 text-[0.875rem]">
            {data.payouts.map((p) => (
              <li key={p.period} className="row-3d flex justify-between rounded-xl px-3.5 py-2.5">
                <span className="text-ink-200">{day(p.period)}</span>
                <span data-money className="font-mono text-signal">{brl(p.amount_cents)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="dados" className="rounded-[22px] border border-white/[0.08] bg-ink-950 p-5">
        <h2 id="dados" className="label-sys mb-3 text-[0.625rem] text-ink-400">
          Dados de pagamento
        </h2>
        <dl className="mb-5 grid gap-3 text-[0.875rem] md:grid-cols-2">
          {[
            ["Titular", data.full_name],
            ["Chave PIX", `${pixLabel}: ${data.pix_masked}`],
            ["Telefone", formatPhone(data.phone)],
            ["E-mail", data.email],
            ["Rede social", `${network?.label ?? ""} · ${data.social_url}`],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="label-sys text-[0.625rem] text-ink-400">{k}</dt>
              <dd className="mt-1 break-all text-ink-100">{v}</dd>
            </div>
          ))}
        </dl>
        <EditPayout defaults={{ name: data.full_name, phone: data.phone.replace(/^55/, ""), email: data.email, network: data.social_network, social: data.social_url }} />
      </section>
    </div>
  );
}
