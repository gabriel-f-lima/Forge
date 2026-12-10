import Link from "next/link";
import { getSession } from "@/auth";
import { AreaIcon, type AreaIconName } from "@/components/ui/AreaIcon";
import { Button, buttonClass } from "@/components/ui/Button";
import { LogoMark } from "@/components/ui/Logo";
import { SlideArrow } from "@/components/ui/PixelArrow";
import { getArea } from "@/config/areas";
import { routes } from "@/config/site";
import { findPlan } from "@/data/plans";
import { prospectLimits } from "@/features/prospect/config";
import { brl, TIERS } from "@/features/affiliates/config";
import { agentHref } from "@/features/agent/link";
import { getSitesOverview } from "@/features/sites/overview/data";
import { SiteCard } from "@/features/sites/overview/SiteCard";
import { imageBase } from "@/features/sites/server";
import { createClient } from "@/lib/supabase/server";
import { LIST, ROW } from "@/components/ui/ListRow";
import { cn } from "@/lib/utils/cn";
import type { AreaId } from "@/types/forge";
import type { PayOverview, PaySummary } from "@/features/payments/types";
import type { CrmBoard } from "@/features/crm/types";
import { addDays, monthLabel, todaySp } from "@/features/payments/format";
import { BOARD_STAGES, stageInfo } from "@/features/crm/format";
import { FunnelBars, SalesTrend, type StageBar, type TrendPoint, type TrendSeries } from "./DashboardCharts";
import type { CrmSummary } from "@/features/crm/types";
import { dueText } from "@/features/crm/format";
import { StatCard, type Tint } from "./ui";
import { EmptyState } from "@/components/ui/EmptyState";

const SHORTCUTS: { id: AreaId; text: string; tint: Tint }[] = [
  { id: "prospeccao", text: "Ache negócios sem site perto de você", tint: "tint-green" },
  { id: "projetos", text: "Crie, edite e publique sites", tint: "tint-green" },
  { id: "agente", text: "Propostas, preço e mensagens", tint: "tint-green" },
  { id: "biblioteca", text: "Guias práticos com código", tint: "tint-mint" },
  { id: "stack-builder", text: "A stack e o custo do projeto", tint: "tint-mint" },
  { id: "ferramentas", text: "O que usar em cada projeto", tint: "tint-green" },
];

/** Uma linha de número na placa do topo. */
interface Metric {
  label: string;
  value: string | number;
  of?: number;
  money?: boolean;
  alert?: string;
}

const PROMPTS = [
  "Monte uma proposta de site para uma pizzaria do bairro",
  "Quanto cobrar por um site com hospedagem mensal?",
  "Escreva a primeira mensagem para um salão de beleza",
];

/** Saudação pela hora de Brasília (a página é renderizada no servidor). */
function greeting(now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hourCycle: "h23", timeZone: "America/Sao_Paulo" }).format(now));
  const day = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Sao_Paulo" }).format(now);
  return { word: hour < 5 ? "Boa noite" : hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite", day: day.charAt(0).toLocaleUpperCase("pt-BR") + day.slice(1) };
}

