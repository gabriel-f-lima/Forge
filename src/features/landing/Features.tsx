import Link from "next/link";
import type { ReactNode } from "react";
import { AreaIcon, type AreaIconName } from "@/components/ui/AreaIcon";
import { LogoMark } from "@/components/ui/Logo";
import { SlideArrow } from "@/components/ui/PixelArrow";
import { libraryDocs } from "@/content/library";
import { levels } from "@/content/taxonomy";
import { hostingPackages } from "@/data/plans";
import { PRICES_CHECKED, SCALES, TOOLS, USD_BRL } from "@/features/stack/catalog";
import { CATALOG, CATEGORIES, COSTS } from "@/features/tools/catalog";
import { cn } from "@/lib/utils/cn";
import { showcaseSites, SHOWCASE_IMAGES } from "./showcase";
import { StackMap, type StackCost, type StackNode } from "./StackMap";
import { ToolGlyph } from "./ToolGlyph";
import { ToolWall } from "./ToolWall";
import { SectionHead } from "./ui";

/**
 * Cartão de recurso. O título é o link e cobre o cartão inteiro (::after); as peças que
 * respondem ao mouse ou ao toque (mural de ferramentas, desenho da stack) ficam por cima dele.
 */
function Tile({ href, icon, tag, title, text, className, children }: { href: string; icon: AreaIconName; tag: string; title: string; text: string; className?: string; children: ReactNode }) {
  return (
    <article className={cn("card-glass feature-card group relative flex flex-col overflow-hidden rounded-[28px] p-6 md:p-8", className)}>
      <div className="flex items-center gap-3">
        <span className="tile-3d size-9 shrink-0 rounded-xl">
          <AreaIcon name={icon} size={18} />
        </span>
        <p className="eyebrow text-signal">{tag}</p>
        <span aria-hidden="true" className="ml-auto grid h-9 shrink-0 place-items-center px-1 text-ink-400 transition-colors group-hover:text-signal">
          <SlideArrow className="[&_svg]:size-[15px]" />
        </span>
      </div>
      <h3 className="font-headline mt-6 text-[clamp(1.6rem,2.3vw,2.125rem)] text-ink-50">
        <Link href={href} className="outline-none after:absolute after:inset-0 after:rounded-[28px] after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-signal/70">
          {title}
        </Link>
      </h3>
      <p className="mt-3 max-w-md text-[0.9375rem] leading-relaxed text-ink-300">{text}</p>
      <div className="feature-visual relative mt-8 flex min-w-0 flex-1 flex-col">{children}</div>
    </article>
  );
}

const initials = (name: string) =>
  name
    .split(" ")
    .filter((w) => w.length > 2)
    .slice(0, 2)
    .map((w) => w[0])
    .join("");

