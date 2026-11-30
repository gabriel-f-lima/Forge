import Link from "next/link";
import { getSession } from "@/auth";
import { MatrixGlyph } from "@/components/matrix/MatrixGlyph";
import { Button } from "@/components/ui/Button";
import { getArea } from "@/config/areas";
import { routes } from "@/config/site";
import { plans } from "@/data/plans";
import { AffiliateBanner } from "@/features/affiliates/AffiliateBanner";
import { brl } from "@/features/affiliates/config";
import { getSitesOverview } from "@/features/sites/overview/data";
import { SiteCard } from "@/features/sites/overview/SiteCard";
import { imageBase } from "@/features/sites/server";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils/cn";
import { pad } from "@/lib/utils/format";
import type { AreaId } from "@/types/forge";

const shortcuts: AreaId[] = ["prospeccao", "projetos", "biblioteca", "stack-builder", "agente", "ferramentas"];

function Stat({ label, value, max, hint, href }: { label: string; value: string | number; max?: number; hint?: string; href?: { label: string; to: string } }) {
  const n = typeof value === "number" ? value : 0;
  const pct = max ? Math.min(100, Math.round((n / max) * 100)) : null;
  return (
    <div className="flex flex-col gap-3 bg-ink-950 p-5">
      <p className="label-sys text-[0.5625rem] text-ink-500">{label}</p>
      <p className="font-display text-3xl text-ink-50">
        {value}
        {max !== undefined && <span className="text-lg text-ink-500"> / {max}</span>}
      </p>
      {pct !== null && (
        <span aria-hidden="true" className="block h-1 bg-ink-800">
          <span className={cn("block h-full", pct >= 100 ? "bg-warn" : "bg-signal")} style={{ width: `${pct}%` }} />
        </span>
      )}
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

/** Painel: uso da conta, sites recentes e próximos passos (tudo com dados reais). */
export async function Dashboard() {
  const session = await getSession();
  if (!session) return null;
  const supabase = await createClient();
  const [overview, usage, affiliate] = await Promise.all([
    getSitesOverview(),
    supabase?.rpc("prospect_usage_status").then((r) => r.data as { used: number; quota: number } | null),
    supabase?.rpc("affiliate_dashboard").then((r) => r.data as { code: string; summary: { due_cents: number; period: string; rate: number } } | null),
  ]);
  const plan = plans.find((p) => p.id === session.plan);
  const rows = overview?.rows ?? [];
  const l = overview?.limits;
  const first = session.user.name.split(" ")[0];
  const hello = first.charAt(0).toLocaleUpperCase("pt-BR") + first.slice(1);
  const steps = [
    { done: !!plan || session.isAdmin, label: "Escolher um plano", text: "Builder ou Forge liberam a prospecção e o criador de sites.", href: routes.plans, cta: "Ver planos" },
    { done: (usage?.used ?? 0) > 0, label: "Encontrar um cliente na prospecção", text: "Busque negócios da sua cidade e filtre quem ainda não tem site.", href: routes.prospect, cta: "Prospectar" },
    { done: rows.length > 0, label: "Criar um site com IA", text: "Em “Começar a produzir”, a IA monta o site em cerca de 1 minuto.", href: routes.projects, cta: "Criar site" },
    { done: rows.some((r) => r.confirmed), label: "Confirmar os dados com o dono", text: "Ligue ou visite: telefone, endereço, horário e preços.", href: routes.projects, cta: "Abrir projetos" },
    { done: rows.some((r) => r.live), label: "Pôr o primeiro site no ar", text: "Publique na FORGE ou baixe para a Vercel ou a Cloudflare.", href: routes.projects, cta: "Publicar" },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);
  const base = imageBase();

  return (
    <div className="mt-10 grid gap-8 md:mt-12">
      <section aria-labelledby="ola" className="flex flex-col gap-5 border border-ink-700 bg-ink-950 p-5 md:flex-row md:items-center md:justify-between md:p-6">
        <div>
          <h2 id="ola" className="font-display text-2xl text-ink-50 md:text-3xl">
            Olá, {hello}.
          </h2>
          <p className="mt-2 text-[0.9375rem] text-ink-300">
            {session.isAdmin ? "Administrador · acesso total." : plan ? `Plano ${plan.name} · IA ${plan.ai}.` : "Você ainda não tem um plano."}{" "}
            {next ? `Próximo passo: ${next.label.toLowerCase()}.` : "Tudo em dia: bora fechar o próximo cliente."}
          </p>
        </div>
        {next ? (
          <Button href={next.href} arrow className="shrink-0">
            {next.cta}
          </Button>
        ) : (
          <Button href={routes.prospect} arrow className="shrink-0">
            Prospectar
          </Button>
        )}
      </section>

      <section aria-label="Uso da conta" className="grid grid-cols-2 gap-px border border-ink-700 bg-ink-700 lg:grid-cols-4">
        <Stat label="Prospecção este mês" value={usage?.used ?? 0} max={usage?.quota ?? 0} hint="requisições" href={{ label: "prospectar", to: routes.prospect }} />
        <Stat label="Sites criados hoje" value={l?.sitesToday ?? 0} max={l?.sitesPerDay ?? 0} hint={`${rows.length} na conta`} />
        <Stat label="Sites no ar" value={l?.publishedTotal ?? 0} max={l?.maxPublished ?? 0} href={{ label: l?.maxPublished ? "mais vagas" : "ver hospedagem", to: `${routes.plans}#hospedagem` }} />
        {affiliate ? (
          <Stat label={`Afiliado · ${affiliate.summary.rate}%`} value={brl(Math.max(0, affiliate.summary.due_cents))} hint="próximo repasse" href={{ label: "painel", to: routes.affiliatePanel }} />
        ) : (
          <div className="flex flex-col justify-between gap-3 bg-ink-950 p-5">
            <p className="label-sys text-[0.5625rem] text-ink-500">Programa de afiliados</p>
            <p className="text-[0.9375rem] leading-snug text-ink-100">Ganhe até 50% de todo lucro gerado pelo seu link.</p>
            <Link href={routes.affiliates} className="text-[0.75rem] text-signal underline underline-offset-2">
              Conhecer
            </Link>
          </div>
        )}
      </section>

      {(plan || session.isAdmin) && (
        <section aria-labelledby="agente-rapido" className="border border-ink-700 bg-ink-950 p-5 md:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="agente-rapido" className="label-sys text-ink-400">
              Pergunte ao Agente FORGE
            </h2>
            <Link href="/agente" className="text-[0.8125rem] text-signal underline underline-offset-2">
              Ver conversas
            </Link>
          </div>
          {/* só abre o Agente com a pergunta na caixa; a pessoa envia de lá */}
          <form action="/agente" method="get" className="mt-3 flex flex-col gap-2 sm:flex-row">
            <label className="sr-only" htmlFor="painel-pergunta">
              Pergunta para o Agente FORGE
            </label>
            <input
              id="painel-pergunta"
              name="pergunta"
              required
              maxLength={2000}
              autoComplete="off"
              placeholder="Ex.: monte uma proposta de site para uma pizzaria do bairro"
              className="h-11 min-w-0 flex-1 border border-ink-700 bg-void px-3 text-[0.9375rem] text-ink-50 outline-none transition-colors placeholder:text-ink-600 focus:border-signal"
            />
            <button type="submit" className="h-11 shrink-0 bg-signal px-5 text-[0.8125rem] font-semibold text-void transition-colors hover:bg-signal-bright">
              Perguntar
            </button>
          </form>
        </section>
      )}

      {!affiliate && <AffiliateBanner variant="compact" />}

      <div className="grid gap-8 lg:grid-cols-12">
        <section aria-labelledby="recentes" className="lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="recentes" className="label-sys text-ink-400">
              Continue de onde parou
            </h2>
            {rows.length > 0 && (
              <Link href={routes.projects} className="text-[0.8125rem] text-signal underline underline-offset-2">
                Ver todos ({rows.length})
              </Link>
            )}
          </div>
          {rows.length === 0 ? (
            <div className="border border-dashed border-ink-700 p-8 text-center">
              <p className="font-display text-xl text-ink-100">Nenhum site ainda.</p>
              <p className="mx-auto mt-2 max-w-sm text-[0.875rem] text-ink-400">Comece pela prospecção: escolha um negócio sem site e a IA monta a primeira versão.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Button href={routes.prospect} size="sm" arrow>
                  Prospectar
                </Button>
                <Button href={routes.projects} size="sm" variant="secondary">
                  Criar site
                </Button>
              </div>
            </div>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {rows.slice(0, 4).map((s) => (
                <li key={s.id}>
                  <SiteCard site={s} imageBase={base} compact />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="passos" className="lg:col-span-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="passos" className="label-sys text-ink-400">
              Próximos passos
            </h2>
            <span className="font-mono text-[0.75rem] text-ink-500">
              {doneCount}/{steps.length}
            </span>
          </div>
          <ol className="border border-ink-700 bg-ink-950">
            {steps.map((s, i) => (
              <li key={s.label} className="flex gap-4 border-b border-ink-800 p-4 last:border-b-0">
                <span
                  className={cn(
                    "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border text-[0.6875rem]",
                    s.done ? "border-signal bg-signal text-void" : s === next ? "border-signal text-signal" : "border-ink-600 text-ink-500",
                  )}
                >
                  {s.done ? "✓" : i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={cn("text-[0.9375rem]", s.done ? "text-ink-400 line-through decoration-ink-600" : "text-ink-50")}>{s.label}</p>
                  {!s.done && <p className="mt-1 text-[0.8125rem] leading-relaxed text-ink-400">{s.text}</p>}
                </div>
                {!s.done && s === next && (
                  <Link href={s.href} className="self-center text-[0.8125rem] whitespace-nowrap text-signal underline underline-offset-2">
                    {s.cta}
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section aria-labelledby="atalhos">
        <h2 id="atalhos" className="label-sys mb-4 text-ink-400">
          Atalhos
        </h2>
        <ul className="grid grid-cols-2 gap-px border border-ink-700 bg-ink-700 sm:grid-cols-3 lg:grid-cols-6">
          {shortcuts.map((id) => {
            const a = getArea(id);
            return (
              <li key={id} className="bg-void">
                <Link href={a.href} className="group flex h-full flex-col justify-between gap-6 p-4 transition-colors hover:bg-ink-950">
                  <span className="flex items-start justify-between">
                    <MatrixGlyph glyph={a.glyph} cell={4} gap={1} hover />
                    <span className="font-mono text-[0.625rem] text-ink-500">{pad(a.index)}</span>
                  </span>
                  <span className="text-[0.875rem] text-ink-100 transition-colors group-hover:text-signal">{a.title}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
