/**
 * Mockups da plataforma na página inicial: desenhados com as mesmas peças e textos das telas
 * reais (prospecção, geração, editor, publicar, Agente e painel). Decorativos.
 */
import type { ReactNode } from "react";
import { LogoMark } from "@/components/ui/Logo";
import { cn } from "@/lib/utils/cn";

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

// ── mapa da prospecção ───────────────────────────────────────────────────

const PINS = [
  { x: 22, y: 34, on: true, label: "Pastel do Zé" },
  { x: 47, y: 58, on: true, label: "Cantina Bella Nonna" },
  { x: 66, y: 30, on: false },
  { x: 78, y: 62, on: true },
  { x: 33, y: 76, on: false },
  { x: 58, y: 44, on: true },
  { x: 14, y: 60, on: true },
  { x: 84, y: 38, on: false },
];

export function MapMock({ className, labels = true }: { className?: string; labels?: boolean }) {
  return (
    <div className={cn("relative overflow-hidden bg-[#06100a]", className)}>
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(rgb(255_255_255/0.035)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.035)_1px,transparent_1px)] bg-[size:28px_28px]" />
      <svg aria-hidden="true" viewBox="0 0 400 260" preserveAspectRatio="none" className="absolute inset-0 size-full text-white/[0.09]">
        <path d="M-10 80 C 80 60, 140 120, 230 100 S 360 40, 420 70" fill="none" stroke="currentColor" strokeWidth="7" />
        <path d="M60 -10 C 90 80, 70 170, 120 270" fill="none" stroke="currentColor" strokeWidth="5" />
        <path d="M250 -10 C 240 90, 300 160, 280 270" fill="none" stroke="currentColor" strokeWidth="5" />
        <path d="M-10 200 C 120 180, 220 230, 420 190" fill="none" stroke="currentColor" strokeWidth="4" />
      </svg>
      <div aria-hidden="true" className="absolute top-1/2 left-1/2 size-[62%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-signal/35 bg-signal/[0.04]" />
      {PINS.map((p, i) => (
        <span key={i} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
          <span className={cn("relative grid size-4 place-items-center rounded-full", p.on ? "bg-signal/25" : "bg-white/10")}>
            <span className={cn("size-2 rounded-full", p.on ? "bg-signal shadow-[0_0_12px_rgb(45_255_133/0.9)]" : "bg-ink-400")} />
          </span>
          {labels && p.label && (
            <span className="absolute top-1/2 left-5 -translate-y-1/2 rounded-md bg-void/90 px-2 py-1 text-[0.625rem] whitespace-nowrap text-ink-100 ring-1 ring-white/10">
              {p.label} · <span className="text-signal">sem site</span>
            </span>
          )}
        </span>
      ))}
      <span aria-hidden="true" className="absolute top-1/2 left-1/2 grid size-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-ink-50 shadow-[0_0_0_6px_rgb(244_247_245/0.15)]">
        <span className="size-1.5 rounded-full bg-void" />
      </span>
    </div>
  );
}

/** Passo 1: mapa com filtros. */
export function StepFind() {
  return (
    <div className="relative h-full overflow-hidden rounded-2xl border border-white/8">
      <div className="absolute inset-0">
        <MapMock className="h-full" />
      </div>
      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
        <Chip>Restaurantes</Chip>
        <Chip>Raio 5 km</Chip>
        <Chip on>Só sem site</Chip>
      </div>
      <p className="absolute right-3 bottom-3 rounded-full bg-void/85 px-3 py-1.5 text-[0.6875rem] text-ink-100 ring-1 ring-white/10">
        <span className="font-semibold text-signal">23</span> sem site perto de você
      </p>
    </div>
  );
}

