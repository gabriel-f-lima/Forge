import type { Metadata } from "next";
import Link from "next/link";
import { allPlans } from "@/data/plans";
import { AdminFrame } from "@/features/admin/AdminFrame";
import { getAdminAffiliates, getAffiliateCosts, payable, statusLabel, whatsappLink, type AdminAffiliateRow } from "@/features/admin/affiliates";
import { CostsForm } from "@/features/admin/CostsForm";
import { listDemoCandidates } from "@/features/admin/demo-actions";
import { DemoSearchPicker } from "@/features/admin/DemoSearchPicker";
import { guardAdmin } from "@/features/admin/mfa";
import { MfaGate } from "@/features/admin/MfaGate";
import { PayoutButton } from "@/features/admin/PayoutButton";
import { day } from "@/features/affiliates/AffiliateDashboard";
import { brl, formatPhone, PIX_TYPES } from "@/features/affiliates/config";
import { CopyButton } from "@/features/affiliates/CopyButton";
import { ListAvatar } from "@/components/ui/ListRow";
import { StatusChip } from "@/components/ui/Tone";
import { StatCard } from "@/features/platform/ui";
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = {
  title: "Afiliados · Admin",
  robots: { index: false, follow: false },
};

const PATH = "/admin/afiliados";
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

function blockedReason(a: AdminAffiliateRow, future: boolean, periodLabel: string): string | null {
  if (a.payout) return null;
  if (a.status !== "active") return `${statusLabel[a.status]}: repasse barrado.`;
  if (future) return `Vence em ${periodLabel}. O botão aparece no dia.`;
  if (a.due_cents < 0) return `Saldo negativo de ${brl(-a.due_cents)} (estornos): desconta nos próximos ganhos.`;
  if (a.due_cents === 0) return "Nada a pagar neste repasse.";
  return null;
}

