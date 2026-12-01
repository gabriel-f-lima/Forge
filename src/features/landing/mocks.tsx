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

// ── mapa da prospecção ───────────────────────────────────────────────────

/** Pinos num quadrado centrado (0–100); o raio da busca é o círculo de 35 em volta do centro. */
const PINS = [
  { x: 33, y: 36, on: true, label: "Lume Pizzaria" },
  { x: 45, y: 61, on: true, label: "Osteria Fiori" },
  { x: 66, y: 27, on: false },
  { x: 71, y: 72, on: true },
  { x: 34, y: 77, on: false },
  { x: 61, y: 46, on: true },
  { x: 21, y: 53, on: true },
  { x: 88, y: 42, on: false },
  { x: 9, y: 22, on: false },
  { x: 92, y: 80, on: false },
];

/**
 * Mapa da prospecção. O raio da busca é sempre um círculo: mede pelo lado menor do mapa
 * (unidades de contêiner), e os pinos ficam num quadrado centrado do mesmo tamanho.
 */
export function MapMock({ className, labels = true }: { className?: string; labels?: boolean }) {
  return (
    <div className={cn("relative overflow-hidden bg-[#06100a] [container-type:size]", className)}>
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(rgb(255_255_255/0.035)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.035)_1px,transparent_1px)] bg-[size:28px_28px]" />
      <svg aria-hidden="true" viewBox="0 0 400 260" preserveAspectRatio="none" className="absolute inset-0 size-full text-white/[0.09]">
        <path d="M-10 80 C 80 60, 140 120, 230 100 S 360 40, 420 70" fill="none" stroke="currentColor" strokeWidth="7" />
        <path d="M60 -10 C 90 80, 70 170, 120 270" fill="none" stroke="currentColor" strokeWidth="5" />
        <path d="M250 -10 C 240 90, 300 160, 280 270" fill="none" stroke="currentColor" strokeWidth="5" />
        <path d="M-10 200 C 120 180, 220 230, 420 190" fill="none" stroke="currentColor" strokeWidth="4" />
      </svg>
      <div className="absolute top-1/2 left-1/2 size-[min(100cqw,100cqh)] -translate-x-1/2 -translate-y-1/2">
        <div aria-hidden="true" className="absolute inset-[15%] rounded-full border border-dashed border-signal/40 bg-signal/[0.05]" />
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
        {["#a8532c", "#e2b48c", "#faf5ee", "#2e2018"].map((c) => (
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
      <SelectedTitle>{preview}</SelectedTitle>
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
  { name: "Lume Pizzaria", meta: "Pizzaria · 350 m", phone: true, site: false },
  { name: "Osteria Fiori", meta: "Restaurante · 900 m", phone: true, site: false },
  { name: "Bistrô Alecrim", meta: "Restaurante · 1,4 km", phone: true, site: true },
  { name: "Casa Sálvia", meta: "Restaurante · 1,9 km", phone: true, site: false },
  { name: "Mercado Origem", meta: "Empório · 2,3 km", phone: false, site: false },
];

function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("min-w-0 border-white/[0.06] bg-[#070908]", className)}>{children}</div>;
}

const Label = ({ children }: { children: ReactNode }) => <p className="text-[0.5625rem] font-semibold tracking-[0.14em] text-ink-500 uppercase">{children}</p>;

/** Botão FORGE em miniatura (mesma placa chanfrada do botão real). */
const MiniButton = ({ children, className, line = false }: { children: ReactNode; className?: string; line?: boolean }) => (
  <span className={cn("btn-forge px-3 py-1.5 text-[0.625rem] [--cut:5px]", line && "btn-line font-medium", className)}>{children}</span>
);

