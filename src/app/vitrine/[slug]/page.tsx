import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { legal } from "@/config/legal";
import { siteConfig } from "@/config/site";
import { getPublicShowcase, showcasePath, type PublicShowcaseSite } from "@/features/showcase/server";
import { formatPhone } from "@/features/showcase/types";
import { ScaledFrame } from "@/features/sites/overview/ScaledFrame";
import { imageBase } from "@/features/sites/server";
import { SiteView } from "@/features/sites/SiteView";
import { nicheInfo } from "@/features/sites/templates";
import { cn } from "@/lib/utils/cn";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const v = await getPublicShowcase(slug);
  if (!v) return { title: "Vitrine não encontrada", robots: { index: false } };
  const description = v.bio ?? `${v.sites.length === 1 ? "1 site feito" : `${v.sites.length} sites feitos`} por ${v.name}${v.city ? `, ${v.city}` : ""}.`;
  return {
    title: { absolute: `${v.name} · Portfólio de sites` },
    description: description.slice(0, 160),
    alternates: { canonical: `${siteConfig.url.replace(/\/$/, "")}${showcasePath(slug)}` },
    openGraph: { title: `${v.name} · Portfólio de sites`, description: description.slice(0, 160), type: "profile", locale: "pt_BR" },
  };
}

const since = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("pt-BR", { month: "short", year: "numeric", timeZone: "America/Sao_Paulo" }).replace(".", "") : null);

function WhatsIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 2.2a9.7 9.7 0 0 0-8.4 14.6L2.3 21.8l5.1-1.3A9.7 9.7 0 1 0 12 2.2Zm0 17.7a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.5 6.5 0 0 1-3.2-2.8c-.2-.4.2-.4.7-1.2.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 4.9 4.9 0 0 0 1 2.6 11.2 11.2 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6a2.6 2.6 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .2-1.2c-.1-.1-.3-.2-.5-.3Z" />
    </svg>
  );
}

function SiteTile({ site, base, featured }: { site: PublicShowcaseSite; base: string; featured: boolean }) {
  const when = since(site.published_at);
  return (
    <article className={cn("group relative flex min-w-0 flex-col overflow-hidden rounded-[26px] border border-white/[0.08] bg-white/[0.025] p-2 transition-colors hover:border-white/20", featured && "md:col-span-2")}>
      <div className="relative overflow-hidden rounded-[20px] bg-ink-900" style={{ ["--hero-h" as string]: "800px", background: site.preview?.theme.colors.bg }}>
        {site.preview ? (
          <ScaledFrame className={cn("overflow-hidden", featured ? "aspect-[16/10] md:aspect-[21/10]" : "aspect-[16/10]")}>
            <SiteView doc={site.preview} imageBase={base} />
          </ScaledFrame>
        ) : (
          <div className="grid aspect-[16/10] place-items-center text-[0.8125rem] text-ink-400">{site.name}</div>
        )}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[20px] ring-1 ring-white/[0.06] ring-inset" />
      </div>
      <div className="flex items-end justify-between gap-4 px-3 pt-4 pb-3">
        <div className="min-w-0">
          <h2 className={cn("truncate font-semibold tracking-tight text-ink-50", featured ? "text-[1.25rem]" : "text-[1.0625rem]")}>{site.name}</h2>
          <p className="mt-0.5 truncate text-[0.8125rem] text-ink-400">
            {nicheInfo(site.niche).label}
            {when && ` · no ar desde ${when}`}
          </p>
        </div>
        <span className="flex shrink-0 items-center gap-1.5 text-[0.8125rem] font-medium text-ink-200 transition-colors group-hover:text-signal">
          Ver site
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
            <path d="M5 11 11 5M6 5h5v5" />
          </svg>
        </span>
      </div>
      <a href={`/sites/${site.slug}`} target="_blank" rel="noopener" className="absolute inset-0 rounded-[26px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal">
        <span className="sr-only">Abrir o site {site.name} (nova aba)</span>
      </a>
    </article>
  );
}