/** Passo 2: a IA trabalhando (as etapas reais). */
export function StepBuild() {
  const steps = [
    { t: "Planejando o visual", s: "paleta, fontes e seções", done: true },
    { t: "Escrevendo os textos", s: "título, cardápio, contato", done: true },
    { t: "Criando as fotos", s: "imagens com IA", done: false },
  ];
  return (
    <div className="grid h-full content-center gap-2.5 rounded-2xl border border-white/8 bg-void/60 p-5">
      {steps.map((s) => (
        <div key={s.t} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5", s.done ? "bg-white/[0.04]" : "bg-signal/10 ring-1 ring-signal/30")}>
          <span className={cn("grid size-6 shrink-0 place-items-center rounded-full", s.done ? "bg-signal text-void" : "border-2 border-signal/30 border-t-signal motion-safe:animate-spin")}>
            {s.done && <Tick className="size-3" />}
          </span>
          <span className="min-w-0">
            <span className="block text-[0.8125rem] font-medium text-ink-50">{s.t}</span>
            <span className="block text-[0.6875rem] text-ink-400">{s.s}</span>
          </span>
        </div>
      ))}
      <div className="mt-1 flex items-center gap-2">
        {["#e0761c", "#ffd27a", "#fff3d9", "#1f1a12"].map((c) => (
          <span key={c} className="size-4 rounded-full ring-1 ring-white/15" style={{ background: c }} />
        ))}
        <span className="ml-auto text-[0.6875rem] text-ink-400">cerca de 1 minuto</span>
      </div>
    </div>
  );
}

