import type { Metadata } from "next";
import { routes } from "@/config/site";
import { plans } from "@/data/plans";
import { AdminFrame } from "@/features/admin/AdminFrame";
import { guardAdmin } from "@/features/admin/mfa";
import { MfaGate } from "@/features/admin/MfaGate";
import { SupportReply } from "@/features/admin/SupportReply";
import { whenFull } from "@/features/settings/format";
import { getAdminTickets, TOPIC_LABEL } from "@/features/settings/server";

export const metadata: Metadata = { title: "Suporte · Administração", robots: { index: false, follow: false } };

const STATUS = { aberto: "Aberto", respondido: "Respondido", fechado: "Resolvido" } as const;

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
    <AdminFrame title="Suporte" current={path}>
      {!data ? (
        <p role="alert" className="mt-10 border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
          Não deu para carregar. Confira se o SQL 20261221000000_configuracoes.sql foi aplicado no Supabase.
        </p>
      ) : (
        <>
          <p className="mt-8 text-[0.9375rem] text-ink-300">
            {data.open === 0 ? "Nenhum pedido aberto." : data.open === 1 ? "1 pedido aguardando resposta." : `${data.open} pedidos aguardando resposta.`}
          </p>
          <ul className="mt-6 grid gap-4">
            {data.tickets.map((t) => (
              <li key={t.id} className="min-w-0 border border-ink-700 bg-ink-950 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[0.9375rem] font-medium text-ink-50">
                    {TOPIC_LABEL[t.topic]} · {t.name ?? "Sem nome"} · {plans.find((p) => p.id === t.plan)?.name ?? "sem plano"}
                  </p>
                  <span className="label-sys text-[0.625rem] text-ink-400">{STATUS[t.status]}</span>
                </div>
                <p className="mt-1 text-[0.75rem] text-ink-400">
                  {whenFull(t.created_at)}
                  {t.page ? ` · tela ${t.page}` : ""}
                  {t.browser ? ` · ${t.browser}` : ""}
                </p>
                <p className="mt-3 text-[0.875rem] leading-relaxed break-words whitespace-pre-line text-ink-200">{t.message}</p>
                <SupportReply id={t.id} initial={t.reply} />
              </li>
            ))}
          </ul>
        </>
      )}
    </AdminFrame>
  );
}
