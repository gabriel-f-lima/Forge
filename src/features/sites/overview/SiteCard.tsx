import Link from "next/link";
import { CopyButton } from "@/features/affiliates/CopyButton";
import { agentHref } from "@/features/agent/link";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils/cn";
import { DeleteSiteButton } from "../projects/SiteForms";
import { SiteView } from "../SiteView";
import { nicheInfo } from "../templates";
import type { SiteRow } from "./data";
import { ScaledFrame } from "./ScaledFrame";

const updated = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });

export function SiteStatus({ site }: { site: SiteRow }) {
  const [label, tone] = site.live ? ["No ar", "border-signal/50 text-signal"] : site.published ? ["Fora do ar · sem vaga", "border-warn/60 text-warn"] : ["Rascunho", "border-ink-600 text-ink-400"];
  return (
    <span className={cn("inline-flex items-center gap-1.5 border px-2 py-0.5 text-[0.6875rem]", tone)}>
      {site.live && <i aria-hidden="true" className="block size-1.5 rounded-full bg-signal" />}
      {label}
    </span>
  );
}

/** Cartão de site com miniatura da abertura, status e ações. */
export function SiteCard({ site, imageBase, compact = false, agent = false }: { site: SiteRow; imageBase: string; compact?: boolean; agent?: boolean }) {
  const url = site.slug ? `${siteConfig.url.replace(/\/$/, "")}/sites/${site.slug}` : null;
  return (
    <article className="group flex flex-col border border-ink-700 bg-ink-950 transition-colors hover:border-ink-500">
      {/* o link fica por cima da prévia (a prévia tem links próprios e <a> dentro de <a> quebra o HTML) */}
      {/* --hero-h: a abertura usa a altura da tela; na miniatura ela preenche o quadro 16:10 de 1280px */}
      <div className="relative overflow-hidden border-b border-ink-800 bg-ink-900" style={{ ["--hero-h" as string]: "800px" }}>
        {site.preview ? (
          <ScaledFrame className="aspect-[16/10] overflow-hidden">
            <SiteView doc={site.preview} imageBase={imageBase} />
          </ScaledFrame>
        ) : (
          <div className="grid aspect-[16/10] place-items-center text-[0.75rem] text-ink-500">Sem prévia</div>
        )}
        <Link href={`/editor/${site.id}`} aria-label={`Abrir ${site.name} no editor`} className="absolute inset-0 bg-void/0 transition-colors group-hover:bg-void/20" />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-[0.9375rem] font-medium text-ink-50">{site.name}</h3>
            <p className="mt-0.5 truncate text-[0.75rem] text-ink-500">
              {nicheInfo(site.niche).label} · {updated(site.updated_at)}
              {site.role === "editor" && " · compartilhado com você"}
            </p>
          </div>
          <SiteStatus site={site} />
        </div>
        {!compact && (
          <div className="mt-auto flex flex-wrap items-center gap-2">
            <Link href={`/editor/${site.id}`} className="inline-flex h-9 items-center bg-signal px-3.5 text-[0.8125rem] font-semibold text-void hover:bg-signal-bright">
              Abrir editor
            </Link>
            {agent && (
              <Link
                href={agentHref(
                  `Me ajude com o site "${site.name}" (${nicheInfo(site.niche).label}) que fiz na FORGE: revise os textos, escreva uma proposta para o dono do negócio com preço sugerido e a mensagem para mandar o link.`,
                )}
                className="inline-flex h-9 items-center border border-signal/60 px-3 text-[0.8125rem] text-signal hover:bg-signal-ghost/40"
              >
                Pedir ao Agente
              </Link>
            )}
            {site.live && url && (
              <>
                <a href={`/sites/${site.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center border border-ink-600 px-3 text-[0.8125rem] text-ink-100 hover:border-ink-400">
                  Ver site ↗
                </a>
                <CopyButton value={url} label="Copiar link" className="h-9" />
              </>
            )}
            {site.role === "owner" && (
              <span className="ml-auto">
                <DeleteSiteButton id={site.id} name={site.name} />
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
