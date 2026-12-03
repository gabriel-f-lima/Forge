"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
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
    const budget = Math.max(0, d.site.limits.ai_images_per_site - d.site.aiImages - 1); // guarda 1 para trocar depois
    const queue = d.aiImages ? imageQueue(doc).slice(0, budget) : [];
    if (!queue.length) return patch({ step: "done" });
    const total = queue.length; // a fila vai sendo consumida pelos dois trabalhadores
    setState((s) => (s ? { ...s, step: "images", images: { done: 0, total, failed: 0 } } : s));
    let used = d.site.aiImages;
    let stop = false;
    const worker = async () => {
      while (queue.length && !stop) {
        const node = queue.shift()!;
        const res = await generateImageAction(d.site.id, node.role, node.prompt);
        if (res.ok) {
          used++;
          ref.current.patchSite({ aiImages: used });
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
      // o servidor aceitou: a geração já conta no limite do site, mesmo se a IA falhar depois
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
          if (typeof event.error === "string") return patch({ error: event.error });
          if (event.done && event.doc) finished = { doc: event.doc as SiteDoc, revision: Number(event.revision) };
          else if (typeof event.step === "string")
            patch({
              step: event.step as Step,
              ...(typeof event.concept === "string" ? { concept: event.concept, palette: String(event.palette ?? ""), fonts: String(event.fonts ?? "") } : {}),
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
  { id: ["brief"], label: "Planejando o site", detail: "A IA estuda o negócio, escolhe o estilo e define o conceito e a ordem das seções." },
  { id: ["content", "save"], label: "Escrevendo e montando a página", detail: "Uma segunda IA escreve os textos seguindo esse plano." },
  { id: ["images"], label: "Criando as fotos", detail: "Cada foto aparece no site assim que fica pronta." },
];
const ORDER: Step[] = ["brief", "content", "save", "images", "done"];
/** Depois das fotos, "save" é só o salvamento final: conta como fotos. */
const position = (s: GenState) => (s.step === "save" && s.images.total > 0 ? ORDER.indexOf("images") : ORDER.indexOf(s.step));

export function GenerationOverlay() {
  const { generation: g, openDialog } = useEditor();
  const s = g.state;
  // pronto: some sozinho depois de um instante
  useEffect(() => {
    if (s?.step !== "done" || s.error) return;
    const t = setTimeout(() => g.dismiss(), s.minimized ? 2500 : 4000);
    return () => clearTimeout(t);
  }, [s?.step, s?.error, s?.minimized, g]);
  if (!s) return null;
  const at = position(s);

  if (s.minimized && !s.error) {
    return (
      <button
        type="button"
        onClick={() => g.minimize(false)}
        className="absolute bottom-20 left-4 z-50 flex items-center gap-3 border border-signal/50 bg-ink-950 px-4 py-2.5 text-[0.8125rem] text-ink-50 shadow-xl lg:bottom-6"
      >
        {s.step === "done" ? <Icon name="check" className="text-signal" /> : <span className="size-3 animate-spin rounded-full border-2 border-signal border-t-transparent" />}
        {s.step === "done" ? "Site pronto" : s.step === "images" ? `Criando fotos · ${s.images.done} de ${s.images.total}` : "Gerando o site…"}
      </button>
    );
  }

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-void/70 p-4 backdrop-blur-[2px]">
      <div role="dialog" aria-label="Gerando o site com IA" className="w-full max-w-md border border-ink-700 bg-ink-950 p-6 shadow-[0_30px_100px_-20px_rgb(0_0_0/0.9)]">
        <p className="flex items-center gap-2 text-[0.75rem] font-medium text-signal">
          <Icon name="sparkles" size={15} />
          {s.error ? "Não deu certo" : s.step === "done" ? "Pronto" : "Gerando com IA"}
        </p>
        <h2 className="mt-2 text-xl font-semibold text-ink-50">{s.error ? "A geração parou" : s.step === "done" ? "Seu site está pronto" : "Criando o seu site"}</h2>

        <ol className="mt-6 grid gap-4">
          {STEPS.map((step) => {
            const first = ORDER.indexOf(step.id[0]);
            const last = ORDER.indexOf(step.id[step.id.length - 1]);
            const state = s.error && at >= first && at <= last ? "error" : at > last ? "done" : at >= first ? "active" : "todo";
            return (
              <li key={step.label} className="flex gap-3">
                <span
                  className={cn(
                    "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border text-[0.6875rem]",
                    state === "done" && "border-signal bg-signal text-void",
                    state === "active" && "border-signal text-signal",
                    state === "todo" && "border-ink-700 text-ink-400",
                    state === "error" && "border-danger text-danger",
                  )}
                >
                  {state === "done" ? <Icon name="check" size={13} /> : state === "active" ? <span className="size-2.5 animate-spin rounded-full border-2 border-current border-t-transparent" /> : state === "error" ? "!" : ""}
                </span>
                <div className="min-w-0">
                  <p className={cn("text-[0.875rem] font-medium", state === "todo" ? "text-ink-400" : "text-ink-50")}>
                    {step.label}
                    {step.id[0] === "images" && s.images.total > 0 && ` · ${s.images.done} de ${s.images.total}`}
                  </p>
                  {state === "active" && <p className="mt-0.5 text-[0.75rem] leading-relaxed text-ink-400">{step.detail}</p>}
                </div>
              </li>
            );
          })}
        </ol>

        {s.concept && (
          <div className="mt-6 border-l-2 border-signal/60 bg-ink-900 px-4 py-3">
            <p className="text-[0.6875rem] font-medium text-ink-400">Direção criativa</p>
            <p className="mt-1 text-[0.8125rem] leading-relaxed text-ink-100">“{s.concept}”</p>
            {s.style && (
              <p data-gen-style className="mt-2.5 text-[0.75rem] leading-relaxed text-ink-200">
                <span className="font-medium text-signal">Estilo {s.style}</span>
                {s.styleReason ? ` · ${s.styleReason}` : ""}
              </p>
            )}
            {(s.palette || s.fonts) && <p className="mt-2 text-[0.6875rem] text-ink-400">{[s.palette && `Paleta ${s.palette}`, s.fonts && `Fontes ${s.fonts}`].filter(Boolean).join(" · ")}</p>}
          </div>
        )}

        {s.error && (
          <div className="mt-5">
            <Note tone="error">{s.error}</Note>
          </div>
        )}
        {s.step === "done" && s.images.failed > 0 && (
          <div className="mt-5">
            <Note tone="warn">{s.images.failed} foto(s) não puderam ser criadas. Selecione o espaço vazio e gere de novo ou envie uma foto.</Note>
          </div>
        )}

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          {s.error ? (
            <>
              <Button onClick={g.dismiss}>Fechar</Button>
              <Button
                tone="primary"
                onClick={() => {
                  g.dismiss();
                  openDialog("generate");
                }}
              >
                Tentar de novo
              </Button>
            </>
          ) : s.step === "done" ? (
            <Button tone="primary" onClick={g.dismiss}>
              Ver o site
            </Button>
          ) : (
            s.step === "images" && <Button onClick={() => g.minimize(true)}>Continuar editando</Button>
          )}
        </div>
      </div>
    </div>
  );
}

export function GenerateDialog() {
  const { site, ai, generation, closeDialog } = useEditor();
  const [notes, setNotes] = useState("");
  const [style, setStyle] = useState<StyleChoice>("auto");
  const left = Math.max(0, site.limits.ai_text_per_site - site.aiTextRuns);
  const images = Math.max(0, site.limits.ai_images_per_site - site.aiImages - 1);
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
            {ai.images ? (images > 0 ? `Depois, até ${images} fotos são criadas para o site.` : "O limite de fotos com IA deste site já foi usado; envie as suas.") : "As fotos com IA ainda não estão disponíveis; envie as suas."}
          </li>
          <li className="flex items-start gap-2">
            <Icon name="alert" size={15} className="mt-0.5 text-warn" />
            Substitui as seções atuais. Os dados do negócio continuam e dá para desfazer.
          </li>
        </ul>
        <p className="mt-4 text-[0.75rem] text-ink-400">
          {left > 0 ? `${left} de ${site.limits.ai_text_per_site} gerações restantes neste site.` : "Você já usou todas as gerações deste site."}
        </p>
      </Field>
    </Dialog>
  );
}