/** Vitrine pública: os sites no ar de quem a ligou. Sem e-mail, sem rascunhos. */
export default async function ShowcasePage({ params }: Props) {
  const { slug } = await params;
  const v = await getPublicShowcase(slug);
  if (!v) notFound();
  const initial = (v.name.trim().charAt(0) || "?").toLocaleUpperCase("pt-BR");
  const wa = v.whatsapp ? `https://wa.me/${v.whatsapp}?text=${encodeURIComponent("Olá! Vi sua vitrine de sites e queria conversar sobre um site para o meu negócio.")}` : null;
  const base = imageBase();
  const niches = [...new Set(v.sites.map((s) => nicheInfo(s.niche).label))].slice(0, 4);
  const report = `mailto:${legal.contactEmail}?subject=${encodeURIComponent(`Denúncia: ${siteConfig.url}${showcasePath(slug)}`)}`;

  return (
    <div className="relative min-h-svh overflow-x-clip bg-void text-ink-100">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[38rem] bg-[radial-gradient(60rem_26rem_at_15%_-10%,rgb(18_120_66/0.28),transparent_70%),radial-gradient(40rem_24rem_at_95%_0%,rgb(255_190_90/0.07),transparent_70%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[38rem] bg-[linear-gradient(rgb(255_255_255/0.035)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.035)_1px,transparent_1px)] [mask-image:linear-gradient(to_bottom,black,transparent)] bg-[size:56px_56px]" />

      <header className="relative mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-5 md:px-8">
        <p className="flex min-w-0 items-center gap-3">
          <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-signal to-signal-dim text-[0.9375rem] font-bold text-void">
            {initial}
          </span>
          <span className="truncate text-[0.9375rem] font-medium text-ink-50">{v.name}</span>
        </p>
        {wa && (
          <a href={wa} target="_blank" rel="noopener" className="flex shrink-0 items-center gap-2 rounded-full border border-white/12 px-4 py-2 text-[0.8125rem] font-medium text-ink-50 transition-colors hover:border-signal/60 hover:text-signal">
            <WhatsIcon />
            <span className="hidden sm:inline">Falar no WhatsApp</span>
            <span className="sm:hidden">WhatsApp</span>
          </a>
        )}
      </header>

      <main className="relative mx-auto max-w-6xl px-4 pb-20 md:px-8">
        <section aria-labelledby="vitrine-nome" className="pt-10 pb-12 md:pt-16 md:pb-16">
          <p className="eyebrow inline-flex items-center gap-3 text-signal">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-signal shadow-[0_0_14px_2px_rgb(45_255_133/0.7)]" />
            Portfólio de sites{v.city ? ` · ${v.city}` : ""}
          </p>
          <h1 id="vitrine-nome" className="font-headline mt-5 max-w-4xl text-[clamp(2.4rem,6vw,4.6rem)] leading-[1.02] text-ink-50">
            {v.name}
          </h1>
          {v.bio && <p className="mt-5 max-w-2xl text-[1.0625rem] leading-relaxed text-ink-300 md:text-[1.125rem]">{v.bio}</p>}
          <div className="mt-7 flex flex-wrap items-center gap-2.5">
            <span className="rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-[0.8125rem] text-ink-100">
              <strong className="font-semibold text-ink-50">{v.sites.length}</strong> {v.sites.length === 1 ? "site no ar" : "sites no ar"}
            </span>
            {niches.map((n) => (
              <span key={n} className="rounded-full border border-white/10 px-3.5 py-1.5 text-[0.8125rem] text-ink-300">
                {n}
              </span>
            ))}
          </div>
          {wa && (
            <a href={wa} target="_blank" rel="noopener" className="btn-forge mt-8 h-12 gap-2.5 px-6 text-[0.9375rem] [--cut:10px]">
              <WhatsIcon />
              Pedir um site
              {v.whatsapp && <span className="sr-only"> pelo WhatsApp {formatPhone(v.whatsapp)}</span>}
            </a>
          )}
        </section>

        {v.sites.length ? (
          <section aria-label="Sites" className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
            {v.sites.map((s, i) => (
              <SiteTile key={s.slug} site={s} base={base} featured={i === 0 && v.sites.length > 2} />
            ))}
          </section>
        ) : (
          <p className="rounded-[26px] border border-dashed border-white/12 px-6 py-12 text-center text-[0.9375rem] text-ink-300">Os sites aparecem aqui assim que forem publicados.</p>
        )}
      </main>

      <footer className="relative border-t border-white/[0.06]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-[0.75rem] text-ink-500 md:px-8">
          <p>
            Sites criados com{" "}
            <Link href="/" className="text-ink-300 underline-offset-2 hover:text-signal hover:underline">
              FORGE
            </Link>
          </p>
          <a href={report} className="hover:text-ink-300">
            Denunciar esta página
          </a>
        </div>
      </footer>
    </div>
  );
}