function Check({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-3", className)}>
      <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ── funil ────────────────────────────────────────────────────────────────

type Lead = { name: string; sub: string; tone?: "won" | "late" };
const STAGES: { label: string; bar: string; items: Lead[] }[] = [
  { label: "Contato", bar: "bg-ink-500", items: [{ name: "Doceria da Lu", sub: "Confeitaria · sem site" }, { name: "Ótica Visão", sub: "tarefa atrasada", tone: "late" }] },
  { label: "Site", bar: "bg-[#9dffc6]/70", items: [{ name: "Pet Shop Amigo", sub: "site em rascunho" }, { name: "Ateliê Flor", sub: "pronto para enviar" }] },
  { label: "Proposta", bar: "bg-warn", items: [{ name: "Barbearia Navalha", sub: "R$ 900 · site no ar" }, { name: "Cantina Nonna", sub: "R$ 1.200 · enviada ontem" }] },
  { label: "Fechado", bar: "bg-signal", items: [{ name: "Hamburgueria Brasa", sub: "R$ 1.500 recebido", tone: "won" }, { name: "Studio Aurora", sub: "R$ 39/mês · ativa", tone: "won" }] },
];

/** Funil em miniatura: etapas com cor, cartões com as iniciais, os números do mês e a dica do dia. */
function FunnelVisual() {
  return (
    <div className="flex flex-1 flex-col gap-3">
      <div className="grid flex-1 grid-cols-2 gap-2 rounded-2xl border border-white/8 bg-void/50 p-3 sm:grid-cols-4">
        {STAGES.map((c) => (
          <div key={c.label} className="grid content-start gap-2">
            <div className="grid gap-1.5 px-1">
              <span aria-hidden="true" className={cn("h-0.5 rounded-full", c.bar)} />
              <p className="flex items-center justify-between font-mono text-[0.625rem] tracking-[0.14em] text-ink-400 uppercase">
                {c.label}
                <span className="text-ink-500">{c.items.length}</span>
              </p>
            </div>
            {c.items.map((it) => (
              <div key={it.name} className={cn("flex min-w-0 items-center gap-2 rounded-xl border px-2 py-2", it.tone === "won" ? "border-signal/35 bg-signal/[0.07] shadow-[0_8px_24px_-12px_rgb(45_255_133/0.5)]" : "border-white/10 bg-ink-900/80")}>
                <span aria-hidden="true" className={cn("grid size-6 shrink-0 place-items-center rounded-lg text-[0.5625rem] font-bold", it.tone === "won" ? "bg-signal text-void" : "bg-white/[0.07] text-ink-200")}>
                  {it.tone === "won" ? <Check /> : initials(it.name)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[0.6875rem] font-medium text-ink-50">{it.name}</span>
                  <span className={cn("block truncate text-[0.5625rem]", it.tone === "won" ? "text-signal" : it.tone === "late" ? "text-[#ff8f8f]" : "text-ink-400")}>{it.sub}</span>
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-[auto_minmax(0,1fr)]">
        <dl className="flex gap-2">
          {[
            { k: "Em proposta", v: "R$ 900" },
            { k: "Recebido no mês", v: "R$ 1.500", on: true },
          ].map((s) => (
            <div key={s.k} className="grid min-w-28 gap-0.5 rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2">
              <dt className="text-[0.5625rem] tracking-[0.12em] text-ink-400 uppercase">{s.k}</dt>
              <dd className={cn("font-headline text-[1.125rem] leading-none tabular-nums", s.on ? "text-signal" : "text-ink-50")}>{s.v}</dd>
            </div>
          ))}
        </dl>
        <div className="flex min-w-0 items-center gap-3 rounded-xl border border-signal/20 bg-signal/[0.05] px-3 py-2">
          <span className="tile-3d tint-mint size-7 shrink-0 rounded-lg">
            <AreaIcon name="agente" size={14} />
          </span>
          <p className="min-w-0 text-[0.6875rem] leading-snug text-ink-200">
            <span className="font-semibold text-[#9dffc6]">Agora</span> · Proposta da Barbearia Navalha há 4 dias sem resposta.{" "}
            <span className="font-medium text-signal">Pedir a mensagem ao Agente</span>
          </p>
        </div>
      </div>
    </div>
  );
}

// ── cobranças ────────────────────────────────────────────────────────────

/** QR de enfeite em pixels (a linguagem do logo): cantos fixos e o miolo vindo de uma semente. */
function PixelQr() {
  const N = 11;
  const box = (x: number, y: number, size: number) => [[0, 0], [N - size, 0], [0, N - size]].some(([ox, oy]) => x >= ox && x < ox + size && y >= oy && y < oy + size);
  const cells: { x: number; y: number; corner: boolean }[] = [];
  let seed = 7;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const corner = box(x, y, 3);
      // em volta dos cantos fica uma faixa vazia, como num QR de verdade
      if (corner || (!box(x, y, 4) && seed % 7 < 3)) cells.push({ x, y, corner });
    }
  return (
    <svg viewBox={`0 0 ${N * 4} ${N * 4}`} aria-hidden="true" shapeRendering="crispEdges" className="size-full">
      {cells.map((c) => (
        <rect key={`${c.x}-${c.y}`} x={c.x * 4} y={c.y * 4} width={3.4} height={3.4} className={c.corner ? "fill-signal" : "fill-ink-200"} />
      ))}
    </svg>
  );
}

/** Cobranças em miniatura: o Pix pago em destaque e as próximas, com o dinheiro indo para a conta da pessoa. */
function ChargesVisual() {
  return (
    <div className="grid gap-2">
      <div className="flex min-w-0 items-center gap-4 rounded-2xl border border-signal/25 bg-[linear-gradient(140deg,rgb(45_255_133/0.09),rgb(255_255_255/0.02)_60%)] p-3.5">
        <span className="grid size-[4.5rem] shrink-0 place-items-center rounded-xl bg-void/80 p-2 ring-1 ring-white/10">
          <PixelQr />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.6875rem] text-ink-400">Pix · criação do site</p>
          <p className="truncate text-[0.8125rem] font-medium text-ink-50">Pizzaria Bella Napoli</p>
          <p className="font-headline mt-1 text-[1.5rem] leading-none text-ink-50 tabular-nums">R$ 900,00</p>
        </div>
        <span className="flex shrink-0 items-center gap-1 self-start rounded-full bg-signal/15 px-2 py-0.5 text-[0.625rem] font-semibold text-signal">
          <Check className="size-2.5" />
          Pago
        </span>
      </div>
      {[
        { name: "Studio Aurora", kind: "Cartão · todo mês", value: "R$ 39,00", status: "Assinatura ativa", on: true },
        { name: "Barbearia Navalha", kind: "Pix · proposta aceita", value: "R$ 450,00", status: "Vence amanhã", on: false },
      ].map((r) => (
        <div key={r.name} className="flex min-w-0 items-center gap-3 rounded-xl border border-white/8 bg-void/40 px-3.5 py-2.5">
          <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", r.on ? "bg-signal" : "bg-warn")} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.75rem] font-medium text-ink-50">{r.name}</p>
            <p className="truncate text-[0.625rem] text-ink-400">{r.kind}</p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[0.75rem] font-semibold text-ink-50 tabular-nums">{r.value}</p>
            <p className={cn("text-[0.625rem]", r.on ? "text-signal" : "text-warn")}>{r.status}</p>
          </div>
        </div>
      ))}
      <p className="px-1 pt-1 text-[0.6875rem] text-ink-400">O dinheiro cai direto na sua conta Asaas.</p>
    </div>
  );
}

// ── biblioteca ───────────────────────────────────────────────────────────

/** Biblioteca: o primeiro guia aberto, com um trecho de código, e os próximos da lista. */
function LibraryVisual() {
  const docs = libraryDocs.filter((d) => d.status === "publicado").slice(0, 4);
  const [first, ...rest] = docs;
  return (
    <div className="grid gap-2">
      {first && (
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-void/60">
          <div className="flex min-w-0 items-center gap-2 px-3.5 pt-3">
            <span className="min-w-0 flex-1 truncate text-[0.8125rem] font-medium text-ink-50">{first.title}</span>
            <span className="shrink-0 rounded-full bg-signal/12 px-2 py-0.5 text-[0.5625rem] font-semibold text-signal">{levels[first.level].label}</span>
          </div>
          <pre aria-hidden="true" className="mt-2.5 overflow-hidden border-t border-white/[0.06] bg-black/40 px-3.5 py-2.5 font-mono text-[0.625rem] leading-relaxed text-ink-300">
            <span className="text-ink-500">{"// pergunte e receba a resposta da IA"}</span>
            {"\n"}
            <span className="text-[#9dffc6]">const</span> resposta = <span className="text-[#9dffc6]">await</span> ia.<span className="text-signal">responder</span>({"{"}
            {"\n  "}pergunta: <span className="text-warn">{'"Quanto cobro por um site?"'}</span>,
            {"\n"}
            {"});"}
          </pre>
          <div className="flex items-center justify-between border-t border-white/[0.06] px-3.5 py-2 text-[0.625rem] text-ink-400">
            <span className="flex items-center gap-1.5">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-signal" />
              Teste no playground
            </span>
            <span className="font-mono">{first.minutes} min</span>
          </div>
        </div>
      )}
      <ul className="grid gap-1.5">
        {rest.map((d) => (
          <li key={d.slug} className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-white/8 bg-void/40 px-3.5 py-2.5">
            <span className="min-w-0 truncate text-[0.75rem] text-ink-100">{d.title}</span>
            <span className="shrink-0 font-mono text-[0.5625rem] text-ink-400">{d.minutes} min</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── agente ───────────────────────────────────────────────────────────────

/** Agente: a conversa (ele lê o site antes) e a proposta que sai dela, pronta para mandar. */
function AgentVisual() {
  return (
    <div className="grid flex-1 gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
      <div className="flex flex-col gap-2.5 rounded-2xl border border-white/8 bg-void/60 p-4">
        <p className="ml-auto max-w-[88%] rounded-2xl rounded-br-md bg-ink-800 px-3.5 py-2 text-[0.75rem] text-ink-100">Quanto cobro por um site para uma barbearia do bairro?</p>
        <p className="flex items-center gap-2 pl-9 text-[0.625rem] text-ink-400">
          <span className="grid size-4 place-items-center rounded-full bg-signal/15 text-signal">
            <Check className="size-2.5" />
          </span>
          Leu o site da Ofício Barbearia
        </p>
        <div className="flex max-w-[94%] gap-2.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-ink-800">
            <LogoMark size={12} />
          </span>
          <div className="grid gap-2 rounded-2xl rounded-tl-md bg-white/[0.04] px-3.5 py-2.5 text-[0.75rem] leading-relaxed text-ink-200">
            <p>
              Ofereça em duas partes: <strong className="text-ink-50">criação do site</strong> (pagamento único) e <strong className="text-ink-50">hospedagem com ajustes</strong> (mensal). Dá para destacar o agendamento pelo WhatsApp.
            </p>
            <p className="flex flex-wrap gap-1.5 pt-0.5">
              {["Proposta pronta", "Mensagem de abordagem", "Roteiro de ligação"].map((c) => (
                <span key={c} className="rounded-full border border-signal/40 px-2 py-0.5 text-[0.625rem] text-signal">
                  {c}
                </span>
              ))}
            </p>
          </div>
        </div>
        <div className="mt-auto flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] py-1.5 pr-1.5 pl-3.5">
          <span className="min-w-0 flex-1 truncate text-[0.6875rem] text-ink-400">Peça uma proposta, um preço ou uma mensagem…</span>
          <span aria-hidden="true" className="btn-forge grid size-7 place-items-center [--cut:5px]">
            <svg viewBox="0 0 16 16" className="size-3.5">
              <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
      </div>
      <div className="hidden flex-col gap-2.5 rounded-2xl border border-white/10 bg-[#f4f6f3] p-4 text-void sm:flex">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[0.5625rem] tracking-[0.14em] text-black/50 uppercase">Proposta</p>
          <LogoMark size={11} />
        </div>
        <p className="font-headline text-[1rem] leading-tight">Site da Ofício Barbearia</p>
        <ul className="grid gap-1.5 text-[0.6875rem]">
          {[
            { t: "Criação do site", v: "R$ 900" },
            { t: "Hospedagem e ajustes", v: "R$ 49/mês" },
            { t: "Prazo", v: "3 dias" },
          ].map((r) => (
            <li key={r.t} className="flex items-center justify-between gap-2 border-b border-black/[0.08] pb-1.5">
              <span className="text-black/60">{r.t}</span>
              <span className="font-semibold tabular-nums">{r.v}</span>
            </li>
          ))}
        </ul>
        <p className="mt-1 font-mono text-[0.5625rem] tracking-[0.14em] text-black/50 uppercase">No site</p>
        <p className="flex flex-wrap gap-1">
          {["Agendar pelo WhatsApp", "Serviços e preços", "Mapa e horários", "Fotos do espaço"].map((t) => (
            <span key={t} className="rounded-full bg-black/[0.06] px-2 py-0.5 text-[0.625rem] text-black/70">
              {t}
            </span>
          ))}
        </p>
        <span className="mt-auto flex items-center justify-center gap-1.5 rounded-lg bg-[#0f8045] px-3 py-1.5 text-[0.6875rem] font-semibold text-white">Enviar no WhatsApp</span>
      </div>
    </div>
  );
}

// ── stack builder ────────────────────────────────────────────────────────

const brl = (v: number) => `R$ ${Math.round(v).toLocaleString("pt-BR")}`;

/** A stack de exemplo do cartão, com o custo de cada fase somado do mesmo catálogo do Stack Builder. */
function stackData() {
  const keys = ["nextjs", "cloudflare", "supabase", "asaas", "resend"] as const;
  const rate = (k: (typeof keys)[number]) => (TOOLS[k].currency === "USD" ? USD_BRL : 1);
  const ranges = SCALES.map((s) => {
    const lo = keys.reduce((a, k) => a + TOOLS[k].monthly[s.id][0] * rate(k), 0);
    const hi = keys.reduce((a, k) => a + TOOLS[k].monthly[s.id][1] * rate(k), 0);
    return { s, lo, hi };
  });
  const top = Math.max(...ranges.map((r) => r.hi));
  const costs: StackCost[] = ranges.map(({ s, lo, hi }) => ({
    label: s.label,
    hint: s.hint,
    value: lo === hi ? brl(lo) : `${brl(lo)} a ${Math.round(hi).toLocaleString("pt-BR")}`,
    share: top ? hi / top : 0,
  }));
  const person = (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[1.1rem]" fill="currentColor">
      <rect x="8" y="3" width="8" height="8" rx="2.5" />
      <rect x="4" y="13" width="16" height="8" rx="3" />
    </svg>
  );
  const node = (id: keyof typeof TOOLS, role: string, glyph: string, hub = false): StackNode => ({
    id,
    name: id === "cloudflare" ? "Cloudflare" : TOOLS[id].name,
    role,
    note: TOOLS[id].costNote,
    glyph: <ToolGlyph id={glyph} />,
    hub,
  });
  const columns = [
    {
      title: "Quem usa",
      nodes: [
        { id: "cliente", name: "Cliente", role: "Entra no site ou no app pelo navegador", note: "quem paga pelo produto", glyph: person },
        { id: "admin", name: "Admin", role: "Você, no painel: pedidos, clientes e ajustes", note: "acesso com login e permissão", glyph: <AreaIcon name="admin" size={18} /> },
      ],
    },
    { title: "Seu produto", nodes: [node("nextjs", "As telas e as regras do produto", "nextjs", true), node("supabase", "Banco de dados, login e arquivos", "supabase", true)] },
    { title: "Serviços", nodes: [node("asaas", "Cobrança por Pix, cartão e boleto", "asaas"), node("resend", "E-mails automáticos de aviso e recibo", "resend")] },
  ];
  return { columns, costs };
}

// ── hospedagem ───────────────────────────────────────────────────────────

/** Hospedagem: o site no ar numa janela de navegador e a vitrine com os outros trabalhos. */
function HostingVisual() {
  const [main, ...more] = showcaseSites.slice(0, 4);
  return (
    <div className="grid gap-2.5">
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-void/70">
        <div className="flex min-w-0 items-center gap-2 border-b border-white/[0.06] px-3 py-2">
          <span aria-hidden="true" className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-1.5 rounded-full bg-white/15" />
            ))}
          </span>
          <span className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md bg-white/[0.05] px-2 py-1 font-mono text-[0.5625rem] text-ink-200">
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-2.5 shrink-0 text-signal">
              <path d="M4.5 7V5a3.5 3.5 0 1 1 7 0v2M3.5 7h9v7h-9z" fill="none" stroke="currentColor" strokeWidth="1.6" />
            </svg>
            <span className="truncate">forgebuild.com.br/sites/{main.slug}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-[0.5625rem] font-semibold text-signal">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-signal shadow-[0_0_8px_rgb(45_255_133/0.8)]" />
            no ar
          </span>
        </div>
        <div className="relative aspect-[16/7] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element -- foto fixa do exemplo, servida pelo próprio site */}
          <img src={`${SHOWCASE_IMAGES}${main.id}-hero.webp`} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
          <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
          <span className="absolute bottom-2.5 left-3 text-[0.8125rem] font-semibold text-white">{main.name}</span>
        </div>
      </div>
      <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-signal/30 bg-signal/[0.06] p-2">
        <span aria-hidden="true" className="flex shrink-0 -space-x-2">
          {more.map((s) => (
            // eslint-disable-next-line @next/next/no-img-element -- miniatura fixa do exemplo
            <img key={s.id} src={`${SHOWCASE_IMAGES}${s.id}-hero.webp`} alt="" loading="lazy" decoding="async" className="size-8 rounded-lg object-cover ring-2 ring-[#0b0f0c]" />
          ))}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-mono text-[0.625rem] text-ink-100">forgebuild.com.br/vitrine/seu-nome</span>
          <span className="block text-[0.5625rem] text-ink-400">sua vitrine com os sites que você fez</span>
        </span>
      </div>
    </div>
  );
}

/** Recursos: o resto do que vem no plano (funil, cobranças, Agente…), cada um levando à sua área. */
export function Features() {
  const from = Math.min(...hostingPackages.map((p) => p.price));
  const stack = stackData();
  const wall = CATALOG.map((t) => ({
    id: t.id,
    name: t.name,
    meta: `${CATEGORIES[t.category].label} · ${COSTS[t.cost].label}`,
    glyph: <ToolGlyph id={t.id} />,
    forge: t.id.startsWith("forge-"),
  }));
  return (
    <section id="recursos" aria-labelledby="recursos-titulo" className="relative scroll-mt-24 px-(--gutter) py-24 md:py-32">
      <div className="mx-auto max-w-7xl">
        <SectionHead
          id="recursos-titulo"
          eyebrow="Tudo o que vem junto"
          title="Não é só um criador de sites."
          text="Funil de clientes, cobrança pelo seu Asaas, um copiloto com IA e onde deixar tudo no ar. Para vender sites hoje e construir o seu produto amanhã."
        />
        <div className="mt-14 grid gap-4 md:mt-20 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
          <Tile
            href="/funil"
            icon="funil"
            tag="Funil de clientes"
            title="Cada cliente num cartão, até o pagamento"
            text="Avança sozinho quando você publica o site e quando a cobrança é paga. Para cada cliente, uma dica do próximo passo e a mensagem escrita pelo Agente."
            className="md:col-span-2"
          >
            <FunnelVisual />
          </Tile>
          <Tile href="/cobrancas" icon="cobrancas" tag="Cobranças" title="Cobre por Pix, cartão ou todo mês" text="Link de pagamento e mensagem pronta para o WhatsApp. A FORGE cria a cobrança; você recebe sem intermediário.">
            <ChargesVisual />
          </Tile>
          <Tile href="/biblioteca" icon="biblioteca" tag="Biblioteca" title="Guias práticos, sem enrolação" text="Passo a passo com código comentado e playgrounds para testar na hora.">
            <LibraryVisual />
          </Tile>
          <Tile
            href="/agente"
            icon="agente"
            tag="Agente FORGE"
            title="Um copiloto que conhece os seus sites"
            text="Propostas, preço, roteiro de abordagem e mensagens. Ele lê o site do cliente antes de responder."
            className="md:col-span-2"
          >
            <AgentVisual />
          </Tile>
          <Tile href="/stack-builder" icon="stack-builder" tag="Stack Builder" title="A stack certa e quanto custa" text="Seis perguntas e sai a arquitetura, o custo mensal e o roteiro do seu projeto.">
            <StackMap columns={stack.columns} costs={stack.costs} checked={PRICES_CHECKED} />
          </Tile>
          <Tile href="/ferramentas" icon="ferramentas" tag="Ferramentas" title={`${CATALOG.length} ferramentas escolhidas a dedo`} text="O que cada uma faz, quanto custa e qual usar em cada tipo de projeto.">
            <ToolWall items={wall} total={CATALOG.length} />
          </Tile>
          <Tile
            className="md:col-span-2 lg:col-span-1"
            href="/planos#hospedagem"
            icon="explorar"
            tag="Hospedagem e vitrine"
            title="Sites no ar com um clique"
            text={`Endereço próprio, HTTPS e cache inclusos, a partir de R$ ${from} por mês (o plano Forge já inclui 2 sites). E uma vitrine pública para mostrar o seu trabalho.`}
          >
            <HostingVisual />
          </Tile>
        </div>
      </div>
    </section>
  );
}
