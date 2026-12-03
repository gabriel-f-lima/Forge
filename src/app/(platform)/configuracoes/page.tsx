import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/auth";
import { signInPath } from "@/auth/paths";
import { AreaIcon } from "@/components/ui/AreaIcon";
import { routes } from "@/config/site";
import { plans } from "@/data/plans";
import { SECTIONS, settingsPath } from "@/features/settings/sections";

/** Entrada das Configurações: quem é você e um atalho para cada seção. */
export default async function SettingsPage() {
  const session = await getSession();
  if (!session) redirect(signInPath(routes.account));
  const plan = plans.find((p) => p.id === session.plan);
  const name = session.user.name;
  const initial = (name.trim().charAt(0) || "?").toLocaleUpperCase("pt-BR");

  return (
    <div className="grid gap-6">
      <section aria-label="Sua conta" className="card-glass flex flex-wrap items-center gap-4 rounded-[22px] border border-white/[0.07] p-5 md:p-6">
        <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-signal to-signal-dim text-[1.375rem] font-bold text-void">
          {initial}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[1.125rem] font-semibold tracking-tight text-ink-50">{name || "Sem nome de exibição"}</p>
          {!name && (
            <Link href={settingsPath("perfil")} className="text-[0.8125rem] text-signal underline underline-offset-2">
              Escolher como você aparece
            </Link>
          )}
        </div>
        <span className={plan || session.isAdmin ? "rounded-full bg-signal/12 px-3 py-1 text-[0.75rem] font-medium text-signal" : "rounded-full bg-white/[0.06] px-3 py-1 text-[0.75rem] text-ink-300"}>
          {session.isAdmin ? "Admin" : plan ? `Plano ${plan.name}` : "Sem plano"}
        </span>
        {session.adminPending && (
          <p role="status" className="w-full rounded-xl border border-warn/40 bg-warn/[0.08] px-4 py-3 text-[0.8125rem] text-ink-50">
            Administrador: confirme o código de 2 fatores no{" "}
            <Link href="/admin" className="text-signal underline underline-offset-2">
              painel admin
            </Link>{" "}
            para liberar o acesso.
          </p>
        )}
      </section>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {SECTIONS.map((s) => (
          <li key={s.id}>
            <Link
              href={settingsPath(s.id)}
              className="group flex h-full items-start gap-3.5 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 transition-colors hover:border-white/15 hover:bg-white/[0.04]"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-ink-800 text-ink-200 transition-colors group-hover:text-signal">
                <AreaIcon name={s.icon} size={18} />
              </span>
              <span className="min-w-0">
                <span className="block text-[0.9375rem] font-medium text-ink-50">{s.label}</span>
                <span className="block text-[0.8125rem] text-ink-400">{s.hint}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
