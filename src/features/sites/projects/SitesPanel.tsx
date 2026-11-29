import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { routes } from "@/config/site";
import { nicheInfo } from "../templates";
import { sitesContext } from "../server";
import { DeleteSiteButton, NewSiteForm } from "./SiteForms";

interface SiteRow {
  id: string;
  name: string;
  niche: string | null;
  slug: string | null;
  published: boolean;
  updated_at: string;
  role: "owner" | "editor";
}

const updated = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });

/** Sites do usuário (próprios e compartilhados) e criação de um novo. */
export async function SitesPanel() {
  const ctx = await sitesContext();
  if (!ctx) return null;
  // convites para o e-mail desta conta viram acesso de editor
  await ctx.supabase.rpc("claim_site_invites");
  const [{ data: sites }, { data: limits }] = await Promise.all([ctx.supabase.rpc("list_sites"), ctx.supabase.rpc("site_limits")]);
  const rows = (sites ?? []) as SiteRow[];
  const canCreate = Number(limits?.sites_per_day ?? 0) > 0;

  return (
    <div className="mt-10 md:mt-12">
      <section aria-labelledby="novo-site" className="border border-ink-700 bg-ink-950 p-5 md:p-6">
        <h2 id="novo-site" className="font-display text-2xl text-ink-50">
          Novo site
        </h2>
        {canCreate ? (
          <>
            <p className="mt-2 text-[0.875rem] text-ink-400">
              Hoje: {Number(limits.sites_today)} de {Number(limits.sites_per_day)} sites · {Number(limits.sites_total)} de {Number(limits.max_sites)} no total ·{" "}
              {Number(limits.images_total)} de {Number(limits.max_images)} imagens
            </p>
            <NewSiteForm />
            <p className="mt-3 text-[0.75rem] text-ink-500">
              Dica: escolha uma empresa na{" "}
              <Link href={routes.prospect} className="text-signal underline underline-offset-2">
                Prospecção
              </Link>{" "}
              e toque em “Começar a produzir”.
            </p>
          </>
        ) : (
          <div className="mt-3 flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
            <p className="text-[0.9375rem] text-ink-300">Criar sites faz parte dos planos Builder e Forge. Sites compartilhados com você aparecem abaixo.</p>
            <Button href={routes.plans} arrow>
              Ver planos
            </Button>
          </div>
        )}
      </section>

      <section aria-labelledby="seus-sites" className="mt-10">
        <h2 id="seus-sites" className="label-sys mb-4 text-ink-400">
          Seus sites · {rows.length}
        </h2>
        {rows.length === 0 ? (
          <p className="border border-ink-700 bg-ink-950 p-5 text-[0.9375rem] text-ink-400">Nenhum site ainda.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-px border border-ink-700 bg-ink-700 md:grid-cols-2">
            {rows.map((s) => (
              <li key={s.id} className="flex flex-col gap-3 bg-ink-950 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[1rem] font-medium text-ink-50">{s.name}</p>
                    <p className="mt-1 text-[0.75rem] text-ink-500">
                      {nicheInfo(s.niche).label} · atualizado {updated(s.updated_at)}
                      {s.role === "editor" && " · compartilhado com você"}
                    </p>
                  </div>
                  {s.published && s.slug ? (
                    <a href={`/sites/${s.slug}`} target="_blank" rel="noopener noreferrer" className="label-sys shrink-0 border border-signal/40 px-2 py-1 text-[0.5625rem] text-signal">
                      No ar ↗
                    </a>
                  ) : (
                    <span className="label-sys shrink-0 border border-ink-700 px-2 py-1 text-[0.5625rem] text-ink-400">Rascunho</span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Button href={`/editor/${s.id}`} size="sm" arrow>
                    Abrir editor
                  </Button>
                  {s.role === "owner" && <DeleteSiteButton id={s.id} name={s.name} />}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
