/**
 * Mockups da plataforma na página inicial: desenhados com as mesmas peças e textos das telas
 * reais (prospecção, geração, editor, publicar, Agente e painel). Decorativos.
 */
import type { ReactNode } from "react";
import { LogoMark } from "@/components/ui/Logo";
import { cn } from "@/lib/utils/cn";
import { SelectedTitle } from "./SelectedTitle";

const Dot = ({ on = true }: { on?: boolean }) => <span aria-hidden="true" className={cn("inline-block size-1.5 rounded-full", on ? "bg-signal" : "bg-ink-500")} />;

function Tick({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-2.5", className)}>
      <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Chip({ children, on = false }: { children: ReactNode; on?: boolean }) {
  return <span className={cn("rounded-full border px-2.5 py-1 text-[0.6875rem] whitespace-nowrap", on ? "border-signal/50 bg-signal/10 text-signal" : "border-white/10 bg-void/60 text-ink-200")}>{children}</span>;
}

// ── os 4 passos (Como funciona): a mesma empresa do começo ao fim ─────────

const CHANCE = {
  alta: { label: "Boa chance", dot: "bg-signal", chip: "bg-signal/15 text-signal" },
  media: { label: "Chance média", dot: "bg-warn", chip: "bg-warn/15 text-warn" },
  baixa: { label: "Chance baixa", dot: "bg-ink-500", chip: "bg-white/[0.06] text-ink-300" },
} as const;

/** Empresas fictícias com a chance e o motivo, nas mesmas palavras de features/prospect/score.ts. */
const FOUND: { name: string; niche: string; chance: keyof typeof CHANCE; why: string }[] = [
  { name: "Lume Pizzaria", niche: "Pizzaria", chance: "alta", why: "sem site · tem WhatsApp · a 350 m" },
  { name: "Cantina Nonna", niche: "Restaurante", chance: "alta", why: "sem site · tem WhatsApp · a 900 m" },
  { name: "Casa Sálvia", niche: "Restaurante", chance: "media", why: "sem site · só telefone fixo · a 1,9 km" },
  { name: "Sabor da Vila", niche: "Restaurante", chance: "media", why: "sem site · só telefone fixo · a 2,6 km" },
  { name: "Bistrô Alecrim", niche: "Restaurante", chance: "baixa", why: "já tem site · tem WhatsApp · a 1,4 km" },
];

/** Paleta e fotos do site de exemplo da pizzaria (PALETTES.terra e public/landing/sites). */
const TERRA = ["#a8532c", "#e2b48c", "#faf5ee", "#2e2018"];
const PIZZA_PHOTO = "/landing/sites/pizzaria-hero.webp";
const PIZZA_ADDRESS = "forgebuild.com.br/sites/lume-pizzaria";

/** Passo 1: o resultado da busca, com a chance de cada empresa e o porquê, e o que fazer com a escolhida. */
export function StepFind() {
  return (
    <div className="grid h-full grid-rows-[auto_minmax(0,1fr)_auto] gap-3 p-3.5 md:p-5">
      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
        <Chip on>Restaurantes</Chip>
        <Chip>Centro · 5 km</Chip>
        <span className="ml-auto text-[0.6875rem] text-ink-400">
          <span className="font-semibold text-ink-50">43</span> encontradas · <span className="font-semibold text-signal">35</span> sem site
        </span>
      </div>
      <ul className="grid min-h-0 content-start gap-1.5 overflow-hidden">
        {FOUND.map((f, i) => (
          <li key={f.name} className={cn("flex min-w-0 items-center gap-3 rounded-xl px-3 py-2 md:py-2.5", i === 0 ? "bg-signal/[0.07] ring-1 ring-signal/35" : "bg-white/[0.025]")}>
            <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", CHANCE[f.chance].dot)} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[0.8125rem] font-medium text-ink-50">
                {f.name} <span className="font-normal text-ink-400">· {f.niche}</span>
              </span>
              <span className="block truncate text-[0.6875rem] text-ink-400">{f.why}</span>
            </span>
            <span className={cn("hidden shrink-0 rounded-full px-2 py-0.5 text-[0.625rem] font-semibold min-[420px]:inline", CHANCE[f.chance].chip)}>{CHANCE[f.chance].label}</span>
          </li>
        ))}
      </ul>
      <div className="flex min-w-0 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-2 pl-3">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[0.75rem] font-semibold text-ink-50">Lume Pizzaria</span>
          <span className="block truncate text-[0.625rem] text-ink-400">(11) 9 •••• ••12 · Rua das Flores, 120</span>
        </span>
        <MiniButton line className="hidden gap-1.5 sm:inline-flex">
          <WaGlyph />
          WhatsApp
        </MiniButton>
        <MiniButton>Criar o site</MiniButton>
      </div>
    </div>
  );
}

/** Passo 2: a IA trabalhando (as etapas reais da geração) e o que ela já decidiu. */
export function StepBuild() {
  const steps = [
    { t: "Planejando o visual", s: "paleta, fontes e seções", state: "done" },
    { t: "Escrevendo os textos", s: "título, cardápio e contato", state: "done" },
    { t: "Criando as fotos", s: "foto 3 de 5, com o nome e o nicho", state: "now" },
    { t: "Montando o site", s: "tudo no lugar para editar", state: "next" },
  ] as const;
  return (
    <div className="grid h-full grid-cols-1 gap-3 p-3.5 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] md:p-5">
      <div className="grid min-h-0 content-start gap-2">
        <div className="grid gap-1.5 pb-1">
          <p className="flex items-baseline justify-between gap-2 text-[0.75rem]">
            <span className="truncate font-semibold text-ink-50">Criando o site da Lume Pizzaria</span>
            <span className="shrink-0 font-mono text-[0.625rem] text-signal">68%</span>
          </p>
          <span className="bar-3d block h-1.5 overflow-hidden rounded-full">
            <span className="block h-full w-[68%] rounded-full" />
          </span>
        </div>
        {steps.map((s) => (
          <div key={s.t} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5", s.state === "now" ? "bg-signal/10 ring-1 ring-signal/30" : "bg-white/[0.035]", s.state === "next" && "opacity-55")}>
            <span
              className={cn(
                "grid size-6 shrink-0 place-items-center rounded-full",
                s.state === "done" ? "bg-signal text-void" : s.state === "now" ? "border-2 border-signal/30 border-t-signal motion-safe:animate-spin" : "border-2 border-white/15",
              )}
            >
              {s.state === "done" && <Tick className="size-3" />}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[0.8125rem] font-medium text-ink-50">{s.t}</span>
              <span className="block truncate text-[0.6875rem] text-ink-400">{s.s}</span>
            </span>
          </div>
        ))}
      </div>
      <div className="hidden min-h-0 content-start gap-2.5 rounded-xl border border-white/8 bg-white/[0.025] p-3 sm:grid">
        <Label>Direção de arte</Label>
        <div className="flex gap-1.5">
          {TERRA.map((c) => (
            <span key={c} className="h-7 flex-1 rounded-md ring-1 ring-white/15" style={{ background: c }} />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-1.5 text-[0.625rem]">
          <span className="rounded-md bg-white/[0.04] px-2 py-1.5 text-ink-300">
            Títulos <span className="block text-[0.75rem] text-ink-50">Lobster</span>
          </span>
          <span className="rounded-md bg-white/[0.04] px-2 py-1.5 text-ink-300">
            Textos <span className="block text-[0.75rem] text-ink-50">DM Sans</span>
          </span>
        </div>
        <div className="relative aspect-[16/10] overflow-hidden rounded-lg ring-1 ring-white/10">
          {/* eslint-disable-next-line @next/next/no-img-element -- foto fixa do site de exemplo */}
          <img src={PIZZA_PHOTO} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
          <span aria-hidden="true" className="build-scan absolute inset-0" />
          <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/60 px-1.5 py-0.5 text-[0.5625rem] font-medium text-white">foto da abertura</span>
        </div>
      </div>
    </div>
  );
}

/** Passo 3: editar clicando na página (miniatura real do site + o painel do item escolhido). */
export function StepEdit({ preview }: { preview: ReactNode }) {
  return (
    <div className="relative h-full overflow-hidden bg-white">
      <SelectedTitle>{preview}</SelectedTitle>
      <span className="absolute top-3 left-3 hidden items-center gap-1.5 rounded-full bg-void/90 px-2.5 py-1 text-[0.625rem] text-ink-100 ring-1 ring-white/10 sm:inline-flex">
        <Dot /> Clique em qualquer texto para escrever direto nele
      </span>
      <div className="absolute right-3 bottom-3 grid w-48 gap-2.5 rounded-xl bg-void/95 p-3 ring-1 ring-white/10 sm:w-56">
        <p className="flex items-center justify-between text-[0.6875rem] font-semibold text-ink-50">
          Texto · Título
          <span className="flex items-center gap-1 text-[0.5625rem] font-normal text-signal">
            <Dot /> Salvo
          </span>
        </p>
        <div className="grid grid-cols-3 gap-1 rounded-full border border-white/10 p-0.5">
          {["P", "M", "G"].map((sz, i) => (
            <span key={sz} className={cn("rounded-full py-0.5 text-center text-[0.625rem]", i === 2 ? "bg-white/10 text-ink-50" : "text-ink-400")}>
              {sz}
            </span>
          ))}
        </div>
        <div className="flex gap-1.5">
          {TERRA.map((c, i) => (
            <span key={c} className={cn("size-4 rounded-full ring-1", i === 0 ? "ring-signal ring-offset-1 ring-offset-void" : "ring-white/15")} style={{ background: c }} />
          ))}
        </div>
        <p className="hidden rounded-lg border border-warn/40 bg-warn/5 px-2 py-1.5 text-[0.5625rem] leading-relaxed text-ink-200 sm:block">Antes de publicar, confirme telefone e horário com o dono.</p>
      </div>
    </div>
  );
}

/** Passo 4: publicar e mandar a proposta que o Agente escreveu. */
export function StepPublish() {
  const options = [
    { t: "Hospedagem FORGE", s: PIZZA_ADDRESS, on: true },
    { t: "Vercel ou Cloudflare", s: "baixe o site em .zip", on: false },
  ];
  return (
    <div className="grid h-full grid-cols-1 gap-3 p-3.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:p-5">
      <div className="grid min-h-0 content-start gap-2">
        <p className="text-[0.75rem] font-semibold text-ink-50">Publicar o site</p>
        {options.map((o) => (
          <div key={o.t} className={cn("flex min-w-0 items-center gap-3 rounded-xl px-3 py-2.5 ring-1", o.on ? "bg-signal/10 ring-signal/40" : "bg-white/[0.03] ring-white/8")}>
            <span className={cn("grid size-4 shrink-0 place-items-center rounded-full border-2", o.on ? "border-signal" : "border-ink-500")}>{o.on && <span className="size-1.5 rounded-full bg-signal" />}</span>
            <span className="min-w-0">
              <span className="block text-[0.8125rem] font-medium text-ink-50">{o.t}</span>
              <span className={cn("block truncate text-[0.6875rem]", o.on ? "font-mono text-ink-200" : "text-ink-400")}>{o.s}</span>
            </span>
          </div>
        ))}
        <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-signal/25 bg-[linear-gradient(140deg,rgb(45_255_133/0.1),transparent_70%)] px-3 py-2.5">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-signal text-void">
            <Tick className="size-3" />
          </span>
          <span className="min-w-0">
            <span className="block text-[0.75rem] font-semibold text-ink-50">Site no ar</span>
            <span className="block truncate text-[0.625rem] text-ink-400">HTTPS e cache inclusos · aparece na sua vitrine</span>
          </span>
        </div>
      </div>
      <div className="grid min-h-0 content-start gap-2 rounded-xl border border-white/8 bg-[#0b100d] p-3">
        <p className="flex items-center gap-2 text-[0.625rem] text-ink-400">
          <span className="grid size-5 place-items-center rounded-md bg-ink-800">
            <LogoMark size={10} />
          </span>
          Mensagem escrita pelo Agente
        </p>
        <p className="rounded-2xl rounded-tl-md bg-[#123d26] px-3 py-2.5 text-[0.6875rem] leading-relaxed text-ink-50">
          Oi! Fiz uma prévia do site da Lume Pizzaria, com o cardápio e o botão de pedir pelo WhatsApp:
          <span className="mt-1 block truncate font-mono text-[0.625rem] text-[#9dffc6]">{PIZZA_ADDRESS}</span>
        </p>
        <p className="rounded-2xl rounded-tl-md bg-[#123d26] px-3 py-2.5 text-[0.6875rem] leading-relaxed text-ink-50">Criação por R$ 900 e hospedagem com ajustes por R$ 49/mês. Posso te mostrar em 5 minutos?</p>
        <MiniButton className="mt-0.5 gap-1.5 justify-self-start">
          <WaGlyph />
          Enviar no WhatsApp
        </MiniButton>
      </div>
    </div>
  );
}

// ── telas da plataforma (vitrine com abas) ───────────────────────────────

function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("min-w-0 border-white/[0.06] bg-[#070908]", className)}>{children}</div>;
}

const Label = ({ children }: { children: ReactNode }) => <p className="text-[0.625rem] font-semibold tracking-[0.14em] text-ink-400 uppercase">{children}</p>;

/** Botão FORGE em miniatura (mesma placa chanfrada do botão real). */
const MiniButton = ({ children, className, line = false }: { children: ReactNode; className?: string; line?: boolean }) => (
  <span className={cn("btn-forge px-3 py-1.5 text-[0.625rem] [--cut:5px]", line && "btn-line font-medium", className)}>{children}</span>
);

type Stage = "contato" | "site" | "proposta" | "fechado";

/** Cartões fictícios do Funil (etapas e chips como em features/crm). */
const FUNNEL: { stage: Stage; label: string; cards: { name: string; sub: string; value: string; chips: { t: string; tone?: "ok" | "late" }[]; star?: boolean }[] }[] = [
  {
    stage: "contato",
    label: "Primeiro contato",
    cards: [
      { name: "Osteria Fiori", sub: "Restaurante · Centro", value: "R$ 900", chips: [{ t: "tarefa hoje" }], star: true },
      { name: "Casa Sálvia", sub: "Restaurante · Jardim Europa", value: "R$ 800", chips: [{ t: "1 tarefa atrasada", tone: "late" }] },
    ],
  },
  {
    stage: "site",
    label: "Fazendo o site",
    cards: [{ name: "Lume Pizzaria", sub: "Pizzaria · Centro", value: "R$ 1.200", chips: [{ t: "site em rascunho" }, { t: "2 notas" }] }],
  },
  {
    stage: "proposta",
    label: "Proposta enviada",
    cards: [
      { name: "Barbearia do Centro", sub: "Barbearia · Centro", value: "R$ 1.200", chips: [{ t: "site no ar", tone: "ok" }, { t: "tarefa amanhã" }] },
      { name: "Maison Clara", sub: "Confeitaria · Bela Vista", value: "R$ 1.500", chips: [{ t: "site no ar", tone: "ok" }] },
    ],
  },
  {
    stage: "fechado",
    label: "Fechado",
    cards: [{ name: "Bistrô Alecrim", sub: "Restaurante · Porto", value: "R$ 1.800", chips: [{ t: "site no ar", tone: "ok" }] }],
  },
];

const MockChip = ({ t, tone }: { t: string; tone?: "ok" | "late" }) => (
  <span className={cn("rounded-full px-2 py-0.5 text-[0.625rem] font-medium whitespace-nowrap", tone === "ok" ? "bg-signal/12 text-signal" : tone === "late" ? "bg-danger/15 text-[#ff8f8f]" : "bg-white/[0.06] text-ink-300")}>{t}</span>
);

function WaGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-3.5">
      <path d="M4 20l1.2-3.6A8 8 0 1 1 8 19.2Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M9 9.5c.3 2 1.8 3.6 4 4.4l1.1-1.1 1.6.8-.4 1.4c-3.3.2-6.8-3-7-6.4l1.4-.4.8 1.6Z" fill="currentColor" />
    </svg>
  );
}

/** Funil de clientes: os números do topo, os filtros e o quadro por etapa (como em features/crm). */
export function FunnelMock() {
  const stats = [
    { l: "Em aberto (previsto)", v: "R$ 5.600", h: "5 clientes em andamento" },
    { l: "Recebido dos fechados", v: "R$ 1.800", h: "1 cliente fechado", ok: true },
    { l: "Taxa de fechamento", v: "50%", h: "de 2 decididos" },
    { l: "Tarefas atrasadas", v: "1", h: "abra o cartão e resolva", late: true },
  ];
  return (
    <div className="grid h-full min-w-0 grid-rows-[auto_auto_minmax(0,1fr)] gap-3 overflow-hidden bg-[#070908] p-3 md:gap-4 md:p-5">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
        {stats.map((st, i) => (
          <div key={st.l} className={cn("rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2.5", i > 1 && "max-md:hidden")}>
            <p className="truncate text-[0.625rem] text-ink-400">{st.l}</p>
            <p className={cn("mt-0.5 text-[1.0625rem] font-semibold tabular-nums md:text-xl", st.ok ? "text-signal" : st.late ? "text-[#ff8f8f]" : "text-ink-50")}>{st.v}</p>
            <p className="truncate text-[0.625rem] text-ink-400">{st.h}</p>
          </div>
        ))}
      </div>
      <div className="flex min-w-0 items-center gap-1.5">
        <Chip on>Em andamento</Chip>
        <span className="max-sm:hidden">
          <Chip>Prioritários</Chip>
        </span>
        <span className="max-sm:hidden">
          <Chip>Tarefa atrasada · 1</Chip>
        </span>
        <MiniButton className="ml-auto">+ Novo cliente</MiniButton>
      </div>
      <div className="grid min-h-0 grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
        {FUNNEL.map((col) => (
          <div key={col.stage} className={cn("grid min-h-0 content-start gap-2 rounded-2xl bg-white/[0.02] p-2 ring-1 ring-white/[0.05]", (col.stage === "contato" || col.stage === "site") && "max-md:hidden")}>
            <p className="flex items-center justify-between px-1.5 pt-0.5 text-[0.6875rem] font-semibold text-ink-100">
              <span className={cn("truncate", col.stage === "fechado" && "text-signal")}>{col.label}</span>
              <span className="rounded-full bg-white/[0.08] px-1.5 text-[0.625rem] tabular-nums text-ink-300">{col.cards.length}</span>
            </p>
            {col.cards.map((c) => (
              <div key={c.name} className={cn("grid gap-2 rounded-xl border bg-white/[0.04] p-2.5", col.stage === "fechado" ? "border-signal/30" : "border-white/[0.07]")}>
                <div className="flex min-w-0 items-start justify-between gap-2 max-md:flex-col max-md:gap-0.5">
                  <span className="min-w-0 max-md:w-full">
                    <span className="flex items-center gap-1 text-[0.75rem] leading-snug font-medium text-ink-50">
                      {c.star && <span className="text-warn">★</span>}
                      <span className="truncate">{c.name}</span>
                    </span>
                    <span className="block truncate text-[0.625rem] text-ink-400">{c.sub}</span>
                  </span>
                  <span className={cn("shrink-0 text-[0.6875rem] font-semibold tabular-nums", col.stage === "fechado" ? "text-signal" : "text-ink-100")}>{c.value}</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {c.chips.map((ch) => (
                    <MockChip key={ch.t} {...ch} />
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="flex h-6 min-w-0 flex-1 items-center justify-between rounded-lg border border-white/10 px-2 text-[0.625rem] text-ink-300">
                    <span className="truncate">{col.label}</span>
                    <span aria-hidden="true">▾</span>
                  </span>
                  <span className="grid size-6 shrink-0 place-items-center rounded-lg border border-white/10 text-ink-200">
                    <WaGlyph />
                  </span>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function EditorMock({ preview }: { preview: ReactNode }) {
  const sections = ["Abertura", "Destaques", "Cardápio", "Sobre", "Contato", "Chamada final", "Rodapé"];
  return (
    <div className="grid h-full min-w-0 grid-cols-1 grid-rows-[auto_minmax(0,1fr)]">
      <div className="flex min-w-0 items-center gap-3 border-b border-white/[0.06] bg-[#070908] px-4 py-2.5">
        <span className="min-w-0">
          <span className="block truncate text-[0.75rem] font-semibold text-ink-50">Maison Clara</span>
          <span className="flex items-center gap-1.5 text-[0.625rem] text-ink-400">
            <Dot /> Salvo
          </span>
        </span>
        <span className="mx-auto hidden gap-1 rounded-full border border-white/10 p-0.5 sm:flex" aria-hidden="true">
          {[
            [12, 8],
            [9, 11],
            [6, 11],
          ].map(([w, h], i) => (
            <span key={i} className={cn("grid size-6 place-items-center rounded-full", i === 0 ? "bg-white/10 text-ink-50" : "text-ink-400")}>
              <span className="rounded-[2px] border border-current" style={{ width: w, height: h }} />
            </span>
          ))}
        </span>
        <span className="hidden text-[0.6875rem] text-ink-300 md:inline">Gerar com IA</span>
        <MiniButton className="ml-auto sm:ml-0">Publicar</MiniButton>
      </div>
      <div className="grid min-h-0 min-w-0 grid-cols-1 md:grid-cols-[170px_minmax(0,1fr)_200px]">
        <Panel className="hidden content-start gap-0.5 border-r p-2.5 md:grid">
          <Label>Seções</Label>
          {sections.map((s, i) => (
            <span key={s} className={cn("mt-1 rounded-lg px-2.5 py-2 text-[0.6875rem]", i === 0 ? "bg-white/[0.07] text-ink-50" : "text-ink-300")}>
              {s}
            </span>
          ))}
        </Panel>
        <div className="relative min-h-0 min-w-0 overflow-hidden bg-ink-900 p-3 md:p-5">
          <div className="relative h-full overflow-hidden rounded-lg bg-white shadow-2xl">
            <SelectedTitle>{preview}</SelectedTitle>
          </div>
        </div>
        <Panel className="hidden content-start gap-3 border-l p-3.5 md:grid">
          <Label>Editar o site</Label>
          <p className="text-[0.6875rem] leading-relaxed text-ink-300">Clique em qualquer texto para escrever direto nele.</p>
          <Label>Texto · Título</Label>
          <div className="grid grid-cols-3 gap-1 rounded-full border border-white/10 p-0.5">
            {["P", "M", "G"].map((s, i) => (
              <span key={s} className={cn("rounded-full py-1 text-center text-[0.625rem]", i === 2 ? "bg-white/10 text-ink-50" : "text-ink-400")}>
                {s}
              </span>
            ))}
          </div>
          <div className="flex gap-1.5">
            {["#c24f66", "#43252a", "#f2b6c0", "#fff8f6"].map((c, i) => (
              <span key={c} className={cn("size-5 rounded-full ring-1", i === 0 ? "ring-signal ring-offset-1 ring-offset-[#070908]" : "ring-white/15")} style={{ background: c }} />
            ))}
          </div>
          <p className="rounded-xl border border-warn/40 bg-warn/5 p-2.5 text-[0.625rem] leading-relaxed text-ink-200">Antes de publicar, confirme os dados com o dono.</p>
        </Panel>
      </div>
    </div>
  );
}

export function AgentMock() {
  const convs = ["Proposta Lume Pizzaria", "Roteiro de abordagem", "Preço de hospedagem", "Stack para meu SaaS"];
  return (
    <div className="grid h-full min-w-0 grid-cols-1 md:grid-cols-[200px_minmax(0,1fr)]">
      <Panel className="hidden content-start gap-1 border-r p-3 md:grid">
        <MiniButton className="mb-2 flex py-2 text-[0.6875rem]">Nova conversa</MiniButton>
        {convs.map((c, i) => (
          <span key={c} className={cn("truncate rounded-lg px-2.5 py-2 text-[0.6875rem]", i === 0 ? "bg-white/[0.07] text-ink-50" : "text-ink-300")}>
            {c}
          </span>
        ))}
      </Panel>
      <div className="grid min-h-0 min-w-0 grid-rows-[minmax(0,1fr)_auto] bg-[#050706]">
        <div className="grid min-w-0 content-start gap-4 overflow-hidden p-4 md:p-6">
          <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-ink-800 px-3.5 py-2.5 text-[0.75rem] text-ink-100">
            Monte uma proposta de site para a Lume Pizzaria, com preço e mensagem para mandar no WhatsApp.
          </p>
          <div className="grid min-w-0 gap-2.5">
            <p className="flex items-center gap-2 text-[0.625rem] font-semibold tracking-[0.14em] text-signal uppercase">
              <Dot /> Agente FORGE
            </p>
            <p className="text-[0.875rem] font-semibold text-ink-50">Proposta · Lume Pizzaria</p>
            <ul className="grid gap-1.5 text-[0.75rem] text-ink-200">
              {["Site completo com cardápio e reservas pelo WhatsApp", "Endereço próprio e hospedagem", "Ajustes de texto e fotos por 30 dias"].map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <span className="mt-0.5 grid size-3.5 shrink-0 place-items-center rounded-full bg-signal text-void">
                    <Tick className="size-2" />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] overflow-hidden rounded-xl border border-white/10 text-[0.6875rem]">
              <span className="bg-white/[0.04] px-3 py-1.5 font-semibold text-ink-100">Item</span>
              <span className="bg-white/[0.04] px-3 py-1.5 font-semibold text-ink-100">Sugestão</span>
              <span className="border-t border-white/8 px-3 py-1.5 text-ink-300">Criação do site</span>
              <span className="border-t border-white/8 px-3 py-1.5 text-ink-300">pagamento único</span>
              <span className="border-t border-white/8 px-3 py-1.5 text-ink-300">Hospedagem e suporte</span>
              <span className="border-t border-white/8 px-3 py-1.5 text-ink-300">mensal</span>
            </div>
            <p className="text-[0.75rem] text-ink-300">
              Quer que eu escreva a mensagem de abordagem? Abra o site em <span className="text-signal underline underline-offset-2">Projetos</span> para mostrar no celular.
            </p>
          </div>
        </div>
        <div className="flex min-w-0 items-center gap-2 border-t border-white/[0.06] p-3">
          <span className="min-w-0 flex-1 truncate rounded-xl border border-white/10 px-3 py-2 text-[0.6875rem] text-ink-400">Pergunte, peça um plano, cole um erro…</span>
          <MiniButton className="py-2 text-[0.6875rem]">Enviar</MiniButton>
        </div>
      </div>
    </div>
  );
}

/** Painel: o mesmo desenho do Painel real (saudação, Agente, uso, sites e próximos passos). */
export function DashboardMock({ sites }: { sites: { name: string; label: string; node: ReactNode }[] }) {
  const stats = [
    { l: "Prospecção este mês", v: "34", m: "/ 100", p: 34 },
    { l: "Sites criados hoje", v: "1", m: "/ 2", p: 50 },
    { l: "Sites no ar", v: "3", m: "/ 5", p: 60 },
  ];
  const steps = [
    { t: "Escolher um plano", d: true },
    { t: "Encontrar um cliente", d: true },
    { t: "Criar um site com IA", d: true },
    { t: "Confirmar os dados com o dono", d: false },
    { t: "Pôr o primeiro site no ar", d: false },
  ];
  return (
    <div className="grid h-full min-w-0 grid-cols-1 content-start gap-3 overflow-hidden bg-[#050706] p-4 md:gap-4 md:p-6">
      <div className="flex min-w-0 flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[0.625rem] font-semibold tracking-[0.18em] text-signal uppercase">
            <Dot /> Seu espaço
          </p>
          <p className="font-headline mt-2 text-[1.75rem] text-ink-50 md:text-[2.25rem]">Bom dia, Ana.</p>
          <p className="mt-1.5 text-[0.6875rem] text-ink-400">Plano Forge · Próximo passo: confirmar os dados com o dono.</p>
        </div>
        <span className="hidden gap-1.5 sm:flex">
          <MiniButton className="py-2 text-[0.6875rem]">Abrir projetos</MiniButton>
          <MiniButton line className="py-2 text-[0.6875rem]">
            Novo site
          </MiniButton>
        </span>
      </div>

      <div className="min-w-0 rounded-2xl border border-white/10 bg-[linear-gradient(120deg,rgb(12_90_50/0.35),rgb(8_10_9/0.6)_45%)] p-3 md:p-4">
        <p className="flex items-center gap-2 text-[0.6875rem] font-medium text-ink-50">
          <span className="grid size-5 place-items-center rounded-md bg-signal/15 text-[0.625rem] text-signal">✦</span>
          Pergunte ao Agente FORGE
        </p>
        <div className="mt-2.5 flex min-w-0 items-center gap-2 rounded-xl border border-white/15 bg-void/60 p-1 pl-3">
          <span className="min-w-0 flex-1 truncate text-[0.6875rem] text-ink-400">Ex.: proposta de site para uma pizzaria</span>
          <MiniButton className="py-2 text-[0.6875rem]">Perguntar</MiniButton>
        </div>
      </div>

      <div className="grid min-w-0 grid-cols-2 gap-2 md:grid-cols-3 md:gap-3">
        {stats.map((s, i) => (
          <div key={s.l} className={cn("card-glass grid min-w-0 gap-2 rounded-2xl p-3", i === 2 && "max-md:hidden")}>
            <span className="truncate text-[0.625rem] text-ink-300">{s.l}</span>
            <span className="font-headline text-[1.5rem] text-ink-50">
              {s.v}
              <span className="text-[0.875rem] text-ink-400"> {s.m}</span>
            </span>
            <span className="h-1 overflow-hidden rounded-full bg-white/[0.06]">
              <span className="block h-full rounded-full bg-gradient-to-r from-signal-dim to-signal" style={{ width: `${s.p}%` }} />
            </span>
          </div>
        ))}
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] md:gap-4">
        <div className="grid min-w-0 grid-cols-2 content-start gap-2 md:gap-3">
          {sites.map((s) => (
            <div key={s.name} className="card-glass min-w-0 overflow-hidden rounded-2xl p-1.5">
              <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-white">{s.node}</div>
              <div className="flex min-w-0 items-center justify-between gap-1.5 px-1.5 pt-2 pb-1">
                <span className="min-w-0">
                  <span className="block truncate text-[0.6875rem] font-medium text-ink-50">{s.name}</span>
                  <span className="block truncate text-[0.625rem] text-ink-400">{s.label}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1 rounded-full bg-signal/12 px-1.5 py-0.5 text-[0.625rem] text-signal">
                  <Dot /> No ar
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="card-glass hidden min-w-0 rounded-2xl p-3.5 md:block">
          <div className="flex items-center justify-between">
            <p className="text-[0.75rem] font-semibold text-ink-50">Próximos passos</p>
            <span className="text-[0.625rem] text-ink-400">3 de 5</span>
          </div>
          <span className="mt-2.5 flex gap-1">
            {steps.map((s) => (
              <i key={s.t} className={cn("block h-1 flex-1 rounded-full", s.d ? "bg-signal" : "bg-white/[0.08]")} />
            ))}
          </span>
          <div className="mt-2.5 grid gap-1">
            {steps.map((s, i) => (
              <div key={s.t} className={cn("flex items-center gap-2.5 rounded-lg px-2 py-1.5", i === 3 && "bg-white/[0.04] ring-1 ring-white/10")}>
                <span className={cn("grid size-4.5 shrink-0 place-items-center rounded-full text-[0.625rem]", s.d ? "bg-signal text-void" : i === 3 ? "border border-signal text-signal" : "border border-white/15 text-ink-400")}>
                  {s.d ? <Tick /> : i + 1}
                </span>
                <span className={cn("truncate text-[0.6875rem]", s.d ? "text-ink-400 line-through" : "text-ink-50")}>{s.t}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