/** Painel: saudação, Agente, uso da conta, sites recentes e próximos passos (tudo com dados reais). */
export async function Dashboard() {
  const session = await getSession();
  if (!session) return null;
  const supabase = await createClient();
  const [overview, usage, affiliate, sales, funnel] = await Promise.all([
    getSitesOverview(),
    supabase?.rpc("prospect_usage_status").then((r) => r.data as { used: number; quota: number } | null),
    supabase?.rpc("affiliate_dashboard").then((r) => r.data as { code: string; summary: { due_cents: number; period: string; rate: number } } | null),
    supabase?.rpc("pay_summary").then((r) => (r.error ? null : (r.data as PaySummary | null))),
    supabase?.rpc("crm_summary").then((r) => (r.error ? null : (r.data as CrmSummary | null))),
  ]);
  // gráficos: as vendas por dia/mês (Asaas conectado) e os clientes por etapa (funil)
  const [pay, board] = await Promise.all([
    sales?.connected ? supabase?.rpc("pay_overview").then((r) => (r.error ? null : (r.data as PayOverview | null))) : null,
    funnel ? supabase?.rpc("crm_board").then((r) => (r.error ? null : (r.data as CrmBoard | null))) : null,
  ]);
  const trend = pay ? salesSeries(pay) : null;
  const stageBars = board ? funnelStages(board) : null;
  const lost = board?.leads.filter((x) => !x.archived && x.stage === "perdido").length ?? 0;
  const plan = findPlan(session.plan);
  // plano só de prospecção: o Painel fala de prospecção e convida para os planos com IA
  const prospectOnly = !session.isAdmin && Boolean(plan?.prospectOnly);
  const rows = overview?.rows ?? [];
  const l = overview?.limits;
  const first = session.user.name.split(" ")[0];
  const hello = first.charAt(0).toLocaleUpperCase("pt-BR") + first.slice(1);
  const { word, day } = greeting();
  const steps = prospectOnly
    ? [
        { done: true, label: "Escolher um plano", text: "", href: routes.plans, cta: "Ver planos" },
        { done: (usage?.used ?? 0) > 0, label: "Encontrar um cliente na prospecção", text: "Busque negócios da sua cidade e filtre quem ainda não tem site.", href: routes.prospect, cta: "Prospectar" },
        { done: false, label: "Chamar no WhatsApp", text: "Abra a empresa na lista e toque em “Enviar no WhatsApp”: a mensagem já vai pronta.", href: routes.prospect, cta: "Abrir a lista" },
        { done: rows.length > 0, label: "Criar o site do cliente com IA", text: "Nos planos Explorer, Builder e Forge, a IA monta o site em cerca de 1 minuto.", href: routes.plans, cta: "Ver planos com IA" },
      ]
    : [
    { done: !!plan || session.isAdmin, label: "Escolher um plano", text: "Explorer, Builder ou Forge liberam a prospecção e o criador de sites.", href: routes.plans, cta: "Ver planos" },
    { done: (usage?.used ?? 0) > 0, label: "Encontrar um cliente na prospecção", text: "Busque negócios da sua cidade e filtre quem ainda não tem site.", href: routes.prospect, cta: "Prospectar" },
    { done: rows.length > 0, label: "Criar um site com IA", text: "Em “Começar a produzir”, a IA monta o site em cerca de 1 minuto.", href: routes.projects, cta: "Criar site" },
    { done: rows.some((r) => r.confirmed), label: "Confirmar os dados com o dono", text: "Ligue ou visite: telefone, endereço, horário e preços.", href: routes.projects, cta: "Abrir projetos" },
    { done: rows.some((r) => r.live), label: "Pôr o primeiro site no ar", text: "Publique na FORGE ou baixe para a Vercel ou a Cloudflare.", href: routes.projects, cta: "Publicar" },
      ];
  const doneCount = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);
  const base = imageBase();
  const canAsk = (!!plan && !prospectOnly) || session.isAdmin;
  const toConfirm = rows.filter((r) => !r.confirmed).length;
  const top = TIERS[TIERS.length - 1].rate;

  // Placa do topo: o dinheiro (recebido pelo Asaas ou previsto no funil) e dois números de apoio.
  const t = sales?.connected ? sales.totals : null;
  const big: Metric & { sub: React.ReactNode; link?: { href: string; label: string } } = t
    ? {
        label: "Recebido este mês",
        value: brl(t.received_month),
        money: true,
        sub: (
          <>
            A receber <strong data-money className="font-medium text-ink-100">{brl(t.pending)}</strong>
            {t.overdue > 0 && (
              <>
                {" "}
                · <strong data-money className="font-medium text-[#ff8f8f]">{brl(t.overdue)}</strong> vencido
              </>
            )}
            {t.mrr > 0 && (
              <>
                {" "}
                · <strong data-money className="font-medium text-ink-100">{brl(t.mrr)}</strong>/mês em assinaturas
              </>
            )}
          </>
        ),
        link: { href: getArea("cobrancas").href, label: "Abrir cobranças" },
      }
    : funnel
      ? {
          label: "Previsto no funil",
          value: brl(funnel.open_cents),
          money: true,
          sub: `${funnel.open_count} ${funnel.open_count === 1 ? "cliente" : "clientes"} em andamento · ${funnel.closed_month} ${funnel.closed_month === 1 ? "fechado" : "fechados"} este mês`,
          link: { href: getArea("funil").href, label: "Abrir o funil" },
        }
      : prospectOnly
        ? {
            label: "Requisições restantes no mês",
            value: Math.max(0, (usage?.quota ?? 0) - (usage?.used ?? 0)),
            sub: `${usage?.used ?? 0} de ${usage?.quota ?? 0} usadas · a cota volta no dia 1`,
            link: { href: routes.prospect, label: "Prospectar" },
          }
        : { label: "Sites na conta", value: rows.length, sub: l?.sitesPerDay ? `${l.sitesToday} de ${l.sitesPerDay} criados hoje` : "Crie sites com um plano Explorer, Builder ou Forge." };
  const metrics: Metric[] = prospectOnly
    ? [
        { label: "Prospecção no mês", value: usage?.used ?? 0, of: usage?.quota ?? 0 },
        { label: "Raio da busca", value: `${Math.round((prospectLimits(session.access, session.plan)?.radius ?? 0) / 1000)} km` },
      ]
    : [
    { label: "Sites no ar", value: l?.publishedTotal ?? 0, of: l?.maxPublished ?? 0 },
    funnel
      ? { label: "Tarefas até amanhã", value: funnel.tasks.length, alert: funnel.late > 0 ? `${funnel.late} atrasada${funnel.late === 1 ? "" : "s"}` : undefined }
      : { label: "Prospecção no mês", value: usage?.used ?? 0, of: usage?.quota ?? 0 },
  ];
  const actions: { href: string; label: string; icon: AreaIconName }[] = prospectOnly
    ? [
        { href: routes.prospect, label: "Prospectar", icon: "prospeccao" },
        { href: routes.plans, label: "Planos com IA", icon: "planos" },
        { href: routes.affiliates, label: "Afiliados", icon: "afiliados" },
      ]
    : canAsk
    ? [
        { href: routes.prospect, label: "Prospectar", icon: "prospeccao" },
        { href: `${routes.projects}#novo-site`, label: "Novo site", icon: "novo" },
        ...(funnel ? [{ href: `${getArea("funil").href}?novo=1`, label: "Novo cliente", icon: "funil" as const }] : []),
        ...(sales ? [{ href: `${getArea("cobrancas").href}?nova=1`, label: "Cobrar", icon: "cobrancas" as const }] : []),
      ]
    : [
        { href: routes.plans, label: "Ver planos", icon: "planos" },
        { href: getArea("biblioteca").href, label: "Biblioteca", icon: "biblioteca" },
        { href: routes.affiliates, label: "Afiliados", icon: "afiliados" },
        { href: getArea("ferramentas").href, label: "Ferramentas", icon: "ferramentas" },
      ];

  return (
    <div className="grid grid-cols-1 gap-6 md:gap-8">
      {/* topo: saudação, placa com os números e ações rápidas (verde em camadas, com relevo) */}
      <section aria-labelledby="painel-ola" className="panel-forge grain rounded-[30px] p-4 sm:p-6 md:p-8">
        <div aria-hidden="true" className="pixel-dots pointer-events-none absolute inset-0 -z-10 opacity-50 [mask-image:radial-gradient(60%_90%_at_100%_0%,#000,transparent)]" />
        <div aria-hidden="true" className="pointer-events-none absolute -top-32 -right-20 -z-10 size-96 rounded-full bg-signal/25 blur-[110px]" />
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:gap-x-10">
          <div className="min-w-0 px-1 pt-1">
            <p className="eyebrow inline-flex items-center gap-3 text-signal-bright">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-signal shadow-[0_0_14px_2px_rgb(45_255_133/0.8)]" />
              {day}
            </p>
            <h1 id="painel-ola" className="font-headline mt-4 text-[clamp(2.2rem,4.4vw,3.4rem)] text-white [text-shadow:0_2px_0_rgb(0_0_0/0.25)]">
              {hello ? `${word}, ${hello}.` : `${word}!`}
            </h1>
            <p className="mt-3 max-w-xl text-[1rem] leading-relaxed text-[#cdeedb]">
              {session.isAdmin ? "Administrador · acesso total." : plan ? (prospectOnly ? `Plano ${plan.name} · só prospecção.` : `Plano ${plan.name} · IA ${plan.ai}.`) : "Você ainda não tem um plano."}{" "}
              {next ? (
                <>
                  Próximo passo:{" "}
                  <Link href={next.href} className="font-medium text-white underline decoration-white/40 underline-offset-2 hover:decoration-white">
                    {next.label.toLowerCase()}
                  </Link>
                  .
                </>
              ) : (
                "Tudo em dia: bora fechar o próximo cliente."
              )}
            </p>
            {!hello && (
              <Link href="/configuracoes/perfil" className="mt-2 inline-block text-[0.875rem] text-signal-bright underline decoration-signal-bright/40 underline-offset-2 hover:decoration-signal-bright">
                Como você quer ser chamado? Escolher meu nome
              </Link>
            )}
          </div>

          <div className="plate-3d rounded-[24px] p-5 md:p-6 xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:self-center">
            <div aria-hidden="true" className="pixel-dots pointer-events-none absolute inset-0 -z-10 opacity-40 [mask-image:linear-gradient(200deg,#000,transparent_50%)]" />
            <div className="flex items-center justify-between gap-3">
              <span className="tile-3d tint-green size-10 rounded-xl">
                <LogoMark size={17} />
              </span>
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[0.75rem] text-ink-200 shadow-[inset_0_1px_0_rgb(255_255_255/0.08)]">
                {session.isAdmin ? "Admin" : plan ? `Plano ${plan.name}` : "Sem plano"}
              </span>
            </div>
            <p className="mt-6 text-[0.8125rem] text-ink-300">{big.label}</p>
            <p className="font-headline mt-1 text-[2.5rem] leading-none text-white sm:text-[2.875rem]">
              <span data-money={big.money ? "" : undefined}>{big.value}</span>
            </p>
            <p className="mt-2.5 text-[0.8125rem] leading-relaxed text-ink-400">{big.sub}</p>
            {big.link && (
              <Link href={big.link.href} className="mt-2 inline-flex items-center gap-2 text-[0.8125rem] text-signal">
                {big.link.label} <SlideArrow />
              </Link>
            )}
            <dl className="mt-5 grid grid-cols-2 border-t border-white/[0.07] pt-4">
              {metrics.map((m, i) => (
                <div key={m.label} className={cn("min-w-0", i > 0 && "border-l border-white/[0.07] pl-4")}>
                  <dt className="truncate text-[0.75rem] text-ink-400">{m.label}</dt>
                  <dd className="mt-1 flex flex-wrap items-baseline gap-x-2 text-[1.25rem] font-semibold text-ink-50">
                    <span>
                      {m.value}
                      {m.of !== undefined && <span className="text-[0.875rem] font-normal text-ink-400"> / {m.of}</span>}
                    </span>
                    {m.alert && <span className="text-[0.6875rem] font-medium text-[#ff8f8f]">{m.alert}</span>}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* 4 lado a lado só quando cabem com folga (mede a coluna, não a tela); senão 2 × 2 */}
          <div className="@container min-w-0 xl:col-start-1 xl:row-start-2 xl:self-end">
          <nav aria-label="Ações rápidas" className="grid grid-cols-2 gap-3 @min-[42rem]:grid-cols-4">
            {actions.map((a, i) => (
              <Link
                key={a.label}
                href={a.href}
                className={buttonClass(
                  i === 0 ? "primary" : "secondary",
                  "lg",
                  "h-14 min-w-0 gap-2.5 px-4 text-[0.875rem] whitespace-nowrap [--cut:12px]",
                )}
              >
                <AreaIcon name={a.icon} size={19} />
                <span>{a.label}</span>
              </Link>
            ))}
          </nav>
          </div>
        </div>
      </section>

      {/* Agente: só abre o Agente com a pergunta na caixa; a pessoa envia de lá */}
      {canAsk && (
        <section aria-labelledby="agente-rapido" className="card-3d tint-green relative overflow-hidden rounded-[28px] p-5 md:p-7">
          <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-signal/12 blur-[90px]" />
          <div className="relative flex flex-wrap items-center justify-between gap-3">
            <h2 id="agente-rapido" className="flex items-center gap-2.5 text-[0.9375rem] font-medium text-ink-50">
              <span className="tile-3d size-9 rounded-xl">
                <AreaIcon name="agente" size={17} />
              </span>
              Pergunte ao Agente FORGE
            </h2>
            <Link href="/agente" className="text-[0.8125rem] text-ink-300 transition-colors hover:text-signal">
              Ver conversas
            </Link>
          </div>
          <form action="/agente" method="get" className="relative mt-4 flex items-center gap-2 rounded-2xl border border-white/10 bg-black/50 p-1.5 pl-5 shadow-[inset_0_2px_6px_rgb(0_0_0/0.6),0_1px_0_rgb(255_255_255/0.05)] transition-colors focus-within:border-signal/60">
            <label className="sr-only" htmlFor="painel-pergunta">
              Pergunta para o Agente FORGE
            </label>
            <input
              id="painel-pergunta"
              name="pergunta"
              required
              maxLength={2000}
              autoComplete="off"
              placeholder="Ex.: proposta de site para uma pizzaria"
              className="h-11 min-w-0 flex-1 bg-transparent text-[0.9375rem] text-ink-50 outline-none placeholder:text-ink-500"
            />
            <button
              type="submit"
              className="btn-forge h-11 shrink-0 gap-2.5 px-5 text-[0.875rem] [--cut:8px]"
            >
              Perguntar
              <SlideArrow />
            </button>
          </form>
          <ul className="relative mt-3 flex flex-wrap gap-2">
            {PROMPTS.map((q) => (
              <li key={q}>
                <Link href={agentHref(q)} className="inline-flex min-h-8 items-center rounded-xl border border-white/10 bg-[linear-gradient(180deg,rgb(255_255_255/0.07),rgb(255_255_255/0.02))] px-3.5 py-1.5 text-[0.8125rem] leading-snug text-ink-200 shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_2px_0_rgb(0_0_0/0.5)] transition-colors hover:border-signal/50 hover:text-ink-50">
                  {q}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* gráficos: vendas no período (ou o convite para conectar o Asaas) e o funil (etapas e tarefas) */}
      {(sales || funnel) && (
        <div className="grid gap-6 md:gap-8 lg:grid-cols-12">
          {sales && (
            <section aria-labelledby="painel-vendas" className={cn("card-3d flex min-w-0 flex-col rounded-[24px] p-5 md:p-6", funnel ? "lg:col-span-7" : "lg:col-span-12")}>
              <div className="mb-5 flex items-center justify-between gap-3">
                <h2 id="painel-vendas" className="flex items-center gap-3 text-[1.0625rem] font-semibold tracking-tight text-ink-50">
                  <span className="tile-3d size-9 rounded-xl">
                    <AreaIcon name="cobrancas" size={17} />
                  </span>
                  Vendas
                </h2>
                {sales.connected && (
                  <Link href={getArea("cobrancas").href} className="text-[0.8125rem] text-ink-300 transition-colors hover:text-signal">
                    Abrir cobranças
                  </Link>
                )}
              </div>
              {trend ? (
                <SalesTrend series={trend} initial="30d" />
              ) : (
                <div className="grid gap-4 rounded-2xl bg-black/30 p-5 shadow-[inset_0_1px_3px_rgb(0_0_0/0.6),0_1px_0_rgb(255_255_255/0.04)] md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                  <div className="min-w-0">
                    <p className="text-[0.9375rem] font-semibold text-ink-50">Receba dos seus clientes pelo seu Asaas</p>
                    <p className="mt-1 text-[0.8125rem] leading-relaxed text-ink-300">
                      Pix ou cartão, cobrança única ou mensal (hospedagem). O dinheiro cai direto na sua conta e o gráfico do que entrou por dia e por mês aparece aqui.
                    </p>
                  </div>
                  <Button href={getArea("cobrancas").href} size="sm" arrow>
                    Conectar o Asaas
                  </Button>
                </div>
              )}
            </section>
          )}
          {funnel && <FunnelCard summary={funnel} stages={stageBars} lost={lost} className={sales ? "lg:col-span-5" : "lg:col-span-12"} wide={!sales} />}
        </div>
      )}

      {/* uso da conta */}
      <section aria-label="Uso da conta" className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        <StatCard
          icon="prospeccao"
          tint="tint-green"
          label="Prospecção este mês"
          value={usage?.used ?? 0}
          max={usage?.quota ?? 0}
          hint={usage?.quota ? `restam ${Math.max(0, usage.quota - usage.used)} requisições` : "requisições"}
          link={{ label: "prospectar", to: routes.prospect }}
        />
        {prospectOnly && rows.length === 0 ? (
          <Link href={routes.plans} className="card-3d tint-mint group relative col-span-2 flex min-w-0 flex-col gap-3 overflow-hidden rounded-[22px] p-4 sm:gap-4 sm:rounded-[24px] sm:p-5">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <span className="tile-3d size-8 shrink-0 rounded-xl sm:size-9">
                <AreaIcon name="projetos" size={16} />
              </span>
              <p className="text-[0.75rem] leading-snug text-ink-300 sm:text-[0.8125rem]">Site do cliente com IA</p>
            </div>
            <p className="text-[1.125rem] font-semibold leading-snug text-ink-50 sm:text-[1.25rem]">Achou o cliente? Mostre o site dele pronto.</p>
            <p className="mt-auto text-[0.75rem] leading-snug text-ink-300 sm:text-[0.8125rem]">
              Nos planos Explorer, Builder e Forge, a IA monta o site em cerca de 1 minuto. <span className="text-signal group-hover:underline">Ver planos</span>
            </p>
          </Link>
        ) : (
        <>
        <StatCard
          icon="projetos"
          tint="tint-mint"
          label="Sites na conta"
          value={rows.length}
          hint={[l?.sitesPerDay ? `${l.sitesToday} de ${l.sitesPerDay} criados hoje` : null, toConfirm ? `${toConfirm} para confirmar com o dono` : null].filter(Boolean).join(" · ") || undefined}
        />
        <StatCard
          icon="explorar"
          tint="tint-green"
          label="Sites no ar"
          value={l?.publishedTotal ?? 0}
          max={l?.maxPublished ?? 0}
          hint={l?.maxPublished ? `${Math.max(0, l.maxPublished - l.publishedTotal)} ${l.maxPublished - l.publishedTotal === 1 ? "vaga livre" : "vagas livres"}` : "nenhuma vaga de hospedagem"}
          link={{ label: l?.maxPublished ? "mais vagas" : "ver hospedagem", to: `${routes.plans}#hospedagem` }}
        />
        </>
        )}
        {affiliate ? (
          <StatCard icon="planos" tint="tint-mint" label={`Afiliado · ${affiliate.summary.rate}%`} value={brl(Math.max(0, affiliate.summary.due_cents))} money hint="próximo repasse" link={{ label: "abrir painel", to: routes.affiliatePanel }} />
        ) : (
          <Link href={routes.affiliates} className="card-3d tint-green group relative flex min-w-0 flex-col gap-3 overflow-hidden rounded-[22px] p-4 sm:gap-4 sm:rounded-[24px] sm:p-5">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <span className="tile-3d size-8 shrink-0 rounded-xl sm:size-9">
                <AreaIcon name="planos" size={16} />
              </span>
              <p className="text-[0.75rem] leading-snug text-ink-300 sm:text-[0.8125rem]">Programa de afiliados</p>
            </div>
            <p className="font-headline bg-[linear-gradient(180deg,#c8ffe0,#2dff85)] bg-clip-text text-[1.875rem] text-transparent sm:text-[2.5rem]">até {top}%</p>
            <p className="mt-auto text-[0.75rem] leading-snug text-ink-300 sm:text-[0.8125rem]">
              do lucro de cada mensalidade de quem assinar pelo seu link. <span className="text-signal group-hover:underline">Conhecer</span>
            </p>
          </Link>
        )}
      </section>

      <div className="grid gap-6 md:gap-8 lg:grid-cols-12">
        {/* sites recentes */}
        <section aria-labelledby="recentes" className="lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="recentes" className="text-[1.125rem] font-semibold tracking-tight text-ink-50">
              Continue de onde parou
            </h2>
            {rows.length > 0 && (
              <Link href={routes.projects} className="text-[0.8125rem] text-ink-300 transition-colors hover:text-signal">
                Ver todos ({rows.length})
              </Link>
            )}
          </div>
          {rows.length === 0 ? (
            <div className="card-3d relative overflow-hidden rounded-[24px] p-6 md:p-8">
              <EmptyState
                icon="projetos"
                title="Nenhum site ainda."
                action={
                  <div className="flex flex-wrap justify-center gap-2.5">
                    <Button href={routes.prospect} size="sm" arrow>
                      Prospectar
                    </Button>
                    <Button href={prospectOnly ? routes.plans : `${routes.projects}#novo-site`} size="sm" variant="secondary">
                      {prospectOnly ? "Ver planos com IA" : "Criar site"}
                    </Button>
                  </div>
                }
              >
                {prospectOnly
                  ? "Seu plano é só de prospecção. Para criar o site do cliente com IA, suba para o Explorer, o Builder ou o Forge."
                  : "Comece pela prospecção: escolha um negócio sem site e a IA monta a primeira versão."}
              </EmptyState>
            </div>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {/* número par de cartões (sem um sozinho na última linha); no celular, só os 2 mais recentes */}
              {rows.slice(0, rows.length >= 4 ? 4 : rows.length >= 2 ? 2 : 1).map((s, i) => (
                <li key={s.id} className={i >= 2 ? "hidden sm:block" : undefined}>
                  <SiteCard site={s} imageBase={base} compact />
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* próximos passos */}
        <section aria-labelledby="passos" className="lg:col-span-5">
          <div className="card-3d rounded-[24px] p-5 md:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 id="passos" className="text-[1.125rem] font-semibold tracking-tight text-ink-50">
                Próximos passos
              </h2>
              <span className="text-[0.8125rem] text-ink-400">
                {doneCount} de {steps.length}
              </span>
            </div>
            <span aria-hidden="true" className="mt-4 flex gap-1.5">
              {steps.map((s) => (
                <i key={s.label} className={cn("bar-3d block h-2 flex-1 overflow-hidden rounded-full")}>{s.done && <span className="block h-full rounded-full" />}</i>
              ))}
            </span>
            <ol className="mt-5 grid gap-1.5">
              {steps.map((s, i) => {
                const current = s === next;
                return (
                  <li key={s.label} className={cn("flex gap-3.5 rounded-2xl p-3", current && "bg-[linear-gradient(180deg,rgb(45_255_133/0.08),rgb(255_255_255/0.02))] shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_0_0_1px_rgb(45_255_133/0.18)]")}>
                    <span
                      className={cn(
                        "mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border text-[0.75rem]",
                        s.done ? "border-signal bg-[linear-gradient(180deg,#9dffc6,#2dff85)] text-void shadow-[inset_0_1px_0_rgb(255_255_255/0.6),0_2px_0_#0a6b37]" : current ? "border-signal text-signal shadow-[0_0_14px_-2px_rgb(45_255_133/0.6)]" : "border-white/15 text-ink-400",
                      )}
                    >
                      {s.done ? (
                        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5">
                          <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      ) : (
                        i + 1
                      )}
                      {s.done && <span className="sr-only">Concluído:</span>}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={cn("text-[0.9375rem]", s.done ? "text-ink-400 line-through decoration-ink-600" : "text-ink-50")}>{s.label}</p>
                      {current && <p className="mt-1 text-[0.8125rem] leading-relaxed text-ink-400">{s.text}</p>}
                      {current && (
                        <Link href={s.href} className="btn-forge mt-3 h-8 gap-2 px-3.5 text-[0.8125rem] [--cut:6px]">
                          {s.cta}
                          <SlideArrow />
                        </Link>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      </div>

      {/* atalhos (no celular, o "Mais" do menu de baixo já mostra todas as áreas) */}
      <section aria-labelledby="atalhos" className="hidden md:block">
        <h2 id="atalhos" className="mb-4 text-[1.125rem] font-semibold tracking-tight text-ink-50">
          Atalhos
        </h2>
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-6">
          {SHORTCUTS.map(({ id, text, tint }) => {
            const a = getArea(id);
            return (
              <li key={id}>
                <Link href={a.href} className={cn("card-3d group flex h-full flex-col gap-6 rounded-[22px] p-4", tint)}>
                  <span className="flex items-start justify-between">
                    <span className="tile-3d size-10 rounded-xl">
                      <AreaIcon name={id} size={19} />
                    </span>
                    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="size-4 text-ink-600 transition-all duration-500 ease-(--ease-forge) group-hover:rotate-45 group-hover:text-[rgb(var(--tint))]">
                      <path d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <span>
                    <span className="block text-[0.9375rem] font-medium text-ink-50">{a.title}</span>
                    <span className="mt-1 block text-[0.8125rem] leading-snug text-ink-400">{text}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

/** Funil de clientes: números do momento, clientes por etapa (barras) e tarefas até amanhã. */
function FunnelCard({ summary, stages, lost, className, wide }: { summary: CrmSummary; stages: StageBar[] | null; lost: number; className?: string; wide?: boolean }) {
  const href = getArea("funil").href;
  const empty = summary.open_count === 0 && summary.closed_month === 0 && summary.tasks.length === 0;
  const tasks = (
    <div className="min-w-0 rounded-2xl bg-black/30 p-3.5 shadow-[inset_0_1px_3px_rgb(0_0_0/0.6),0_1px_0_rgb(255_255_255/0.04)]">
      <p className="mb-1 text-[0.8125rem] text-ink-300">
        Tarefas até amanhã
        {summary.late > 0 && <span className="ml-2 rounded-full bg-danger/15 px-2 py-0.5 text-[0.6875rem] font-medium text-[#ff8f8f]">{summary.late} atrasada{summary.late === 1 ? "" : "s"}</span>}
      </p>
      {summary.tasks.length === 0 ? (
        <p className="pt-1 text-[0.875rem] text-ink-400">Nada para hoje nem amanhã.</p>
      ) : (
        <ul className={cn(LIST, "mt-2")}>
          {summary.tasks.map((t) => {
            const late = t.due_on < summary.today;
            return (
              <li key={t.id}>
                <Link href={`${href}?c=${t.lead_id}`} className={cn(ROW, "flex items-center justify-between gap-3 py-2.5 text-[0.875rem] hover:text-ink-50")}>
                  <span className="min-w-0 truncate text-ink-100">
                    {t.title} <span className="text-ink-400">· {t.lead_name}</span>
                  </span>
                  <span className={cn("shrink-0 text-[0.75rem]", late ? "text-[#ff8f8f]" : "text-ink-400")}>{dueText(t.due_on, summary.today)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
  return (
    <section aria-labelledby="painel-funil" className={cn("card-3d flex min-w-0 flex-col gap-5 rounded-[24px] p-5 md:p-6", className)}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="painel-funil" className="flex items-center gap-3 text-[1.0625rem] font-semibold tracking-tight text-ink-50">
          <span className="tile-3d size-9 rounded-xl">
            <AreaIcon name="funil" size={17} />
          </span>
          Funil de clientes
        </h2>
        <Link href={empty ? `${href}?novo=1` : href} className="text-[0.8125rem] text-ink-300 transition-colors hover:text-signal">
          {empty ? "Criar o primeiro cartão" : "Abrir o funil"}
        </Link>
      </div>
      {empty ? (
        <p className="text-[0.875rem] leading-relaxed text-ink-300">Um cartão por cliente, do primeiro contato ao pagamento. Criar um site já põe o cliente no funil.</p>
      ) : (
        <ul className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)_minmax(0,0.8fr)] gap-2">
          {[
            { k: "em andamento", v: String(summary.open_count) },
            { k: "previsto", v: brl(summary.open_cents), money: true },
            { k: summary.closed_month === 1 ? "fechado este mês" : "fechados este mês", v: String(summary.closed_month) },
          ].map((m) => (
            <li key={m.k} className="min-w-0 rounded-xl bg-white/[0.03] px-3 py-2.5 shadow-[inset_0_1px_0_rgb(255_255_255/0.05)]">
              <span data-money={m.money ? "" : undefined} className="block truncate text-[1rem] font-semibold text-ink-50 tabular-nums sm:text-[1.0625rem]">
                {m.v}
              </span>{" "}
              <span className="mt-0.5 block text-[0.6875rem] leading-tight text-ink-400">{m.k}</span>
            </li>
          ))}
        </ul>
      )}
      <div className={cn("grid min-w-0 gap-5", wide && stages && "md:grid-cols-2 md:gap-6")}>
        {stages && !empty && (
          <div className="min-w-0 [--tint:27_184_98]">
            <p className="mb-3 text-[0.8125rem] text-ink-300">Clientes por etapa</p>
            <FunnelBars stages={stages} />
            <p className="mt-3 text-[0.75rem] text-ink-400">
              Previsto nas abertas, recebido nos fechados.{lost ? ` ${lost} ${lost === 1 ? "perdido" : "perdidos"} fora das barras.` : ""}
            </p>
          </div>
        )}
        {tasks}
      </div>
    </section>
  );
}

const RECEIVED = new Set(["RECEIVED", "CONFIRMED", "RECEIVED_IN_CASH"]);
const weekday = (iso: string) => new Intl.DateTimeFormat("pt-BR", { weekday: "short", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`)).replace(".", "");
const monthFull = (ym: string) => new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${ym}-15T12:00:00Z`));

/**
 * Recebido por dia (7 e 30 dias, das 100 cobranças mais recentes) e por mês (6 e 12 meses, do banco).
 * Mesma regra do banco: recebido conta pela data do pagamento.
 */
function salesSeries(pay: PayOverview): TrendSeries[] {
  const today = todaySp();
  const byDay = new Map<string, number>();
  for (const c of pay.charges) {
    if (c.kind !== "payment" || !c.paid_on || !RECEIVED.has(c.status)) continue;
    byDay.set(c.paid_on, (byDay.get(c.paid_on) ?? 0) + c.value_cents);
  }
  const days = (n: number, back = 0): TrendPoint[] =>
    Array.from({ length: n }, (_, k) => {
      const d = addDays(today, -(n - 1 - k) - back);
      const short = `${d.slice(8, 10)}/${d.slice(5, 7)}`;
      return { label: short, full: `${weekday(d)}, ${short}`, value: byDay.get(d) ?? 0 };
    });
  const sum = (p: TrendPoint[]) => p.reduce((t, x) => t + x.value, 0);
  const months: TrendPoint[] = pay.months.map((m) => ({ label: monthLabel(m.month), full: monthFull(m.month), value: m.received }));
  return [
    { id: "7d", label: "7 dias", points: days(7), previous: sum(days(7, 7)), previousLabel: "vs. 7 dias antes" },
    { id: "30d", label: "30 dias", points: days(30), previous: sum(days(30, 30)), previousLabel: "vs. 30 dias antes" },
    { id: "6m", label: "6 meses", points: months.slice(-6), previous: sum(months.slice(0, 6)), previousLabel: "vs. 6 meses antes" },
    { id: "12m", label: "12 meses", points: months, previous: null, previousLabel: "" },
  ];
}

/** Clientes por etapa (sem arquivados e sem perdidos): previsto nas abertas, recebido no fechado. */
function funnelStages(board: CrmBoard): StageBar[] {
  const leads = board.leads.filter((l) => !l.archived);
  return BOARD_STAGES.map((id) => {
    const here = leads.filter((l) => l.stage === id);
    const won = id === "fechado";
    return {
      label: stageInfo(id).label,
      count: here.length,
      cents: here.reduce((t, l) => t + (won ? l.received_cents || (l.expected_cents ?? 0) : (l.expected_cents ?? 0)), 0),
      won,
    };
  });
}