/** Passo 3: editar clicando na página (miniatura real do site + inspetor). */
export function StepEdit({ preview }: { preview: ReactNode }) {
  return (
    <div className="relative h-full overflow-hidden rounded-2xl border border-white/8 bg-white">
      {preview}
      <div aria-hidden="true" className="pointer-events-none absolute top-[30%] left-[18%] h-[22%] w-[64%] rounded-md outline-2 outline-offset-2 outline-signal" />
      <div className="absolute right-3 bottom-3 grid w-44 gap-2 rounded-xl bg-void/95 p-3 ring-1 ring-white/10">
        <p className="text-[0.6875rem] font-semibold text-ink-50">Texto · Título</p>
        <div className="flex items-center gap-2 text-[0.625rem] text-ink-400">
          Tamanho
          <span className="h-1 flex-1 rounded-full bg-white/10">
            <span className="block h-full w-2/3 rounded-full bg-signal" />
          </span>
        </div>
        <div className="flex gap-1.5">
          {["#c24f66", "#43252a", "#f2b6c0", "#fff8f6"].map((c, i) => (
            <span key={c} className={cn("size-4 rounded-full ring-1", i === 0 ? "ring-signal ring-offset-1 ring-offset-void" : "ring-white/15")} style={{ background: c }} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Passo 4: publicar e mandar a proposta. */
export function StepPublish() {
  const options = [
    { t: "Hospedagem FORGE", s: "no ar na hora, endereço próprio", on: true },
    { t: "Vercel ou Cloudflare", s: "baixe o site em .zip", on: false },
  ];
  return (
    <div className="grid h-full content-center gap-2.5 rounded-2xl border border-white/8 bg-void/60 p-5">
      <p className="text-[0.75rem] font-semibold text-ink-50">Publicar o site</p>
      {options.map((o) => (
        <div key={o.t} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 ring-1", o.on ? "bg-signal/10 ring-signal/40" : "bg-white/[0.03] ring-white/8")}>
          <span className={cn("grid size-4 shrink-0 place-items-center rounded-full border-2", o.on ? "border-signal" : "border-ink-500")}>{o.on && <span className="size-1.5 rounded-full bg-signal" />}</span>
          <span className="min-w-0">
            <span className="block text-[0.8125rem] font-medium text-ink-50">{o.t}</span>
            <span className="block text-[0.6875rem] text-ink-400">{o.s}</span>
          </span>
        </div>
      ))}
      <div className="mt-1 flex items-start gap-2.5 rounded-xl bg-white/[0.04] p-3">
        <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-ink-800">
          <LogoMark size={11} />
        </span>
        <p className="text-[0.6875rem] leading-snug text-ink-200">
          <span className="font-semibold text-ink-50">Agente FORGE:</span> proposta e mensagem do WhatsApp prontas para enviar.
        </p>
      </div>
    </div>
  );
}

// ── telas da plataforma (vitrine com abas) ───────────────────────────────

const LEADS = [
  { name: "Pastel do Zé", meta: "Restaurante · 350 m", phone: true, site: false },
  { name: "Cantina Bella Nonna", meta: "Restaurante · 900 m", phone: true, site: false },
  { name: "Sabor da Terra", meta: "Restaurante · 1,4 km", phone: true, site: true },
  { name: "Cozinha da Vó Lena", meta: "Restaurante · 1,9 km", phone: true, site: false },
  { name: "Empório Sul", meta: "Restaurante · 2,3 km", phone: false, site: false },
];

function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("border-white/8 bg-ink-950", className)}>{children}</div>;
}

const Label = ({ children }: { children: ReactNode }) => <p className="font-mono text-[0.5625rem] tracking-[0.14em] text-ink-500 uppercase">{children}</p>;

export function ProspectMock() {
  return (
    <div className="grid h-full md:grid-cols-[210px_1fr_270px]">
      <Panel className="hidden gap-4 border-r p-4 md:grid md:content-start">
        <Label>Nicho</Label>
        <p className="-mt-2 border border-white/10 px-3 py-2 text-[0.75rem] text-ink-100">Restaurantes</p>
        <Label>Perto de</Label>
        <p className="-mt-2 border border-white/10 px-3 py-2 text-[0.75rem] text-ink-100">Centro, sua cidade</p>
        <Label>Raio · 5 km</Label>
        <span className="-mt-2 h-1 bg-white/10">
          <span className="block h-full w-1/3 bg-signal" />
        </span>
        <p className="bg-signal py-2 text-center text-[0.75rem] font-semibold text-void">Buscar empresas</p>
        <p className="text-[0.625rem] leading-relaxed text-ink-500">Usou 2 requisições · 98 restantes no mês</p>
      </Panel>
      <MapMock className="min-h-56" />
      <Panel className="grid content-start gap-1 border-l p-3 max-md:border-t md:border-t-0">
        <div className="flex items-center justify-between px-1 pb-2">
          <p className="text-[0.75rem] font-semibold text-ink-50">23 empresas</p>
          <span className="rounded-full bg-signal/10 px-2 py-0.5 text-[0.625rem] text-signal">Só sem site</span>
        </div>
        {LEADS.map((l, i) => (
          <div key={l.name} className={cn("grid gap-2 px-2.5 py-2.5", i === 0 ? "bg-white/[0.05]" : "border-t border-white/[0.05]")}>
            <div className="flex items-start justify-between gap-2">
              <span className="min-w-0">
                <span className="block truncate text-[0.75rem] font-medium text-ink-50">{l.name}</span>
                <span className="block text-[0.625rem] text-ink-400">{l.meta}</span>
              </span>
              <span className={cn("shrink-0 px-1.5 py-0.5 text-[0.5625rem] font-semibold", l.site ? "bg-white/[0.06] text-ink-400" : "bg-signal/15 text-signal")}>{l.site ? "Tem site" : "Sem site"}</span>
            </div>
            {i === 0 && (
              <div className="flex gap-1.5">
                <span className="flex-1 bg-signal py-1.5 text-center text-[0.625rem] font-semibold text-void">Começar a produzir</span>
                <span className="border border-white/10 px-2 py-1.5 text-[0.625rem] text-ink-200">Ligar</span>
              </div>
            )}
          </div>
        ))}
      </Panel>
    </div>
  );
}

export function EditorMock({ preview }: { preview: ReactNode }) {
  const sections = ["Abertura", "Destaques", "Cardápio", "Sobre", "Contato", "Chamada final", "Rodapé"];
  return (
    <div className="grid h-full grid-rows-[auto_1fr]">
      <div className="flex items-center gap-3 border-b border-white/8 bg-ink-950 px-4 py-2.5">
        <span className="min-w-0">
          <span className="block truncate text-[0.75rem] font-semibold text-ink-50">Doce Encanto</span>
          <span className="flex items-center gap-1.5 text-[0.5625rem] text-ink-500">
            <Dot /> Salvo
          </span>
        </span>
        <span className="mx-auto hidden gap-1 border border-white/10 p-0.5 sm:flex">
          {["▭", "▯", "▫"].map((d, i) => (
            <span key={d} className={cn("grid size-6 place-items-center text-[0.625rem]", i === 0 ? "bg-white/10 text-ink-50" : "text-ink-500")}>
              {d}
            </span>
          ))}
        </span>
        <span className="hidden text-[0.6875rem] text-ink-300 md:inline">✦ Gerar com IA</span>
        <span className="ml-auto bg-signal px-3 py-1.5 text-[0.6875rem] font-semibold text-void sm:ml-0">Publicar</span>
      </div>
      <div className="grid min-h-0 md:grid-cols-[170px_1fr_200px]">
        <Panel className="hidden content-start gap-0.5 border-r p-2.5 md:grid">
          <Label>Seções</Label>
          {sections.map((s, i) => (
            <span key={s} className={cn("mt-1 px-2.5 py-2 text-[0.6875rem]", i === 0 ? "bg-white/[0.07] text-ink-50" : "text-ink-300")}>
              {s}
            </span>
          ))}
        </Panel>
        <div className="relative min-h-0 overflow-hidden bg-ink-900 p-3 md:p-5">
          <div className="relative h-full overflow-hidden bg-white shadow-2xl">
            {preview}
            <div aria-hidden="true" className="pointer-events-none absolute top-[33%] left-1/2 h-[18%] w-[70%] -translate-x-1/2 outline-2 outline-offset-4 outline-signal" />
          </div>
        </div>
        <Panel className="hidden content-start gap-3 border-l p-3.5 md:grid">
          <Label>Editar o site</Label>
          <p className="text-[0.6875rem] leading-relaxed text-ink-300">Clique em qualquer texto para escrever direto nele.</p>
          <Label>Texto · Título</Label>
          <div className="grid grid-cols-3 gap-1">
            {["P", "M", "G"].map((s, i) => (
              <span key={s} className={cn("py-1 text-center text-[0.625rem]", i === 2 ? "bg-white/10 text-ink-50" : "border border-white/10 text-ink-400")}>
                {s}
              </span>
            ))}
          </div>
          <div className="flex gap-1.5">
            {["#c24f66", "#43252a", "#f2b6c0", "#fff8f6"].map((c) => (
              <span key={c} className="size-5 ring-1 ring-white/15" style={{ background: c }} />
            ))}
          </div>
          <p className="border border-warn/40 bg-warn/5 p-2.5 text-[0.625rem] leading-relaxed text-ink-200">Antes de publicar, confirme os dados com o dono.</p>
        </Panel>
      </div>
    </div>
  );
}

export function AgentMock() {
  const convs = ["Proposta Pastel do Zé", "Roteiro de abordagem", "Preço de hospedagem", "Stack para meu SaaS"];
  return (
    <div className="grid h-full md:grid-cols-[200px_1fr]">
      <Panel className="hidden content-start gap-1 border-r p-3 md:grid">
        <p className="mb-2 border border-signal/50 bg-signal/10 py-2 text-center text-[0.6875rem] font-semibold text-signal">+ Nova conversa</p>
        {convs.map((c, i) => (
          <span key={c} className={cn("truncate px-2.5 py-2 text-[0.6875rem]", i === 0 ? "bg-white/[0.07] text-ink-50" : "text-ink-300")}>
            {c}
          </span>
        ))}
      </Panel>
      <div className="grid min-h-0 grid-rows-[1fr_auto] bg-ink-950/60">
        <div className="grid content-start gap-4 overflow-hidden p-4 md:p-6">
          <p className="ml-auto max-w-[80%] border border-white/10 bg-ink-900 px-3.5 py-2.5 text-[0.75rem] text-ink-100">
            Monte uma proposta de site para o Pastel do Zé, com preço e mensagem para mandar no WhatsApp.
          </p>
          <div className="grid gap-2.5">
            <p className="flex items-center gap-2 font-mono text-[0.5625rem] tracking-[0.14em] text-signal uppercase">
              <Dot /> Agente FORGE
            </p>
            <p className="text-[0.875rem] font-semibold text-ink-50">Proposta · Pastel do Zé</p>
            <ul className="grid gap-1.5 text-[0.75rem] text-ink-200">
              {["Site completo com cardápio e WhatsApp", "Endereço próprio e hospedagem", "Ajustes de texto e fotos por 30 dias"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <span className="grid size-3.5 place-items-center border border-signal">
                    <span className="size-1.5 bg-signal" />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
            <div className="grid grid-cols-[1fr_auto] border border-white/10 text-[0.6875rem]">
              <span className="bg-ink-900 px-3 py-1.5 font-semibold text-ink-100">Item</span>
              <span className="bg-ink-900 px-3 py-1.5 font-semibold text-ink-100">Sugestão</span>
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
        <div className="flex items-center gap-2 border-t border-white/8 p-3">
          <span className="flex-1 border border-white/10 px-3 py-2 text-[0.6875rem] text-ink-500">Pergunte, peça um plano, cole um erro…</span>
          <span className="bg-signal px-3 py-2 text-[0.6875rem] font-semibold text-void">Enviar</span>
        </div>
      </div>
    </div>
  );
}

export function DashboardMock({ sites }: { sites: { name: string; label: string; node: ReactNode }[] }) {
  const stats = [
    { l: "Prospecção este mês", v: "34", m: "/100", p: 34 },
    { l: "Sites criados hoje", v: "1", m: "/2", p: 50 },
    { l: "Sites no ar", v: "3", m: "/5", p: 60 },
  ];
  const steps = [
    { t: "Escolher um plano", d: true },
    { t: "Encontrar um cliente na prospecção", d: true },
    { t: "Criar um site com IA", d: true },
    { t: "Confirmar os dados com o dono", d: false },
  ];
  return (
    <div className="grid h-full content-start gap-4 overflow-hidden bg-ink-950/60 p-4 md:p-6">
      <div className="flex items-center justify-between gap-3 border border-white/8 bg-ink-950 p-4">
        <span>
          <span className="block text-[1.125rem] font-semibold tracking-tight text-ink-50">Olá, Ana.</span>
          <span className="block text-[0.6875rem] text-ink-400">Plano Forge · próximo passo: confirmar os dados com o dono.</span>
        </span>
        <span className="hidden bg-signal px-3 py-2 text-[0.6875rem] font-semibold text-void sm:block">Abrir projetos</span>
      </div>
      <div className="grid grid-cols-3 gap-px border border-white/8 bg-white/8">
        {stats.map((s) => (
          <div key={s.l} className="grid gap-2 bg-ink-950 p-3">
            <span className="font-mono text-[0.5rem] tracking-[0.12em] text-ink-500 uppercase">{s.l}</span>
            <span className="text-[1.25rem] font-semibold text-ink-50">
              {s.v}
              <span className="text-[0.75rem] text-ink-500">{s.m}</span>
            </span>
            <span className="h-0.5 bg-white/10">
              <span className="block h-full bg-signal" style={{ width: `${s.p}%` }} />
            </span>
          </div>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
        <div className="grid grid-cols-2 content-start gap-3">
          {sites.map((s) => (
            <div key={s.name} className="overflow-hidden border border-white/8 bg-ink-950">
              <div className="relative aspect-[16/10] overflow-hidden bg-white">{s.node}</div>
              <div className="flex items-center justify-between gap-2 p-2.5">
                <span className="min-w-0">
                  <span className="block truncate text-[0.6875rem] font-medium text-ink-50">{s.name}</span>
                  <span className="block text-[0.5625rem] text-ink-500">{s.label}</span>
                </span>
                <span className="flex items-center gap-1 text-[0.5625rem] text-signal">
                  <Dot /> No ar
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="hidden border border-white/8 bg-ink-950 md:block">
          {steps.map((s, i) => (
            <div key={s.t} className="flex items-center gap-3 border-b border-white/[0.05] p-3 last:border-0">
              <span className={cn("grid size-5 shrink-0 place-items-center rounded-full text-[0.5625rem]", s.d ? "bg-signal text-void" : "border border-signal text-signal")}>{s.d ? <Tick /> : i + 1}</span>
              <span className={cn("text-[0.6875rem]", s.d ? "text-ink-500 line-through" : "text-ink-50")}>{s.t}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="grid gap-2.5 border border-white/8 bg-ink-950 p-4">
        <Label>Pergunte ao Agente FORGE</Label>
        <div className="flex gap-2">
          <span className="flex-1 truncate border border-white/10 bg-void px-3 py-2 text-[0.6875rem] text-ink-400">Ex.: monte uma proposta de site para uma pizzaria do bairro</span>
          <span className="bg-signal px-3 py-2 text-[0.6875rem] font-semibold text-void">Perguntar</span>
        </div>
      </div>
    </div>
  );
}
