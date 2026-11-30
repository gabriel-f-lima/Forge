import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { routes } from "@/config/site";
import { cn } from "@/lib/utils/cn";
import { getSitesOverview, type SiteLimits } from "../overview/data";
import { SiteCard } from "../overview/SiteCard";
import { imageBase } from "../server";
import { NewSiteForm } from "./SiteForms";

const PACKAGE = { essencial: "Essencial", crescimento: "Crescimento", negocios: "Negócios" } as const;
const FILTERS = [
  { id: "todos", label: "Todos" },
  { id: "no-ar", label: "No ar" },
  { id: "rascunhos", label: "Rascunhos" },
] as const;
type Filter = (typeof FILTERS)[number]["id"];

function Meter({ label, value, max, hint, href }: { label: string; value: number; max: number; hint?: string; href?: { label: string; to: string } }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="flex flex-col gap-3 bg-ink-950 p-4 md:p-5">
      <p className="label-sys text-[0.5625rem] text-ink-500">{label}</p>
      <p className="font-display text-3xl text-ink-50">
        {value}
        <span className="text-lg text-ink-500"> / {max}</span>
      </p>
      <span aria-hidden="true" className="block h-1 bg-ink-800">
        <span className={cn("block h-full", pct >= 100 ? "bg-warn" : "bg-signal")} style={{ width: `${pct}%` }} />
      </span>
      {(hint || href) && (
        <p className="text-[0.75rem] text-ink-500">
          {hint}
          {href && (
            <>
              {hint && " · "}
              <Link href={href.to} className="text-signal underline underline-offset-2">
                {href.label}
              </Link>
            </>
          )}
        </p>
      )}
    </div>
  );
}

function hostingHint(l: SiteLimits) {
  const parts = [l.includedPublished && `${l.includedPublished} do plano Forge`, l.hostingPackage && `pacote ${PACKAGE[l.hostingPackage]}`].filter(Boolean);
  return parts.length ? parts.join(" + ") : "nenhuma vaga incluída";
}

/** Sites do usuário (próprios e compartilhados), limites e criação de um novo. */
export async function SitesPanel({ filter = "todos" }: { filter?: string }) {
  const data = await getSitesOverview();
  if (!data) return null;
  const { rows, limits: l } = data;
  const canCreate = l.sitesPerDay > 0;
  const current: Filter = FILTERS.some((f) => f.id === filter) ? (filter as Filter) : "todos";
  const shown = rows.filter((s) => (current === "no-ar" ? s.live : current === "rascunhos" ? !s.published : true));
  const offline = rows.filter((s) => s.role === "owner" && s.published && !s.live).length;
  const base = imageBase();

  return (
    <div className="mt-10 grid gap-8 md:mt-12">
      {canCreate && (
        <section aria-label="Uso da conta" className="grid grid-cols-2 gap-px border border-ink-700 bg-ink-700 lg:grid-cols-4">
          <Meter label="Sites criados hoje" value={l.sitesToday} max={l.sitesPerDay} hint="renova à meia-noite" />
          <Meter label="Sites no ar" value={l.publishedTotal} max={l.maxPublished} hint={hostingHint(l)} href={{ label: l.maxPublished ? "mais vagas" : "ver pacotes", to: `${routes.plans}#hospedagem` }} />
          <Meter label="Sites na conta" value={l.sitesTotal} max={l.maxSites} />
          <Meter label="Imagens guardadas" value={l.imagesTotal} max={l.maxImages} />
        </section>
      )}

      {offline > 0 && (
        <p role="alert" className="border border-warn/50 bg-warn/10 px-4 py-3 text-[0.875rem] text-ink-50">
          {offline === 1 ? "1 site publicado está fora do ar" : `${offline} sites publicados estão fora do ar`} porque passaram das vagas da sua conta. Tire outro
          site do ar ou{" "}
          <Link href={`${routes.plans}#hospedagem`} className="text-signal underline underline-offset-2">
            contrate um pacote de hospedagem
          </Link>
          .
        </p>
      )}

      <section aria-labelledby="novo-site" className="border border-ink-700 bg-ink-950 p-5 md:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="novo-site" className="font-display text-2xl text-ink-50">
            Novo site
          </h2>
          {canCreate && (
            <p className="text-[0.8125rem] text-ink-400">
              Hoje: {l.sitesToday} de {l.sitesPerDay} sites
            </p>
          )}
        </div>
        {canCreate ? (
          <>
            <NewSiteForm />
            <p className="mt-3 text-[0.75rem] text-ink-500">
              Dica: escolha uma empresa na{" "}
              <Link href={routes.prospect} className="text-signal underline underline-offset-2">
                Prospecção
              </Link>{" "}
              e toque em “Começar a produzir”: o site já nasce com o nome e o tipo do negócio.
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

      <section aria-labelledby="seus-sites">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 id="seus-sites" className="label-sys text-ink-400">
            Seus sites · {rows.length}
          </h2>
          {rows.length > 0 && (
            <nav aria-label="Filtrar sites" className="flex border border-ink-700 p-0.5">
              {FILTERS.map((f) => (
                <Link
                  key={f.id}
                  href={f.id === "todos" ? routes.projects : `${routes.projects}?filtro=${f.id}`}
                  aria-current={current === f.id ? "page" : undefined}
                  className={cn("px-3 py-1.5 text-[0.8125rem]", current === f.id ? "bg-ink-800 text-ink-50" : "text-ink-400 hover:text-ink-100")}
                >
                  {f.label}
                </Link>
              ))}
            </nav>
          )}
        </div>
        {rows.length === 0 ? (
          <div className="border border-dashed border-ink-700 p-8 text-center">
            <p className="font-display text-xl text-ink-100">Nenhum site ainda.</p>
            <p className="mx-auto mt-2 max-w-md text-[0.875rem] text-ink-400">Crie o primeiro acima ou comece pela Prospecção, escolhendo um negócio sem site.</p>
          </div>
        ) : shown.length === 0 ? (
          <p className="border border-ink-700 bg-ink-950 p-5 text-[0.9375rem] text-ink-400">Nenhum site neste filtro.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {shown.map((s) => (
              <li key={s.id}>
                <SiteCard site={s} imageBase={base} agent={canCreate} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