export function ProspectMock() {
  return (
    <div className="grid h-full min-w-0 grid-cols-1 grid-rows-[minmax(14rem,1fr)_auto] md:grid-cols-[210px_minmax(0,1fr)_270px] md:grid-rows-1">
      <Panel className="hidden gap-4 border-r p-4 md:grid md:content-start">
        <Label>Nicho</Label>
        <p className="-mt-2 rounded-xl border border-white/10 px-3 py-2 text-[0.75rem] text-ink-100">Restaurantes</p>
        <Label>Perto de</Label>
        <p className="-mt-2 rounded-xl border border-white/10 px-3 py-2 text-[0.75rem] text-ink-100">Centro, sua cidade</p>
        <Label>Raio · 5 km</Label>
        <span className="-mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
          <span className="block h-full w-1/3 rounded-full bg-signal" />
        </span>
        <MiniButton className="flex w-full py-2 text-[0.75rem]">Buscar empresas</MiniButton>
        <p className="text-[0.625rem] leading-relaxed text-ink-500">Usou 2 requisições · 98 restantes no mês</p>
      </Panel>
      <MapMock className="min-h-56" />
      <Panel className="grid content-start gap-1.5 p-3 max-md:border-t md:border-l">
        <div className="flex items-center justify-between gap-2 px-1 pb-1.5">
          <p className="text-[0.75rem] font-semibold text-ink-50">23 empresas</p>
          <span className="shrink-0 rounded-full bg-signal/10 px-2 py-0.5 text-[0.625rem] text-signal">Só sem site</span>
        </div>
        {LEADS.map((l, i) => (
          <div key={l.name} className={cn("grid min-w-0 gap-2 rounded-xl px-2.5 py-2.5", i === 0 ? "bg-white/[0.05] ring-1 ring-white/10" : "", i > 2 && "max-md:hidden")}>
            <div className="flex min-w-0 items-start justify-between gap-2">
              <span className="min-w-0">
                <span className="block truncate text-[0.75rem] font-medium text-ink-50">{l.name}</span>
                <span className="block truncate text-[0.625rem] text-ink-400">{l.meta}</span>
              </span>
              <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[0.5625rem] font-semibold", l.site ? "bg-white/[0.06] text-ink-400" : "bg-signal/15 text-signal")}>{l.site ? "Tem site" : "Sem site"}</span>
            </div>
            {i === 0 && (
              <div className="flex gap-1.5">
                <MiniButton className="flex-1 py-1.5">Começar a produzir</MiniButton>
                <MiniButton line className="py-1.5">
                  Ligar
                </MiniButton>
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
    <div className="grid h-full min-w-0 grid-cols-1 grid-rows-[auto_minmax(0,1fr)]">
      <div className="flex min-w-0 items-center gap-3 border-b border-white/[0.06] bg-[#070908] px-4 py-2.5">
        <span className="min-w-0">
          <span className="block truncate text-[0.75rem] font-semibold text-ink-50">Maison Clara</span>
          <span className="flex items-center gap-1.5 text-[0.5625rem] text-ink-500">
            <Dot /> Salvo
          </span>
        </span>
        <span className="mx-auto hidden gap-1 rounded-full border border-white/10 p-0.5 sm:flex" aria-hidden="true">
          {[
            [12, 8],
            [9, 11],
            [6, 11],
          ].map(([w, h], i) => (
            <span key={i} className={cn("grid size-6 place-items-center rounded-full", i === 0 ? "bg-white/10 text-ink-50" : "text-ink-500")}>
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
            <p className="flex items-center gap-2 text-[0.5625rem] font-semibold tracking-[0.14em] text-signal uppercase">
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
          <span className="min-w-0 flex-1 truncate rounded-xl border border-white/10 px-3 py-2 text-[0.6875rem] text-ink-500">Pergunte, peça um plano, cole um erro…</span>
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
          <p className="flex items-center gap-2 text-[0.5625rem] font-semibold tracking-[0.18em] text-signal uppercase">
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
          <span className="min-w-0 flex-1 truncate text-[0.6875rem] text-ink-500">Ex.: proposta de site para uma pizzaria</span>
          <MiniButton className="py-2 text-[0.6875rem]">Perguntar</MiniButton>
        </div>
      </div>

      <div className="grid min-w-0 grid-cols-2 gap-2 md:grid-cols-3 md:gap-3">
        {stats.map((s, i) => (
          <div key={s.l} className={cn("card-glass grid min-w-0 gap-2 rounded-2xl p-3", i === 2 && "max-md:hidden")}>
            <span className="truncate text-[0.625rem] text-ink-300">{s.l}</span>
            <span className="font-headline text-[1.5rem] text-ink-50">
              {s.v}
              <span className="text-[0.875rem] text-ink-500"> {s.m}</span>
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
                  <span className="block truncate text-[0.5625rem] text-ink-500">{s.label}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1 rounded-full bg-signal/12 px-1.5 py-0.5 text-[0.5625rem] text-signal">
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
                <span className={cn("grid size-4.5 shrink-0 place-items-center rounded-full text-[0.5625rem]", s.d ? "bg-signal text-void" : i === 3 ? "border border-signal text-signal" : "border border-white/15 text-ink-500")}>
                  {s.d ? <Tick /> : i + 1}
                </span>
                <span className={cn("truncate text-[0.6875rem]", s.d ? "text-ink-500 line-through" : "text-ink-50")}>{s.t}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
