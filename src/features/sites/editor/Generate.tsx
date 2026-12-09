"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Button as ForgeButton } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";
import { generateImageAction } from "../actions";
import { findNode, walk, type ImageNode, type SiteDoc } from "../doc";
import { StylePicker } from "../StylePicker";
import type { StyleChoice } from "../styles";
import type { EditorSite } from "./SiteEditor";
import { useEditor } from "./SiteEditor";
import { Button, Dialog, Field, Icon, inputClass, Note } from "./ui";

type Step = "brief" | "content" | "save" | "images" | "done";

interface GenState {
  step: Step;
  concept?: string;
  palette?: string;
  fonts?: string;
  colors?: string[];
  sections?: number;
  style?: string;
  styleReason?: string;
  error?: string;
  images: { done: number; total: number; failed: number };
  minimized: boolean;
}

export interface Generation {
  state: GenState | null;
  running: boolean;
  start: (notes: string, style?: StyleChoice) => void;
  minimize: (v: boolean) => void;
  dismiss: () => void;
}

interface Deps {
  site: EditorSite;
  patchSite: (p: Partial<EditorSite>) => void;
  flush: () => Promise<boolean>;
  revision: () => number;
  replaceDoc: (doc: SiteDoc, revision: number) => void;
  update: (fn: (d: SiteDoc) => void) => void;
  notify: (text: string, tone?: "ok" | "error") => void;
  docRef: RefObject<SiteDoc>;
  aiImages: boolean;
  reloadImages: () => Promise<void>;
}

/** Ordem das fotos: abertura, sobre, galeria, o resto. */
function imageQueue(doc: SiteDoc): ImageNode[] {
  const rank: Record<string, number> = { hero: 0, about: 1, gallery: 2 };
  return doc.sections
    .filter((s) => !s.hidden)
    .sort((a, b) => (rank[a.type] ?? 9) - (rank[b.type] ?? 9))
    .flatMap((s) => [...walk(s)].filter((n): n is ImageNode => n.kind === "image" && !n.src && n.prompt.trim().length >= 8));
}

