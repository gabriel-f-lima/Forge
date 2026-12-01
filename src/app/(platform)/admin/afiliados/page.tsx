import type { Metadata } from "next";
import Link from "next/link";
import { AdminFrame } from "@/features/admin/AdminFrame";
import { getAdminAffiliates, getAffiliateCosts, payable, statusLabel, whatsappLink, type AdminAffiliateRow } from "@/features/admin/affiliates";
import { CostsForm } from "@/features/admin/CostsForm";
import { guardAdmin } from "@/features/admin/mfa";
import { MfaGate } from "@/features/admin/MfaGate";
import { PayoutButton } from "@/features/admin/PayoutButton";
import { day } from "@/features/affiliates/AffiliateDashboard";
import { brl, formatPhone, PIX_TYPES } from "@/features/affiliates/config";
import { CopyButton } from "@/features/affiliates/CopyButton";
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = {
  title: "Afiliados · Admin",
  robots: { index: false, follow: false },
};

const PATH = "/admin/afiliados";
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function Card({ label, value, hint, accent }: { label: string; value: string | number; hint?: string; accent?: boolean }) {
  return (
    <div className="bg-ink-950 p-4 md:p-5">
      <p className="label-sys text-[0.5625rem] text-ink-500">{label}</p>
      <p className={cn("font-display mt-3 text-3xl", accent ? "text-signal" : "text-ink-50")}>{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-500">{hint}</p>}
    </div>
  );
}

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

  return (
    <li className="grid gap-6 border border-ink-700 bg-ink-950 p-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,0.9fr)]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <Link href={`${PATH}/${a.user_id}`} className="text-lg font-medium text-ink-50 underline-offset-4 hover:text-signal hover:underline">
            {a.full_name}
          </Link>
          <span className="font-mono text-[0.8125rem] text-ink-400">/r/{a.code}</span>
          <span className={cn("label-sys border px-1.5 py-0.5 text-[0.5625rem]", a.status === "active" ? "border-signal/40 text-signal" : "border-danger/60 text-danger")}>
            {statusLabel[a.status]}
          </span>
          <span className="font-mono text-[0.8125rem] text-ink-300">{a.rate}%</span>
        </div>
        <dl className="mt-4 grid grid-cols-3 gap-x-4 gap-y-3 text-[0.8125rem]">
          {(
            [
              ["Cadastros", `${a.signups.total}`, `${a.signups.month} em 30 dias`],
              ["Planos gerados", `${a.plans.total}`, `${a.plans.month} em 30 dias`],
              ["Receita gerada", brl(a.revenue_cents), "líquida, sem estornos"],
              ["Builder ativos", `${subs.builder.active}`, `${subs.builder.pending} pendente${subs.builder.pending === 1 ? "" : "s"}`],
              ["Forge ativos", `${subs.forge.active}`, `${subs.forge.pending} pendente${subs.forge.pending === 1 ? "" : "s"}`],
              ["Cancelados", `${subs.builder.canceled + subs.forge.canceled}`, `B ${subs.builder.canceled} · F ${subs.forge.canceled}`],
            ] as const
          ).map(([k, v, hint]) => (
            <div key={k}>
              <dt className="text-ink-500">{k}</dt>
              <dd className="mt-0.5 font-mono text-ink-100">{v}</dd>
              <dd className="text-[0.6875rem] text-ink-500">{hint}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="grid min-w-0 content-start gap-3 text-[0.8125rem]">
        <div className="flex flex-wrap items-center gap-2">
          <a href={whatsappLink(a.phone, message)} target="_blank" rel="noopener noreferrer" className="border border-signal/50 px-3 py-1.5 text-signal hover:bg-signal-ghost">
            WhatsApp {formatPhone(a.phone)}
          </a>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <a href={`mailto:${a.email}`} className="min-w-0 truncate text-ink-100 underline underline-offset-2 hover:text-signal">
            {a.email}
          </a>
          <CopyButton value={a.email} label="Copiar e-mail" />
        </div>
        <div className="border border-ink-700 p-3">
          <p className="label-sys text-[0.5625rem] text-ink-500">PIX · {pixLabel}</p>
          <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-2">
            <code className="min-w-0 break-all font-mono text-ink-50">{a.pix_key}</code>
            <CopyButton value={a.pix_key} label="Copiar PIX" />
          </div>
          <p className="mt-2 text-ink-400">
            Titular: <span className="text-ink-100">{a.full_name}</span>
          </p>
          <p className="mt-1 text-[0.75rem] text-warn">Confira se o nome do recebedor no banco é igual ao do titular.</p>
        </div>
      </div>

      <div className="grid content-start gap-3">
        <div>
          <p className="label-sys text-[0.5625rem] text-ink-500">
            {future ? "Previsão" : "A pagar"} · {periodLabel}
          </p>
          <p className={cn("font-display mt-2 text-4xl", a.due_cents > 0 && !a.payout ? "text-signal" : "text-ink-300")}>
            {brl(a.payout ? a.payout.amount_cents : Math.max(0, a.due_cents))}
          </p>
          <p className="mt-1 text-[0.75rem] text-ink-500">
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
  const [data, costs] = await Promise.all([getAdminAffiliates(typeof raw === "string" ? raw : null), getAffiliateCosts()]);

  if (!data) {
    return (
      <AdminFrame title="Afiliados" current={PATH}>
        <p role="alert" className="mt-10 border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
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
    <AdminFrame title="Afiliados" current={PATH}>
      <nav aria-label="Repasse" className="mt-8 flex flex-wrap gap-2">
        {periods.map((p) => (
          <Link
            key={p}
            href={p === data.current_period ? PATH : `${PATH}?periodo=${p}`}
            aria-current={p === data.period ? "page" : undefined}
            className={cn("border px-3 py-2 text-[0.8125rem]", p === data.period ? "border-signal bg-signal-ghost text-signal" : "border-ink-600 text-ink-300 hover:border-ink-400")}
          >
            Repasse de {day(p)} {p === data.current_period ? "· atual" : "· próximo (previsão)"}
          </Link>
        ))}
      </nav>

      <section aria-label="Resumo do repasse" className="mt-6 grid grid-cols-2 gap-px border border-ink-700 bg-ink-700 lg:grid-cols-5">
        <Card label={future ? `Previsão · ${day(data.period)}` : `A pagar · ${day(data.period)}`} value={brl(toPay)} hint={`${open} afiliado${open === 1 ? "" : "s"} a pagar`} accent />
        <Card label="Já pago neste repasse" value={brl(paid)} hint={`${rows.filter((a) => a.payout).length} pagamento(s)`} />
        <Card
          label="Afiliados"
          value={rows.length}
          hint={`${rows.filter((a) => a.status === "active").length} ativos · ${rows.filter((a) => a.status !== "active").length} barrados`}
        />
        <Card label="Receita líquida · 30 dias" value={brl(data.finance.net_30d)} hint={`Comissões ${brl(data.finance.commissions_30d)} · Reembolsos ${brl(data.finance.refunded_30d)}`} />
        <Card label="Contas novas · 30 dias" value={data.origins.dono_30d + data.origins.affiliates_30d} hint={`${data.origins.affiliates_30d} por afiliados · ${data.origins.dono_30d} diretas`} />
      </section>
      <p className="mt-3 text-[0.8125rem] text-ink-500">
        O valor a pagar soma as comissões e estornos disponíveis até 00:00 de {day(data.period)} (horário de Brasília) que ainda não
        foram pagos. Ao marcar como pago, o banco confere se o valor é o mesmo da tela.
      </p>

      {rows.length === 0 ? (
        <p className="mt-10 text-ink-500">Nenhum afiliado ainda.</p>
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
    </AdminFrame>
  );
}
