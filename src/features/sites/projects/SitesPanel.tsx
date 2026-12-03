import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { routes } from "@/config/site";
import { AreaIcon } from "@/components/ui/AreaIcon";
import { BlockTitle, StatCard } from "@/features/platform/ui";
import { cn } from "@/lib/utils/cn";
import { getSitesOverview, type SiteLimits } from "../overview/data";
import { SiteCard } from "../overview/SiteCard";
import { imageBase } from "../server";
import { NewSiteForm, type NewSiteDraft } from "./SiteForms";
import { EmptyState } from "@/components/ui/EmptyState";
import { CopyButton } from "@/features/affiliates/CopyButton";
import { siteConfig } from "@/config/site";
import { getShowcase, showcasePath } from "@/features/showcase/server";

const PACKAGE = { essencial: "Essencial", crescimento: "Crescimento", negocios: "Negócios" } as const;
const FILTERS = [
  { id: "todos", label: "Todos" },
  { id: "no-ar", label: "No ar" },
  { id: "rascunhos", label: "Rascunhos" },
] as const;
type Filter = (typeof FILTERS)[number]["id"];

function hostingHint(l: SiteLimits) {
  const parts = [l.includedPublished && `${l.includedPublished} do plano Forge`, l.hostingPackage && `pacote ${PACKAGE[l.hostingPackage]}`].filter(Boolean);
  return parts.length ? parts.join(" + ") : "nenhuma vaga incluída";
}