export function useGeneration(deps: Deps): Generation {
  const [state, setState] = useState<GenState | null>(null);
  const ref = useRef(deps);
  useEffect(() => {
    ref.current = deps;
  });
  const patch = useCallback((p: Partial<GenState>) => setState((s) => (s ? { ...s, ...p } : s)), []);

  const runImages = useCallback(async (doc: SiteDoc) => {
    const d = ref.current;
    // até o limite de fotos por geração, sem passar da cota de fotos do dia (trocar foto depois sai da mesma cota)
    const budget = Math.max(0, Math.min(d.site.limits.ai_images_per_site, d.site.imagesToday.limit - d.site.imagesToday.used));
    const queue = d.aiImages ? imageQueue(doc).slice(0, budget) : [];
    if (!queue.length) return patch({ step: "done" });
    const total = queue.length; // a fila vai sendo consumida pelos dois trabalhadores
    setState((s) => (s ? { ...s, step: "images", images: { done: 0, total, failed: 0 } } : s));
    let used = d.site.aiImages;
    let today = d.site.imagesToday.used;
    let stop = false;
    const worker = async () => {
      while (queue.length && !stop) {
        const node = queue.shift()!;
        const res = await generateImageAction(d.site.id, node.role, node.prompt);
        if (res.ok) {
          used++;
          today++;
          ref.current.patchSite({ aiImages: used, imagesToday: { ...ref.current.site.imagesToday, used: today } });
          ref.current.update((draft) => {
            const n = findNode(draft, node.id)?.node;
            if (n?.kind === "image" && !n.src) n.src = res.path;
          });
          setState((s) => (s ? { ...s, images: { ...s.images, done: s.images.done + 1 } } : s));
        } else {
          setState((s) => (s ? { ...s, images: { ...s.images, failed: s.images.failed + 1 } } : s));
          if (/limite|plano|disponível/i.test(res.error)) {
            stop = true;
            ref.current.notify(res.error, "error");
          }
        }
      }
    };
    await Promise.all([worker(), worker()]);
    patch({ step: "save" });
    // grava já as fotos no rascunho (sem esperar o salvamento automático)
    for (let i = 0; i < 10 && !(await ref.current.flush()); i++) await new Promise((r) => setTimeout(r, 600));
    void ref.current.reloadImages();
    patch({ step: "done" });
  }, [patch]);

  const start = useCallback(
    async (notes: string, style: StyleChoice = "auto") => {
      const d = ref.current;
      setState({ step: "brief", images: { done: 0, total: 0, failed: 0 }, minimized: false });
      if (!(await d.flush())) return patch({ error: "Aguarde salvar as alterações e tente de novo." });
      let res: Response;
      try {
        res = await fetch(`/api/sites/${d.site.id}/generate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ notes, style, revision: d.revision() }) });
      } catch {
        return patch({ error: "Sem conexão. Confira a internet e tente de novo." });
      }
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        return patch({ error: data.error ?? "Não foi possível gerar agora." });
      }
      // o servidor aceitou: a geração conta no limite do site (volta se a IA falhar)
      ref.current.patchSite({ aiTextRuns: ref.current.site.aiTextRuns + 1 });
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let finished: { doc: SiteDoc; revision: number } | null = null;
      for (;;) {
        const { value, done } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          let event: Record<string, unknown>;
          try {
            event = JSON.parse(line);
          } catch {
            continue;
          }
          if (typeof event.error === "string") {
            if (event.refunded === true) ref.current.patchSite({ aiTextRuns: Math.max(0, ref.current.site.aiTextRuns - 1) });
            return patch({ error: event.error });
          }
          if (event.done && event.doc) finished = { doc: event.doc as SiteDoc, revision: Number(event.revision) };
          else if (typeof event.step === "string")
            patch({
              step: event.step as Step,
              ...(typeof event.concept === "string"
                ? {
                    concept: event.concept,
                    palette: String(event.palette ?? ""),
                    fonts: String(event.fonts ?? ""),
                    colors: Array.isArray(event.colors) ? event.colors.filter((c): c is string => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c)).slice(0, 6) : [],
                    sections: typeof event.sections === "number" ? event.sections : undefined,
                  }
                : {}),
              ...(typeof event.style === "string" ? { style: event.style, styleReason: typeof event.styleReason === "string" ? event.styleReason : "" } : {}),
            });
        }
        if (done) break;
      }
      if (!finished) return patch({ error: "A geração foi interrompida. Tente de novo." });
      ref.current.replaceDoc(finished.doc, finished.revision);
      await runImages(finished.doc);
    },
    [runImages, patch],
  );

  const running = !!state && !state.error && state.step !== "done";
  return useMemo(
    () => ({
      state,
      running,
      start: (notes: string, style?: StyleChoice) => void start(notes, style),
      minimize: (v: boolean) => patch({ minimized: v }),
      dismiss: () => setState(null),
    }),
    [state, running, start, patch],
  );
}

const STEPS: { id: Step[]; label: string; detail: string }[] = [
  { id: ["brief"], label: "Planejando o site", detail: "A IA estuda o negócio, define o conceito, a paleta, as fontes e a ordem das seções." },
  { id: ["content", "save"], label: "Escrevendo e montando a página", detail: "Uma segunda IA escreve os textos seguindo esse plano." },
  { id: ["images"], label: "Criando as fotos", detail: "Cada foto aparece no site assim que fica pronta." },
];
const ORDER: Step[] = ["brief", "content", "save", "images", "done"];
/** Depois das fotos, "save" é só o salvamento final: conta como fotos. */
const position = (s: GenState) => (s.step === "save" && s.images.total > 0 ? ORDER.indexOf("images") : ORDER.indexOf(s.step));

/** Segundos desde que a etapa atual começou (a barra anda sozinha enquanto a IA pensa). */
function useStepClock(key: string, running: boolean) {
  const [clock, setClock] = useState({ key, since: 0, now: 0 });
  useEffect(() => {
    if (!running) return;
    const begin = Date.now();
    const id = setInterval(() => setClock({ key, since: begin, now: Date.now() }), 400);
    return () => clearInterval(id);
  }, [key, running]);
  return clock.key === key && clock.since ? (clock.now - clock.since) / 1000 : 0;
}

/** Progresso de 0 a 100: as etapas da IA avançam devagar até perto do teto; as fotos contam uma a uma. */
function progress(s: GenState, seconds: number) {
  const ease = (from: number, to: number, tau: number) => from + (to - from) * (1 - Math.exp(-seconds / tau));
  if (s.step === "done") return 100;
  if (s.step === "brief") return ease(4, 32, 22);
  if (s.step === "images" || (s.step === "save" && s.images.total > 0)) {
    const { done, failed, total } = s.images;
    return s.step === "save" ? 98 : 70 + (28 * (done + failed)) / Math.max(1, total);
  }
  return ease(36, 68, 28); // textos e montagem
}

function Spinner({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("block animate-spin rounded-full border-2 border-current border-t-transparent", className)} />;
}

export function GenerationOverlay() {
  const { generation: g, openDialog } = useEditor();
  const s = g.state;
  // a barra anda sozinha dentro de cada fase; textos e o salvamento antes das fotos são a mesma fase
  const phase = !s ? "" : s.step === "brief" ? "brief" : s.step === "images" || (s.step === "save" && s.images.total > 0) ? `images:${s.images.total}` : s.step;
  const seconds = useStepClock(phase === "save" ? "content" : phase, !!s && !s.error && s.step !== "done");
  // pronto: some sozinho depois de um instante
  useEffect(() => {
    if (s?.step !== "done" || s.error) return;
    const t = setTimeout(() => g.dismiss(), s.minimized ? 2500 : 4000);
    return () => clearTimeout(t);
  }, [s?.step, s?.error, s?.minimized, g]);
  if (!s) return null;
  const at = position(s);
  const done = s.step === "done" && !s.error;
  const pct = Math.round(progress(s, seconds));
  const status = s.error ? "A geração parou." : done ? "Seu site está pronto." : s.step === "images" ? `Criando as fotos: ${s.images.done} de ${s.images.total}.` : s.step === "brief" ? "Planejando o site." : "Escrevendo e montando a página.";

  if (s.minimized && !s.error) {
    return (
      <button
        type="button"
        onClick={() => g.minimize(false)}
        aria-label={done ? "Site pronto. Abrir detalhes da geração" : "Geração em andamento. Abrir detalhes"}
        className="card-3d absolute bottom-20 left-4 z-50 flex items-center gap-3 overflow-hidden rounded-full py-2 pl-2 pr-4 text-[0.8125rem] text-ink-50 lg:bottom-6"
      >
        <span className="tile-3d size-8 rounded-full">{done ? <Icon name="check" size={15} /> : <Spinner className="size-3.5" />}</span>
        <span className="grid gap-1 text-left">
          <span className="font-medium">{done ? "Site pronto" : s.step === "images" ? `Criando fotos · ${s.images.done} de ${s.images.total}` : "Gerando o site…"}</span>
          <span aria-hidden="true" className="bar-3d block h-1 w-36 overflow-hidden rounded-full">
            <span className="block h-full rounded-full transition-[width] duration-700" style={{ width: `${pct}%` }} />
          </span>
        </span>
      </button>
    );
  }

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center overflow-y-auto bg-void/75 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-label="Gerando o site com IA"
        className={cn("card-3d grain relative my-auto w-full max-w-[34rem] overflow-hidden rounded-[28px] p-5 sm:p-7", s.error ? "[--tint:255_92_92]" : "tint-green")}
      >
        <p className="sr-only" role="status">
          {status}
        </p>
        {/* brilho que acompanha o progresso */}
        <span aria-hidden="true" className="pointer-events-none absolute -top-24 left-0 h-48 w-2/3 rounded-full bg-signal/10 blur-3xl transition-transform duration-1000" style={{ transform: `translateX(${Math.round(pct * 0.6)}%)` }} />

        <div className="relative flex items-start gap-4">
          <span className="tile-3d size-12 shrink-0 rounded-2xl">
            {s.error ? <Icon name="alert" size={20} /> : done ? <Icon name="check" size={20} /> : <Icon name="sparkles" size={20} className="motion-safe:animate-pulse" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className={cn("text-[0.6875rem] font-semibold uppercase tracking-[0.16em]", s.error ? "text-danger" : "text-signal")}>{s.error ? "Não deu certo" : done ? "Pronto" : "Gerando com IA"}</p>
            <h2 className="mt-1 text-[1.375rem] font-semibold leading-tight tracking-tight text-ink-50 sm:text-2xl">{s.error ? "A geração parou" : done ? "Seu site está pronto" : "Criando o seu site"}</h2>
          </div>
          <span aria-hidden="true" className="mt-1 font-mono text-[0.8125rem] tabular-nums text-ink-300">
            {pct}%
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Progresso da geração"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          className={cn("bar-3d relative mt-5 h-2 overflow-hidden rounded-full", s.error && "[--tint:255_92_92]")}
        >
          <span className="block h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${pct}%` }} />
        </div>

        <ol className="relative mt-5 grid gap-2">
          {STEPS.map((step, i) => {
            const first = ORDER.indexOf(step.id[0]);
            const last = ORDER.indexOf(step.id[step.id.length - 1]);
            const state = s.error && at >= first && at <= last ? "error" : at > last ? "done" : at >= first ? "active" : "todo";
            const photos = step.id[0] === "images" && s.images.total > 0;
            return (
              <li
                key={step.label}
                data-on={state === "active" ? "" : undefined}
                aria-current={state === "active" ? "step" : undefined}
                className={cn("row-3d flex items-start gap-3.5 rounded-2xl px-3.5 py-3", state === "todo" && "opacity-55", state === "error" && "border-danger/50")}
              >
                <span
                  data-done={state === "done" ? "" : undefined}
                  className={cn("step-3d mt-px size-8 rounded-full text-[0.8125rem]", state === "error" && "text-danger [box-shadow:0_0_0_1px_rgb(255_92_92/0.5)]")}
                >
                  {state === "done" ? <Icon name="check" size={15} /> : state === "active" ? <Spinner className="size-3.5" /> : state === "error" ? "!" : i + 1}
                </span>
                <div className="min-w-0 flex-1 pt-1">
                  <p className={cn("flex flex-wrap items-baseline justify-between gap-x-3 text-[0.875rem] font-medium", state === "todo" ? "text-ink-300" : "text-ink-50")}>
                    <span>{step.label}</span>
                    {photos && (
                      <span className="font-mono text-[0.75rem] tabular-nums text-ink-300">
                        {s.images.done} de {s.images.total}
                      </span>
                    )}
                  </p>
                  {state === "active" && <p className="mt-1 text-[0.75rem] leading-relaxed text-ink-300">{step.detail}</p>}
                  {photos && state === "active" && (
                    <span aria-hidden="true" className="mt-2.5 flex gap-1">
                      {Array.from({ length: s.images.total }, (_, k) => (
                        <i key={k} className={cn("block h-1 flex-1 rounded-full", k < s.images.done ? "bg-signal shadow-[0_0_8px_rgb(45_255_133/0.6)]" : k < s.images.done + s.images.failed ? "bg-warn/70" : "bg-ink-700")} />
                      ))}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ol>

        <section aria-label="Direção criativa" className="well-3d relative mt-4 rounded-2xl p-4">
          <p className="flex items-center gap-2 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-ink-400">
            <Icon name="palette" size={14} className="text-signal" />
            Direção criativa
          </p>
          {s.concept ? (
            <>
              <p className="mt-2.5 text-[0.9375rem] leading-relaxed text-ink-50 [text-wrap:pretty]">“{s.concept}”</p>
              {s.style && (
                <p data-gen-style className="mt-3 text-[0.75rem] leading-relaxed text-ink-300">
                  <span className="chip-3d mr-1.5 inline-flex rounded-full px-2.5 py-0.5 font-medium text-ink-50" data-on="">
                    Estilo {s.style}
                  </span>
                  {s.styleReason}
                </p>
              )}
              {(s.colors?.length || s.palette || s.fonts || s.sections) && (
                <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/5 pt-3.5 text-[0.75rem] text-ink-300">
                  {!!s.colors?.length && (
                    <span className="flex items-center gap-2">
                      <span className="flex -space-x-1.5" aria-hidden="true">
                        {s.colors.map((c, k) => (
                          <i key={k} className="block size-5 rounded-full ring-2 ring-[#070908]" style={{ background: c }} />
                        ))}
                      </span>
                      {s.palette ? `Paleta ${s.palette}` : "Paleta própria"}
                    </span>
                  )}
                  {!s.colors?.length && s.palette && <span>Paleta {s.palette}</span>}
                  {s.fonts && <span>Fontes {s.fonts}</span>}
                  {!!s.sections && <span>{s.sections} seções</span>}
                </div>
              )}
            </>
          ) : s.error ? (
            <p className="mt-2.5 text-[0.8125rem] leading-relaxed text-ink-400">O plano não chegou a ficar pronto.</p>
          ) : (
            <div aria-hidden="true" className="mt-3 grid gap-2">
              <i className="block h-3 w-11/12 animate-pulse rounded-full bg-white/[0.06]" />
              <i className="block h-3 w-3/4 animate-pulse rounded-full bg-white/[0.06] [animation-delay:150ms]" />
              <span className="mt-1.5 flex gap-1.5">
                {[0, 1, 2, 3, 4].map((k) => (
                  <i key={k} className="block size-5 animate-pulse rounded-full bg-white/[0.06]" style={{ animationDelay: `${k * 90}ms` }} />
                ))}
              </span>
            </div>
          )}
        </section>

        {s.error && (
          <div className="relative mt-4">
            <Note tone="error">{s.error}</Note>
          </div>
        )}
        {done && s.images.failed > 0 && (
          <div className="relative mt-4">
            <Note tone="warn">{s.images.failed} foto(s) não puderam ser criadas. Selecione o espaço vazio e gere de novo ou envie uma foto.</Note>
          </div>
        )}

        {(s.error || done || s.step === "images") && (
          <div className="relative mt-6 flex flex-wrap items-center justify-end gap-2.5">
            {s.error ? (
              <>
                <ForgeButton variant="secondary" size="sm" onClick={g.dismiss}>
                  Fechar
                </ForgeButton>
                <ForgeButton
                  size="sm"
                  onClick={() => {
                    g.dismiss();
                    openDialog("generate");
                  }}
                >
                  Tentar de novo
                </ForgeButton>
              </>
            ) : done ? (
              <ForgeButton size="sm" arrow onClick={g.dismiss}>
                Ver o site
              </ForgeButton>
            ) : (
              <>
                <p className="mr-auto text-[0.75rem] text-ink-400">As fotos continuam sendo criadas enquanto você edita.</p>
                <ForgeButton variant="secondary" size="sm" onClick={() => g.minimize(true)}>
                  Continuar editando
                </ForgeButton>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function GenerateDialog() {
  const { site, ai, generation, closeDialog } = useEditor();
  const [notes, setNotes] = useState("");
  const [style, setStyle] = useState<StyleChoice>("auto");
  const left = Math.max(0, site.limits.ai_text_per_site - site.aiTextRuns);
  const images = Math.max(0, Math.min(site.limits.ai_images_per_site, site.imagesToday.limit - site.imagesToday.used));
  return (
    <Dialog
      title="Gerar o site com IA"
      onClose={closeDialog}
      footer={
        <>
          <Button onClick={closeDialog}>Cancelar</Button>
          <Button
            tone="primary"
            icon="sparkles"
            disabled={left <= 0 || generation.running}
            onClick={() => {
              closeDialog();
              generation.start(notes, style);
            }}
          >
            Gerar site
          </Button>
        </>
      }
    >
      <Field>
        <StylePicker niche={site.niche} value={style} onChange={setStyle} square />
      </Field>
      <Field hint="Opcional. A IA usa só o nome e o tipo do negócio; nada é inventado sobre endereço, preços ou depoimentos.">
        <label className="block text-[0.8125rem] font-medium text-ink-200" htmlFor="ai-notes">
          Como você quer o site?
        </label>
        <textarea
          id="ai-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value.slice(0, 500))}
          rows={4}
          placeholder="Ex.: clima de cantina italiana, tons escuros e dourados, foco em reservas para casais"
          className={cn(inputClass, "mt-2")}
        />
      </Field>
      <Field className="pt-0">
        <ul className="grid gap-2 text-[0.8125rem] text-ink-300">
          <li className="flex items-start gap-2">
            <Icon name="check" size={15} className="mt-0.5 text-signal" />
            Uma IA planeja o visual (estilo, conceito, ordem das seções) e outra escreve os textos.
          </li>
          <li className="flex items-start gap-2">
            <Icon name="check" size={15} className="mt-0.5 text-signal" />
            {ai.images ? (images > 0 ? `Depois, até ${images} fotos são criadas para o site (saem da sua cota de fotos de hoje).` : "Sua cota de fotos com IA de hoje acabou; envie as suas ou gere amanhã.") : "As fotos com IA ainda não estão disponíveis; envie as suas."}
          </li>
          <li className="flex items-start gap-2">
            <Icon name="alert" size={15} className="mt-0.5 text-warn" />
            Substitui as seções atuais. Os dados do negócio continuam e dá para desfazer.
          </li>
        </ul>
        <p className="mt-4 text-[0.75rem] text-ink-400">
          {left > 0
            ? "Cada site é gerado com IA uma vez. Depois, ajuste os textos e as fotos direto no editor. Se a IA falhar, a geração volta."
            : "Este site já foi gerado com IA. Ajuste os textos e as fotos direto no editor."}
        </p>
      </Field>
    </Dialog>
  );
}
