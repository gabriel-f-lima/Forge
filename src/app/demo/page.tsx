import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { routes } from "@/config/site";
import { categoryOf, CHANCE_COLOR, CHANCE_TEXT, km, type DemoChance, type DemoSnapshot } from "@/features/demo/data";
import { DemoStage } from "@/features/demo/DemoStage";
import { getDemoSnapshot } from "@/features/demo/server";
import { AutoScrollSite } from "@/features/landing/AutoScrollSite";
import { heroSite, SHOWCASE_IMAGES, showcaseSites } from "@/features/landing/showcase";
import { SiteView } from "@/features/sites/SiteView";
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = {
  title: { absolute: "Prospecção da FORGE · demonstração" },
  description: "Veja a prospecção da FORGE encontrando negócios sem site no mapa, e o site que a IA monta para eles.",
  robots: { index: false, follow: true },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const CHANCES: DemoChance[] = ["alta", "media", "baixa"];
const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Sao_Paulo" }) : null;

function facts(s: DemoSnapshot) {
  const good = s.points.filter((p) => p[2] === "alta").length;
  return [
    { k: "Sem site", v: s.no_site, hint: "oportunidade direta" },
    { k: "Com WhatsApp", v: s.whatsapp, hint: "contato na hora" },
    { k: "Boa chance", v: good, hint: "sem site e com WhatsApp" },
    { k: "Raio da busca", v: km(s.radius), hint: "a partir do centro" },
  ];
}

function Seal({ sample, small }: { sample?: boolean; small?: boolean }) {
  return (
    <p className={cn("pointer-events-none absolute bottom-3 left-3 z-[500] rounded-full border border-white/15 bg-void/85 text-ink-200 backdrop-blur", small ? "px-2.5 py-1 text-[0.625rem]" : "px-3 py-1.5 text-[0.6875rem]")}>
      {sample ? "Exemplo ilustrativo · pontos fictícios" : "Demonstração · empresas sem identificação"}
    </p>
  );
}

function Legend({ className }: { className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-x-4 gap-y-1.5 text-[0.75rem] text-ink-300", className)}>
      {CHANCES.map((c) => (
        <li key={c} className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2.5 rounded-full ring-1 ring-black/60" style={{ background: CHANCE_COLOR[c] }} />
          {CHANCE_TEXT[c]}
        </li>
      ))}
    </ul>
  );
}

export default async function DemoPage({ searchParams }: Props) {
  const q = await searchParams;
  const recording = q.modo === "gravacao";
  const vertical = q.formato === "vertical";
  const s = await getDemoSnapshot();
  const category = categoryOf(s.what);
  const niche = category?.label ?? "Negócios locais";
  const site = showcaseSites.find((x) => x.niche === category?.id) ?? heroSite;
  const mapKey = process.env.TOMTOM_MAP_KEY?.trim() || null;
  const label = `Mapa parado com o círculo da busca de ${niche.toLowerCase()} (raio de ${km(s.radius)}) e ${s.total} empresas marcadas por chance de venda.`;
  const searched = s.sample ? null : when(s.searched_at);

  const map = (
    <DemoStage mapKey={mapKey} center={s.center} radius={s.radius} points={s.points} label={label} />
  );
  const tag = (
    <p className="pointer-events-none absolute top-3 left-3 z-[500] flex items-center gap-2 rounded-full border border-signal/35 bg-void/85 px-3 py-1.5 text-[0.75rem] text-ink-100 backdrop-blur">
      <span aria-hidden="true" className="size-1.5 rounded-full bg-signal shadow-[0_0_10px_2px_rgb(45_255_133/0.7)]" />
      Prospecção · {niche} · raio de {km(s.radius)}
    </p>
  );

  // ── formato vertical (9:16) para Reels, TikTok e stories ──
  if (vertical) {
    return (
      <main className="grid min-h-svh place-items-center bg-black">
        <div className="flex h-svh w-[min(100vw,56.25svh)] flex-col gap-3 overflow-hidden bg-void p-3">
          <div className="flex items-center justify-between gap-3 px-1 pt-1">
            <Logo />
            <span className="rounded-full border border-white/12 px-2.5 py-1 text-[0.6875rem] text-ink-300">Demonstração</span>
          </div>
          <div className="px-1">
            <p className="font-headline text-[1.75rem] leading-none text-ink-50">{s.total} empresas encontradas</p>
            <p className="mt-1.5 text-[0.8125rem] text-ink-300">
              {niche} · raio de {km(s.radius)} · {s.no_site} sem site
            </p>
          </div>
          <div className="relative min-h-0 flex-1 overflow-hidden rounded-[22px] border border-white/10">
            {map}
            <Seal sample={s.sample} small />
          </div>
          <Legend className="justify-center" />
          <div className="relative h-[28%] shrink-0 overflow-hidden rounded-[18px] border border-white/10">
            <AutoScrollSite auto fill time={18}>
              <SiteView doc={site.doc} imageBase={SHOWCASE_IMAGES} preview />
            </AutoScrollSite>
            <p className="pointer-events-none absolute top-2 left-2 rounded-full bg-void/85 px-2.5 py-1 text-[0.625rem] text-ink-100">Site montado pela IA da FORGE</p>
          </div>
          {!recording && (
            <Link href={routes.getStarted} className={buttonClass("primary", "md", "w-full justify-center")}>
              Criar minha conta
            </Link>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-svh bg-void">
      <div className="mx-auto max-w-[1380px] px-4 py-4 sm:px-6 lg:py-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="rounded-full border border-white/12 px-2.5 py-1 text-[0.75rem] text-ink-300">Demonstração</span>
          </div>
          {!recording && (
            <div className="flex flex-wrap items-center gap-2">
              <Link href={routes.plans} className={buttonClass("secondary", "sm")}>
                Ver planos
              </Link>
              <Link href={routes.getStarted} className={buttonClass("primary", "sm")}>
                Criar minha conta
              </Link>
            </div>
          )}
        </header>

        <section aria-labelledby="demo-titulo" className="mt-5 grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-5">
          <div className="card-glass relative h-[24rem] min-w-0 overflow-hidden rounded-[28px] sm:h-[30rem] lg:h-[min(46rem,calc(100svh-7.5rem))] lg:min-h-[32rem]">
            {map}
            {tag}
            <Seal sample={s.sample} />
          </div>

          <aside className="card-3d grid min-w-0 content-start gap-5 rounded-[24px] p-5 md:p-6">
            <div>
              <p className="eyebrow text-signal-bright">{s.sample ? "Exemplo ilustrativo" : "Busca real feita na FORGE"}</p>
              <h1 id="demo-titulo" className="font-headline mt-3 text-[2.25rem] leading-[1.02] text-ink-50">
                {s.total} empresas encontradas
              </h1>
              <p className="mt-2.5 text-[0.875rem] leading-relaxed text-ink-300">
                {s.sample
                  ? `Assim a prospecção mostra os negócios de ${niche.toLowerCase()} em volta de um ponto.`
                  : `${niche} num raio de ${km(s.radius)}${searched ? `, busca de ${searched}` : ""}.`}{" "}
                Nesta demonstração, nome, telefone e endereço ficam escondidos.
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-2.5">
              {facts(s).map((f) => (
                <div key={f.k} className="well-3d min-w-0 rounded-2xl px-3.5 py-3">
                  <dt className="truncate text-[0.75rem] text-ink-400">{f.k}</dt>
                  <dd className="font-headline mt-1 text-[1.5rem] leading-none text-ink-50 tabular-nums">{f.v}</dd>
                  <dd className="mt-1 truncate text-[0.6875rem] text-ink-500">{f.hint}</dd>
                </div>
              ))}
            </dl>
            <Legend />
            {!recording && (
              <div className="grid gap-2">
                <Link href={routes.getStarted} className={buttonClass("primary", "lg", "w-full justify-center")}>
                  Quero prospectar assim
                </Link>
                <p className="text-center text-[0.75rem] text-ink-400">Na sua conta, a busca é na sua cidade, com nome, WhatsApp e endereço.</p>
              </div>
            )}
          </aside>
        </section>

        <section aria-labelledby="demo-site" className="mt-8 grid min-w-0 items-center gap-6 lg:mt-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-10">
          <div className="min-w-0">
            <p className="eyebrow text-signal-bright">Depois da busca</p>
            <h2 id="demo-site" className="font-headline mt-3 text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.05] text-ink-50">
              Escolheu a empresa? A IA monta o site.
            </h2>
            <ol className="mt-5 grid gap-3 text-[0.9375rem] text-ink-200">
              {[
                "Toque na empresa no mapa: os dados dela vão para o criador de sites.",
                "A IA escreve os textos, escolhe as fotos e o visual do nicho.",
                "Você ajusta no editor e publica com um link para mandar no WhatsApp.",
              ].map((t, i) => (
                <li key={t} className="flex gap-3">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-signal/15 font-mono text-[0.75rem] text-signal ring-1 ring-signal/40">{i + 1}</span>
                  <span className="pt-0.5 leading-relaxed">{t}</span>
                </li>
              ))}
            </ol>
          </div>
          <figure className="card-glass relative min-w-0 overflow-hidden rounded-[24px] p-2">
            <AutoScrollSite auto time={24} className="aspect-[16/10] overflow-hidden rounded-[18px]">
              <SiteView doc={site.doc} imageBase={SHOWCASE_IMAGES} preview />
            </AutoScrollSite>
            <figcaption className="px-2 pt-2.5 pb-1 text-[0.75rem] text-ink-400">Exemplo: {site.label}, montado pelo criador de sites da FORGE.</figcaption>
          </figure>
        </section>

        <p className="mt-10 pb-4 text-center text-[0.75rem] leading-relaxed text-ink-500">
          {s.sample
            ? "Exemplo ilustrativo com pontos fictícios."
            : "Busca real da plataforma. As posições são aproximadas e nenhum dado das empresas (nome, telefone, endereço) aparece nesta página."}
        </p>
      </div>
    </main>
  );
}