/** Sites do usuário (próprios e compartilhados), limites e criação de um novo. */
export async function SitesPanel({ filter = "todos", draft = null }: { filter?: string; draft?: (NewSiteDraft & { fromAgent: boolean; fromFunnel?: boolean }) | null }) {
  const [data, showcase] = await Promise.all([getSitesOverview(), getShowcase()]);
  if (!data) return null;
  const { rows, limits: l } = data;
  const canCreate = l.sitesPerDay > 0;
  const current: Filter = FILTERS.some((f) => f.id === filter) ? (filter as Filter) : "todos";
  const shown = rows.filter((s) => (current === "no-ar" ? s.live : current === "rascunhos" ? !s.published : true));
  const offline = rows.filter((s) => s.role === "owner" && s.published && !s.live).length;
  const base = imageBase();

  // Quem já tem sites vê os sites primeiro; o formulário vem logo depois (o "Novo site" do menu leva até ele).
  // Chegando com algo preenchido (Prospecção, Agente, Funil), o formulário fica no topo.
  const sitesFirst = rows.length > 0 && !draft;
  const create = (
    <section
      aria-labelledby="novo-site"
      className="relative scroll-mt-24 overflow-hidden rounded-[28px] border border-white/10 bg-[linear-gradient(120deg,rgb(12_90_50/0.32),rgb(8_10_9/0.7)_45%)] p-5 md:p-7"
    >
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-signal/12 blur-[90px]" />
      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <h2 id="novo-site" className="flex items-center gap-3 text-[1.375rem] font-semibold tracking-tight text-ink-50">
          <span className="grid size-10 place-items-center rounded-xl bg-signal/15 text-signal">
            <AreaIcon name="novo" size={19} />
          </span>
          Novo site
        </h2>
        {canCreate && (
          <p className="rounded-full border border-white/10 bg-void/40 px-3 py-1 text-[0.8125rem] text-ink-300">
            Hoje: {l.sitesToday} de {l.sitesPerDay} sites
          </p>
        )}
      </div>
      {canCreate ? (
        <div className="relative">
          {draft?.fromAgent && (
            <p role="status" className="mt-4 flex items-start gap-2.5 rounded-2xl border border-signal/30 bg-signal/[0.07] px-4 py-3 text-[0.875rem] text-ink-50">
              <AreaIcon name="agente" size={17} className="mt-0.5 shrink-0 text-signal" />
              <span>O Agente preencheu o nome, o nicho e o estilo. Confira, mude o que quiser e toque em Criar site: a IA monta tudo em cerca de 1 minuto.</span>
            </p>
          )}
          {draft?.fromFunnel && draft.lead && (
            <p role="status" className="mt-4 flex items-start gap-2.5 rounded-2xl border border-signal/30 bg-signal/[0.07] px-4 py-3 text-[0.875rem] text-ink-50">
              <AreaIcon name="funil" size={17} className="mt-0.5 shrink-0 text-signal" />
              <span>
                O site de <strong className="font-medium">{draft.name}</strong> vai nascer ligado ao cartão dele no Funil: quando você publicar, o cartão avança sozinho para Proposta enviada.
              </span>
            </p>
          )}
          <NewSiteForm draft={draft} />
          <p className="mt-4 text-[0.8125rem] text-ink-400">
            Dica: escolha uma empresa na{" "}
            <Link href={routes.prospect} className="text-signal underline underline-offset-2">
              Prospecção
            </Link>{" "}
            e toque em “Começar a produzir”: o site já nasce com o nome e o tipo do negócio.
          </p>
        </div>
      ) : (
        <div className="relative mt-4 flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
          <p className="text-[0.9375rem] text-ink-300">Criar sites faz parte dos planos Builder e Forge. Sites compartilhados com você aparecem abaixo.</p>
          <Button href={routes.plans} arrow>
            Ver planos
          </Button>
        </div>
      )}
    </section>
  );
  const mine = (
    <section aria-labelledby="seus-sites">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <BlockTitle id="seus-sites" className="flex items-center gap-2.5">
          Seus sites
          <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[0.8125rem] font-medium text-ink-300">{rows.length}</span>
        </BlockTitle>
        {rows.length > 0 && (
          <nav aria-label="Filtrar sites" className="flex rounded-full border border-white/10 bg-white/[0.03] p-1">
            {FILTERS.map((f) => (
              <Link
                key={f.id}
                href={f.id === "todos" ? routes.projects : `${routes.projects}?filtro=${f.id}`}
                aria-current={current === f.id ? "page" : undefined}
                className={cn("rounded-full px-3.5 py-1.5 text-[0.8125rem] transition-colors", current === f.id ? "bg-white/[0.09] text-ink-50" : "text-ink-400 hover:text-ink-100")}
              >
                {f.label}
              </Link>
            ))}
          </nav>
        )}
      </div>
      {rows.some((r) => r.live && r.role === "owner") &&
        (showcase?.enabled && showcase.slug ? (
          <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-white/[0.08] bg-white/[0.02] px-4 py-3 text-[0.875rem]">
            <AreaIcon name="explorar" size={17} className="shrink-0 text-signal" />
            <p className="min-w-0 flex-1 text-ink-200">
              Sua vitrine:{" "}
              <Link href={showcasePath(showcase.slug)} target="_blank" className="font-mono text-[0.8125rem] text-ink-50 underline decoration-white/20 underline-offset-2 hover:decoration-signal">
                {showcasePath(showcase.slug)}
              </Link>
            </p>
            <CopyButton value={`${siteConfig.url.replace(/\/$/, "")}${showcasePath(showcase.slug)}`} label="Copiar link" />
          </div>
        ) : (
          <Link
            href="/configuracoes/vitrine"
            className="mb-4 flex items-center gap-3 rounded-2xl border border-dashed border-white/12 px-4 py-3 text-[0.875rem] text-ink-300 transition-colors hover:border-signal/50 hover:text-ink-50"
          >
            <AreaIcon name="explorar" size={17} className="shrink-0 text-signal" />
            <span className="min-w-0 flex-1">Mostre seus sites no ar numa vitrine pública, com o seu nome e WhatsApp.</span>
            <span className="shrink-0 text-signal">Criar vitrine →</span>
          </Link>
        ))}
      {rows.length === 0 ? (
        <div className="rounded-[24px] border border-dashed border-white/12 p-6 md:p-8">
          <EmptyState icon="projetos" title="Nenhum site ainda.">
            Crie o primeiro acima ou comece pela Prospecção, escolhendo um negócio sem site.
          </EmptyState>
        </div>
      ) : shown.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
          <EmptyState inline title="Nenhum site neste filtro.">
            Troque o filtro acima para ver os outros.
          </EmptyState>
        </div>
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
  );

  return (
    <div className="mt-10 grid grid-cols-1 gap-8 md:mt-12">
      {canCreate && (
        <section aria-label="Uso da conta" className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
          <StatCard icon="novo" label="Sites criados hoje" value={l.sitesToday} max={l.sitesPerDay} hint="renova à meia-noite" />
          <StatCard icon="explorar" label="Sites no ar" value={l.publishedTotal} max={l.maxPublished} hint={hostingHint(l)} link={{ label: l.maxPublished ? "mais vagas" : "ver pacotes", to: `${routes.plans}#hospedagem` }} />
          <StatCard icon="projetos" label="Sites na conta" value={l.sitesTotal} max={l.maxSites} />
          <StatCard icon="laboratorios" label="Imagens guardadas" value={l.imagesTotal} max={l.maxImages} />
        </section>
      )}

      {offline > 0 && (
        <p role="alert" className="rounded-2xl border border-warn/40 bg-warn/[0.08] px-5 py-4 text-[0.875rem] text-ink-50">
          {offline === 1 ? "1 site publicado está fora do ar" : `${offline} sites publicados estão fora do ar`} porque passaram das vagas da sua conta. Tire outro
          site do ar ou{" "}
          <Link href={`${routes.plans}#hospedagem`} className="text-signal underline underline-offset-2">
            contrate um pacote de hospedagem
          </Link>
          .
        </p>
      )}

      {sitesFirst ? (
        <>
          {mine}
          {create}
        </>
      ) : (
        <>
          {create}
          {mine}
        </>
      )}
    </div>
  );
}
