import type { Metadata } from "next";
import { routes } from "@/config/site";
import { plans } from "@/data/plans";
import { AdminFrame } from "@/features/admin/AdminFrame";
import { guardAdmin } from "@/features/admin/mfa";
import { MfaGate } from "@/features/admin/MfaGate";
import { SupportReply } from "@/features/admin/SupportReply";
import { whenFull } from "@/features/settings/format";
import { getAdminTickets, TOPIC_LABEL } from "@/features/settings/server";
import { StatusChip, type Tone } from "@/components/ui/Tone";

export const metadata: Metadata = { title: "Suporte · Administração", robots: { index: false, follow: false } };

const STATUS = { aberto: "Aberto", respondido: "Respondido", fechado: "Resolvido" } as const;
const STATUS_TONE: Record<keyof typeof STATUS, Tone> = { aberto: "wait", respondido: "ok", fechado: "off" };

export default async function AdminSupportPage() {
  const path = `${routes.admin}/suporte` as const;
  const gate = await guardAdmin(path);
  if (gate.state !== "ok") {
    return (
      <AdminFrame title="Suporte">
        <MfaGate gate={gate} />
      </AdminFrame>
    );
  }
  const data = await getAdminTickets();
  return (
    <AdminFrame title="Suporte" current={path} summary="Pedidos enviados em Configurações → Suporte. A resposta aparece para a pessoa no mesmo lugar.">
      {!data ? (
        <p role="alert" className="mt-8 rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-ink-50">
          Não deu para carregar. Confira se o SQL 20261221000000_configuracoes.sql foi aplicado no Supabase.
        </p>
      ) : (
        <>
          <p className="mt-8 inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-[0.875rem] text-ink-200">
            <span aria-hidden="true" className={data.open ? "size-2 rounded-full bg-warn shadow-[0_0_10px_rgb(255_201_77/0.7)]" : "size-2 rounded-full bg-signal"} />
            {data.open === 0 ? "Nenhum pedido aberto." : data.open === 1 ? "1 pedido aguardando resposta." : `${data.open} pedidos aguardando resposta.`}
          </p>
          <ul className="mt-6 grid gap-4">
            {data.tickets.map((t) => (
              <li key={t.id} className="card-3d min-w-0 rounded-[24px] p-5 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-[1rem] font-semibold text-ink-50">
                      {TOPIC_LABEL[t.topic]}
                      <span className="text-[0.875rem] font-normal text-ink-300">
                        · {t.name ?? "Sem nome"} · {plans.find((p) => p.id === t.plan)?.name ?? "sem plano"}
                      </span>
                    </p>
                    <p className="mt-1 text-[0.75rem] text-ink-400">
                      {whenFull(t.created_at)}
                      {t.page ? ` · tela ${t.page}` : ""}
                      {t.browser ? ` · ${t.browser}` : ""}
                    </p>
                  </div>
                  <StatusChip tone={STATUS_TONE[t.status]}>{STATUS[t.status]}</StatusChip>
                </div>
                <p className="mt-4 rounded-2xl border border-white/[0.06] bg-black/25 px-4 py-3 text-[0.9375rem] leading-relaxed break-words whitespace-pre-line text-ink-100">{t.message}</p>
                <SupportReply id={t.id} initial={t.reply} />
              </li>
            ))}
          </ul>
        </>
      )}
    </AdminFrame>
  );
}