function AffiliateRow({ a, period, future }: { a: AdminAffiliateRow; period: string; future: boolean }) {
  const periodLabel = day(period);
  const first = a.full_name.split(" ")[0];
  const pixLabel = PIX_TYPES.find((p) => p.id === a.pix_type)?.label ?? a.pix_type;
  const message = a.payout
    ? `Olá, ${first}! Aqui é da FORGE. O repasse de ${periodLabel} do programa de afiliados (${brl(a.payout.amount_cents)}) foi enviado por PIX para a sua chave ${pixLabel}. O comprovante vai para ${a.email}.`
    : `Olá, ${first}! Aqui é da FORGE, sobre o programa de afiliados.`;
  const subs = a.subscriptions;
  const none = { active: 0, pending: 0, canceled: 0 };
  // sigla do plano: E, B, F, PB (Prospecção Básico) e PA (Prospecção Avançado)
  const counts = allPlans.map((p) => ({ letter: p.name.split(" ").map((w) => w[0]).join(""), c: subs[p.id] ?? none }));
  const total = (k: keyof typeof none) => counts.reduce((n, x) => n + x.c[k], 0);
  const byPlan = (k: keyof typeof none) => counts.map((x) => `${x.letter} ${x.c[k]}`).join(" · ");

  return (
    <li className="card-3d grid min-w-0 gap-6 rounded-[24px] p-5 md:p-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,0.9fr)]">
      <div className="min-w-0">
        <div className="flex min-w-0 items-center gap-3">
          <ListAvatar text={initials(a.full_name)} tone={a.status === "active" ? "ok" : "late"} className="size-11" />
          <div className="min-w-0">
            <Link href={`${PATH}/${a.user_id}`} className="block truncate text-[1.0625rem] font-semibold text-ink-50 underline-offset-4 hover:text-signal hover:underline">
              {a.full_name}
            </Link>
            <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[0.75rem]">
              <span className="rounded-full bg-white/[0.06] px-2 py-0.5 font-mono text-ink-300">/r/{a.code}</span>
              <StatusChip tone={a.status === "active" ? "ok" : "late"}>{statusLabel[a.status]}</StatusChip>
              <span className="rounded-full bg-signal/12 px-2 py-0.5 font-medium text-signal">{a.rate}%</span>
              {a.min_rate != null && <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-ink-200">{a.min_rate}% combinado</span>}
            </span>
          </div>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {(
            [
              ["Cadastros", `${a.signups.total}`, `${a.signups.month} em 30 dias`],
              ["Planos gerados", `${a.plans.total}`, `${a.plans.month} em 30 dias`],
              ["Receita gerada", brl(a.revenue_cents), "líquida, sem estornos"],
              ["Assinaturas ativas", `${total("active")}`, byPlan("active")],
              ["Pendentes", `${total("pending")}`, byPlan("pending")],
              ["Cancelados", `${total("canceled")}`, byPlan("canceled")],
            ] as const
          ).map(([k, v, hint]) => (
            <div key={k} className="min-w-0 rounded-2xl border border-white/[0.06] bg-black/20 px-3 py-2.5">
              <dt className="truncate text-[0.75rem] text-ink-400">{k}</dt>
              <dd className="mt-0.5 truncate text-[1rem] font-medium text-ink-50 tabular-nums">{v}</dd>
              <dd className="truncate text-[0.6875rem] text-ink-500">{hint}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="grid min-w-0 content-start gap-3 text-[0.8125rem]">
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={whatsappLink(a.phone, message)}
            target="_blank"
            rel="noopener noreferrer"
            className="chip-3d inline-flex h-9 items-center gap-2 rounded-xl px-3 text-signal"
          >
            WhatsApp {formatPhone(a.phone)}
          </a>
          <Link href={`${PATH}/${a.user_id}`} className="chip-3d inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-ink-100 hover:text-ink-50">
            Ver detalhes e porcentagem <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <a href={`mailto:${a.email}`} className="min-w-0 truncate text-ink-100 underline underline-offset-2 hover:text-signal">
            {a.email}
          </a>
          <CopyButton value={a.email} label="Copiar e-mail" />
        </div>
        <div className="well-3d rounded-2xl p-3.5">
          <p className="text-[0.75rem] text-ink-400">PIX · {pixLabel}</p>
          <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-2">
            <code className="min-w-0 font-mono text-[0.9375rem] break-all text-ink-50">{a.pix_key}</code>
            <CopyButton value={a.pix_key} label="Copiar PIX" />
          </div>
          <p className="mt-2 text-ink-400">
            Titular: <span className="text-ink-100">{a.full_name}</span>
          </p>
          <p className="mt-1 text-[0.75rem] text-warn">Confira se o nome do recebedor no banco é igual ao do titular.</p>
        </div>
      </div>

      <div className="grid min-w-0 content-start gap-4 rounded-[20px] border border-white/[0.06] bg-black/20 p-4">
        <div>
          <p className="text-[0.8125rem] text-ink-400">
            {future ? "Previsão" : "A pagar"} · {periodLabel}
          </p>
          <p className={cn("font-headline mt-1.5 text-[2.25rem] leading-none", a.due_cents > 0 && !a.payout ? "text-signal" : "text-ink-200")}>
            {brl(a.payout ? a.payout.amount_cents : Math.max(0, a.due_cents))}
          </p>
          <p className="mt-2 text-[0.75rem] text-ink-400">
            Em carência: {brl(a.pending_cents)} · Já pago: {brl(a.paid_cents)}
          </p>
        </div>
        <PayoutButton
          affiliateId={a.user_id}
          name={a.full_name}
          period={period}
          periodLabel={periodLabel}
          dueCents={a.due_cents}
          payout={a.payout}
          blocked={blockedReason(a, future, periodLabel)}
        />
      </div>
    </li>
  );
}

export default async function AdminAffiliatesPage({ searchParams }: Props) {
  const gate = await guardAdmin(PATH);
  if (gate.state !== "ok") {
    return (
      <AdminFrame title="Afiliados">
        <MfaGate gate={gate} />
      </AdminFrame>
    );
  }
  const raw = (await searchParams).periodo;
  const [data, costs, demo] = await Promise.all([getAdminAffiliates(typeof raw === "string" ? raw : null), getAffiliateCosts(), listDemoCandidates()]);

  if (!data) {
    return (
      <AdminFrame title="Afiliados" current={PATH}>
        <p role="alert" className="mt-8 rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-ink-50">
          Não foi possível carregar. Confira se os SQLs de afiliados e de segurança do admin foram aplicados no Supabase.
        </p>
      </AdminFrame>
    );
  }

  const future = data.period > data.current_period;
  const rows = data.affiliates;
  const paid = rows.reduce((sum, a) => sum + (a.payout?.amount_cents ?? 0), 0);
  const toPay = payable(rows);
  const open = rows.filter((a) => a.status === "active" && !a.payout && a.due_cents > 0).length;
  const periods = [...new Set([data.current_period, data.next_period])];

  return (
    <AdminFrame title="Afiliados" current={PATH} summary="Repasses por PIX nos dias 1 e 15. Confira o titular antes de pagar e marque como pago só depois de enviar.">
      <nav aria-label="Repasse" className="mt-8 flex flex-wrap gap-2">
        {periods.map((p) => (
          <Link
            key={p}
            href={p === data.current_period ? PATH : `${PATH}?periodo=${p}`}
            aria-current={p === data.period ? "page" : undefined}
            data-on={p === data.period || undefined}
            className={cn("chip-3d inline-flex h-10 items-center rounded-full px-4 text-[0.8125rem]", p === data.period ? "text-ink-50" : "text-ink-300 hover:text-ink-50")}
          >
            Repasse de {day(p)} {p === data.current_period ? "· atual" : "· próximo (previsão)"}
          </Link>
        ))}
      </nav>

      <section aria-label="Resumo do repasse" className="mt-5 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-5">
        <StatCard
          icon="cobrancas"
          label={future ? `Previsão · ${day(data.period)}` : `A pagar · ${day(data.period)}`}
          value={brl(toPay)}
          hint={`${open} afiliado${open === 1 ? "" : "s"} a pagar`}
          className="col-span-2 lg:col-span-1"
        />
        <StatCard icon="planos" label="Já pago neste repasse" value={brl(paid)} hint={`${rows.filter((a) => a.payout).length} pagamento(s)`} tint="tint-mint" />
        <StatCard
          icon="afiliados"
          label="Afiliados"
          value={rows.length}
          hint={`${rows.filter((a) => a.status === "active").length} ativos · ${rows.filter((a) => a.status !== "active").length} barrados`}
          tint="tint-mint"
        />
        <StatCard icon="painel" label="Receita líquida · 30 dias" value={brl(data.finance.net_30d)} hint={`Comissões ${brl(data.finance.commissions_30d)} · Reembolsos ${brl(data.finance.refunded_30d)}`} />
        <StatCard icon="conta" label="Contas novas · 30 dias" value={data.origins.dono_30d + data.origins.affiliates_30d} hint={`${data.origins.affiliates_30d} por afiliados · ${data.origins.dono_30d} diretas`} tint="tint-mint" />
      </section>
      <p className="mt-4 max-w-4xl text-[0.8125rem] leading-relaxed text-ink-400">
        O valor a pagar soma as comissões e estornos disponíveis até 00:00 de {day(data.period)} (horário de Brasília) que ainda não
        foram pagos. Ao marcar como pago, o banco confere se o valor é o mesmo da tela.
      </p>

      {rows.length === 0 ? (
        <p className="card-3d mt-8 rounded-[24px] p-6 text-ink-300">Nenhum afiliado ainda.</p>
      ) : (
        <ul className="mt-8 grid gap-4">
          {rows.map((a) => (
            <AffiliateRow key={a.user_id} a={a} period={data.period} future={future} />
          ))}
        </ul>
      )}

      {costs ? (
        <CostsForm costs={costs} />
      ) : (
        <p role="alert" className="mt-12 rounded-2xl border border-warn/40 bg-warn/5 px-4 py-3 text-sm text-ink-100">
          Custos da comissão indisponíveis: aplique no Supabase o SQL <code>20261213000000_affiliate_profit.sql</code>.
        </p>
      )}

      {demo ? (
        <DemoSearchPicker pinnedKey={demo.pinnedKey} items={demo.items} />
      ) : (
        <p role="alert" className="mt-10 rounded-2xl border border-warn/40 bg-warn/5 px-4 py-3 text-sm text-ink-100">
          Busca da demonstração indisponível: aplique no Supabase o SQL <code>20261226000000_prospect_demo.sql</code>.
        </p>
      )}
    </AdminFrame>
  );
}
