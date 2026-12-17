"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { routes } from "@/config/site";
import { useMediaQuery } from "@/lib/hooks/useMediaQuery";
import { segmentClass } from "@/components/ui/Chip";
import { cn } from "@/lib/utils/cn";
import type { SiteImage } from "../actions";
import { listImagesAction } from "../actions";
import { cleanText, findNode, LAYOUTS, MAX, MOTION_PLANS, SECTION_LABELS, type SiteDoc } from "../doc";
import { SiteView } from "../SiteView";
import { siteFontVariables } from "../fonts";
import { AddSectionDialog, LibraryDialog, PublishDialog, SettingsDialog } from "./dialogs";
import { StylesDialog } from "./StylesDialog";
import { GenerateDialog, GenerationOverlay, useGeneration, type Generation } from "./Generate";
import { useHeroVideo, type HeroVideoApi, type VideoJobState } from "./HeroVideo";
import { Inspector } from "./Inspector";
import { LeftPanel } from "./LeftPanel";
import { duplicateNode, duplicateSection, moveNode, moveSection, removeNode, removeSection } from "./mutations";
import { Button, Icon, IconButton } from "./ui";
import type { StyleChoice } from "../styles";

export interface EditorSite {
  id: string;
  revision: number;
  role: "owner" | "editor";
  /** Plano do dono do site (define as animações e os limites). */
  plan: string | null;
  userId: string;
  niche: string | null;
  slug: string | null;
  publishedAt: string | null;
  publishedNumber: number | null;
  aiTextRuns: number;
  aiImages: number;
  /** Fotos com IA de hoje de quem está editando (gerar o site e trocar foto saem daqui). */
  imagesToday: { used: number; limit: number };
  limits: { ai_images_per_site: number; ai_text_per_site: number; max_published: number };
  /** Vídeos da abertura do mês de quem está editando e o último pedido do site. */
  video: VideoJobState | null;
}

export type DialogName = "add" | "settings" | "publish" | "library" | "generate" | "styles";
export type SettingsTab = "business" | "team" | "versions";
type SaveState = "saved" | "dirty" | "saving" | "error" | "conflict";
type ToastAction = { label: string; run: () => void };

interface EditorApi {
  site: EditorSite;
  patchSite: (patch: Partial<EditorSite>) => void;
  doc: SiteDoc;
  /** Altera o documento (com desfazer). `merge` junta alterações seguidas do mesmo controle. */
  update: (fn: (draft: SiteDoc) => void, merge?: string) => void;
  /** Troca o documento por um que o servidor já salvou (IA, restaurar versão). */
  replaceDoc: (doc: SiteDoc, revision: number) => void;
  selectedId: string | null;
  select: (id: string | null, scroll?: boolean) => void;
  imageBase: string;
  ai: { text: boolean; images: boolean; video: boolean };
  flush: () => Promise<boolean>;
  revision: () => number;
  notify: (text: string, tone?: "ok" | "error", action?: ToastAction) => void;
  /** Remove a seção ou o item (com "Desfazer" no aviso). */
  remove: (id: string) => void;
  images: SiteImage[] | null;
  reloadImages: () => Promise<void>;
  /** Nó de imagem esperando uma imagem da biblioteca. */
  /** Alvo do diálogo aberto: a imagem a trocar (biblioteca) ou o estilo já escolhido (estilos). */
  pickTarget: string | null;
  openDialog: (name: DialogName, opts?: { pickTarget?: string; tab?: SettingsTab }) => void;
  closeDialog: () => void;
  settingsTab: SettingsTab;
  generation: Generation;
  /** Vídeo da abertura (a IA anima a foto). */
  video: HeroVideoApi;
}

const EditorContext = createContext<EditorApi | null>(null);
export function useEditor(): EditorApi {
  const api = useContext(EditorContext);
  if (!api) throw new Error("useEditor fora do editor");
  return api;
}

const DEVICES = { desktop: { label: "Computador", width: "100%", icon: "desktop" }, tablet: { label: "Tablet", width: "820px", icon: "tablet" }, mobile: { label: "Celular", width: "390px", icon: "mobile" } } as const;
const SAVE_LABEL: Record<SaveState, string> = { saved: "Salvo", dirty: "Alterações não salvas", saving: "Salvando…", error: "Erro ao salvar, tentando de novo", conflict: "Conflito de edição" };
const SINGLE_LINE = new Set(["eyebrow", "title", "caption", "price"]);
const ROLE_LABEL: Record<string, string> = { eyebrow: "Sobretítulo", title: "Título", subtitle: "Subtítulo", body: "Texto", caption: "Legenda", price: "Preço" };

/** Barra de ações em cima do que está selecionado no site. */
function SelectionBar({ canvas }: { canvas: React.RefObject<HTMLDivElement | null> }) {
  const { doc, selectedId, select, update, openDialog, remove } = useEditor();
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const section = doc.sections.find((s) => s.id === selectedId);
  const found = !section && selectedId ? findNode(doc, selectedId) : null;

  useLayoutEffect(() => {
    const root = canvas.current;
    if (!root || !selectedId) return;
    const measure = () => {
      const el = root.querySelector<HTMLElement>(`[data-section="${CSS.escape(selectedId)}"], [data-node="${CSS.escape(selectedId)}"]`);
      if (!el) return setPos(null);
      const a = el.getBoundingClientRect();
      const b = root.getBoundingClientRect();
      const top = a.top - b.top;
      setPos({ top: top < 44 ? top + 8 : top - 42, left: Math.max(8, Math.min(a.left - b.left, b.width - 300)) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    return () => ro.disconnect();
  }, [canvas, selectedId, doc]);

  if (!pos || !selectedId || (!section && !found)) return null;
  const id = selectedId!;
  const label = section
    ? `${SECTION_LABELS[section.type]} · ${LAYOUTS[section.type].find((l) => l.id === section.variant)?.label ?? ""}`
    : found!.node.kind === "text"
      ? ROLE_LABEL[found!.node.role]
      : found!.node.kind === "image"
        ? "Imagem"
        : found!.node.kind === "button"
          ? "Botão"
          : "Item";
  const run = (fn: (d: SiteDoc) => string | void | null) => {
    let next: string | void | null = null;
    update((d) => {
      next = fn(d);
    });
    if (typeof next === "string") select(next, true);
  };
  return (
    <div className="pointer-events-auto absolute z-40 flex items-center overflow-hidden rounded-xl border border-white/12 bg-[#080b09]/95 shadow-[0_12px_34px_-8px_rgb(0_0_0/0.8)] backdrop-blur-md" style={{ top: pos.top, left: pos.left }} onClick={(e) => e.stopPropagation()}>
      <span className="max-w-44 truncate border-r border-white/10 px-3 text-[0.75rem] font-medium text-signal">{label}</span>
      {found?.node.kind === "image" && <IconButton icon="image" label="Trocar imagem" onClick={() => openDialog("library", { pickTarget: id })} />}
      <IconButton icon="up" label="Subir" onClick={() => run((d) => (section ? moveSection(d, id, -1) : moveNode(d, id, -1)))} />
      <IconButton icon="down" label="Descer" onClick={() => run((d) => (section ? moveSection(d, id, 1) : moveNode(d, id, 1)))} />
      <IconButton icon="copy" label="Duplicar" onClick={() => run((d) => (section ? duplicateSection(d, id) : duplicateNode(d, id)))} />
      {section && <IconButton icon={section.hidden ? "eye" : "eyeOff"} label={section.hidden ? "Mostrar no site" : "Ocultar do site"} onClick={() => update((d) => d.sections.forEach((s) => s.id === id && (s.hidden = !s.hidden)))} />}
      <IconButton
        icon="trash"
        label="Remover"
        tone="danger"
        onClick={() => remove(id)}
      />
    </div>
  );
}

export function SiteEditor(props: {
  site: EditorSite;
  initialDoc: SiteDoc;
  imageBase: string;
  ai: { text: boolean; images: boolean; video: boolean };
  autoGenerate?: { style: StyleChoice; notes: string } | null;
}) {
  const [site, setSite] = useState(props.site);
  const [doc, setDoc] = useState(props.initialDoc);
  const [past, setPast] = useState<SiteDoc[]>([]);
  const [future, setFuture] = useState<SiteDoc[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [device, setDevice] = useState<keyof typeof DEVICES>("desktop");
  const [preview, setPreview] = useState(false);
  const [sheet, setSheet] = useState<"left" | "inspector" | null>(null);
  const [dialog, setDialog] = useState<DialogName | null>(null);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>("business");
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [toast, setToast] = useState<{ text: string; tone: "ok" | "error"; action?: ToastAction } | null>(null);
  const [images, setImages] = useState<SiteImage[] | null>(null);
  const [pickTarget, setPickTarget] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const desktop = useMediaQuery("(min-width: 1024px)", true);

  const docRef = useRef(doc);
  const revisionRef = useRef(site.revision);
  const dirty = useRef(false);
  const saving = useRef(false);
  const pending = useRef(false);
  const conflict = useRef(false);
  const mergeRef = useRef<{ key: string | null; at: number }>({ key: null, at: 0 });
  const canvasRef = useRef<HTMLDivElement>(null);

  const notify = useCallback((text: string, tone: "ok" | "error" = "ok", action?: ToastAction) => setToast({ text, tone, action }), []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const markDirty = useCallback(() => {
    dirty.current = true;
    if (!conflict.current) setSaveState("dirty");
    setTick((t) => t + 1);
  }, []);

  const commit = useCallback((next: SiteDoc) => {
    docRef.current = next;
    setDoc(next);
  }, []);

  const update = useCallback(
    (fn: (draft: SiteDoc) => void, merge?: string) => {
      const prev = docRef.current;
      const next = structuredClone(prev);
      fn(next);
      const now = Date.now();
      const merging = !!merge && merge === mergeRef.current.key && now - mergeRef.current.at < 900;
      mergeRef.current = { key: merge ?? null, at: now };
      if (!merging) setPast((p) => [...p.slice(-59), prev]);
      setFuture([]);
      commit(next);
      markDirty();
    },
    [commit, markDirty],
  );

  const replaceDoc = useCallback(
    (next: SiteDoc, revision: number) => {
      setPast((p) => [...p.slice(-59), docRef.current]);
      setFuture([]);
      revisionRef.current = revision;
      commit(next);
      if (!saving.current) {
        dirty.current = false;
        setSaveState("saved");
      }
    },
    [commit],
  );

  const undo = useCallback(() => {
    if (!past.length) return;
    setFuture([docRef.current, ...future].slice(0, 60));
    setPast(past.slice(0, -1));
    commit(past[past.length - 1]);
    markDirty();
  }, [past, future, commit, markDirty]);

  const redo = useCallback(() => {
    if (!future.length) return;
    setPast([...past.slice(-59), docRef.current]);
    setFuture(future.slice(1));
    commit(future[0]);
    markDirty();
  }, [past, future, commit, markDirty]);

  // o "Desfazer" do aviso usa sempre o desfazer mais recente
  const undoRef = useRef(undo);
  useEffect(() => {
    undoRef.current = undo;
  });
  const remove = useCallback(
    (id: string) => {
      const isSection = docRef.current.sections.some((s) => s.id === id);
      if (!isSection && !findNode(docRef.current, id)) return;
      update((d) => (isSection ? removeSection(d, id) : removeNode(d, id)));
      setSelectedId(null);
      notify(isSection ? "Seção removida." : "Item removido.", "ok", { label: "Desfazer", run: () => undoRef.current() });
    },
    [update, notify],
  );

  // ── salvamento automático (1,2 s depois da última alteração) ──
  const flush = useCallback(async (): Promise<boolean> => {
    if (conflict.current) return false;
    if (saving.current) {
      pending.current = true;
      return false;
    }
    if (!dirty.current) return true;
    saving.current = true;
    dirty.current = false;
    setSaveState("saving");
    const body = JSON.stringify({ doc: docRef.current, revision: revisionRef.current });
    let retry = 0;
    try {
      const res = await fetch(`/api/sites/${site.id}/doc`, { method: "PUT", headers: { "Content-Type": "application/json" }, body, keepalive: body.length < 60_000 });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        revisionRef.current = Number(data.revision);
        setSaveState(dirty.current ? "dirty" : "saved");
      } else if (res.status === 409) {
        conflict.current = true;
        setSaveState("conflict");
      } else {
        dirty.current = true;
        setSaveState("error");
        retry = res.status === 429 ? 8000 : 5000;
        if (res.status === 400 || res.status === 413) notify(data.error ?? "Não foi possível salvar.", "error");
        if (res.status === 401) {
          notify(data.error ?? "Sua sessão expirou.", "error");
          retry = 0;
        }
      }
    } catch {
      dirty.current = true;
      setSaveState("error");
      retry = 5000;
    } finally {
      saving.current = false;
    }
    if (retry) setTimeout(() => setTick((t) => t + 1), retry);
    if (pending.current) {
      pending.current = false;
      if (dirty.current) setTick((t) => t + 1); // salva de novo o que mudou durante o envio
    }
    return !dirty.current;
  }, [site.id, notify]);

  useEffect(() => {
    if (!dirty.current) return;
    const t = setTimeout(() => void flush(), 1200);
    return () => clearTimeout(t);
  }, [tick, flush]);

  useEffect(() => {
    const beforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty.current || saving.current) e.preventDefault();
    };
    const hidden = () => document.visibilityState === "hidden" && void flush();
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [flush]);

  const select = useCallback((id: string | null, scroll = false) => {
    setSelectedId(id);
    if (id) setSheet((s) => (s === "left" ? "inspector" : s));
    if (id && scroll) {
      requestAnimationFrame(() => canvasRef.current?.querySelector(`[data-section="${CSS.escape(id)}"], [data-node="${CSS.escape(id)}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
    }
  }, []);

  // ── atalhos: Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y / Esc ──
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName)) return;
      if (e.key === "Escape" && !dialog) setSelectedId(null);
      // Delete/Backspace remove o que está selecionado (texto em edição não chega aqui)
      if ((e.key === "Delete" || e.key === "Backspace") && selectedId && !dialog && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        remove(selectedId);
        return;
      }
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((k === "z" && e.shiftKey) || k === "y") {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, dialog, selectedId, remove]);

  // texto selecionado: foco no texto editável, cursor no fim
  useEffect(() => {
    if (!selectedId) return;
    const el = canvasRef.current?.querySelector<HTMLElement>(`[data-node="${CSS.escape(selectedId)}"][contenteditable="true"]`);
    if (!el || document.activeElement === el) return;
    el.focus();
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  }, [selectedId, doc]);

  const onTextCommit = useCallback(
    (id: string, value: string) => {
      const found = findNode(docRef.current, id);
      if (found?.node.kind !== "text") return;
      const single = SINGLE_LINE.has(found.node.role);
      const text = cleanText(value, single ? MAX.short : MAX.text, !single);
      if (text === found.node.text) return;
      update((d) => {
        const n = findNode(d, id)?.node;
        if (n?.kind === "text") {
          n.text = text;
          delete n.draft;
        }
      });
    },
    [update],
  );

  const openDialog = useCallback((name: DialogName, opts?: { pickTarget?: string; tab?: SettingsTab }) => {
    setPickTarget(opts?.pickTarget ?? null);
    if (opts?.tab) setSettingsTab(opts.tab);
    setDialog(name);
  }, []);
  const closeDialog = useCallback(() => {
    setDialog(null);
    setPickTarget(null);
  }, []);

  const onCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("a")) e.preventDefault(); // no editor, links não navegam
    if (target.closest('[contenteditable="true"]')) return;
    if (target.closest("[data-business]")) {
      setSelectedId(null);
      openDialog("settings", { tab: "business" });
      return;
    }
    const node = target.closest<HTMLElement>("[data-node]");
    const section = target.closest<HTMLElement>("[data-section]");
    select(node?.dataset.node ?? section?.dataset.section ?? null);
  };

  const reloadImages = useCallback(async () => {
    const res = await listImagesAction(site.id);
    if (res.ok) setImages(res.images);
    else notify(res.error, "error");
  }, [site.id, notify]);

  const patchSite = useCallback((patch: Partial<EditorSite>) => setSite((s) => ({ ...s, ...patch })), []);
  const video = useHeroVideo({ siteId: site.id, plan: site.plan, configured: props.ai.video, initial: site.video, imageBase: props.imageBase, docRef, update, notify });
  const generation = useGeneration({ site, patchSite, flush, revision: () => revisionRef.current, replaceDoc, update, notify, docRef, aiImages: props.ai.images, reloadImages });

  // criado pela prospecção ou em "Novo site": a IA monta o site sozinha
  const autoStarted = useRef(false);
  useEffect(() => {
    if (!props.autoGenerate || autoStarted.current) return;
    autoStarted.current = true;
    window.history.replaceState(null, "", window.location.pathname);
    if (props.ai.text) generation.start(props.autoGenerate.notes, props.autoGenerate.style);
  }, [props.autoGenerate, props.ai.text, generation]);

  const api = useMemo<EditorApi>(
    () => ({
      site,
      patchSite,
      doc,
      update,
      replaceDoc,
      selectedId,
      select,
      imageBase: props.imageBase,
      ai: props.ai,
      flush,
      revision: () => revisionRef.current,
      notify,
      remove,
      images,
      reloadImages,
      pickTarget,
      openDialog,
      closeDialog,
      settingsTab,
      generation,
      video,
    }),
    [site, patchSite, doc, update, replaceDoc, selectedId, select, props.imageBase, props.ai, flush, notify, remove, images, reloadImages, pickTarget, openDialog, closeDialog, settingsTab, generation, video],
  );

  const live = !!site.slug && !!site.publishedAt;
  const showPanels = !preview;

  return (
    <EditorContext.Provider value={api}>
      <div className={cn("flex h-svh flex-col bg-[#060807] text-ink-100", siteFontVariables)}>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-white/[0.06] px-2 md:px-3">
          <Link href={routes.projects} aria-label="Voltar para Projetos" title="Projetos" className="grid size-9 place-items-center text-ink-300 hover:bg-white/[0.06] hover:text-ink-50 rounded-xl">
            <Icon name="back" size={18} />
          </Link>
          <div className="min-w-0 flex-1 md:flex-none">
            <p className="truncate text-[0.875rem] font-semibold text-ink-50 md:max-w-56">{doc.business.name || "Site sem nome"}</p>
            <p role="status" className={cn("flex items-center gap-1.5 text-[0.6875rem]", saveState === "saved" ? "text-ink-400" : saveState === "error" || saveState === "conflict" ? "text-danger" : "text-warn")}>
              <i aria-hidden="true" className={cn("block size-1.5 rounded-full", saveState === "saved" ? "bg-signal" : saveState === "error" || saveState === "conflict" ? "bg-danger" : "bg-warn")} />
              {SAVE_LABEL[saveState]}
            </p>
          </div>

          <div role="radiogroup" aria-label="Tamanho da tela" className="well-3d mx-auto hidden items-center rounded-full p-1 md:flex">
            {(Object.keys(DEVICES) as (keyof typeof DEVICES)[]).map((d) => (
              <button
                key={d}
                type="button"
                role="radio"
                aria-checked={device === d}
                aria-label={DEVICES[d].label}
                title={DEVICES[d].label}
                onClick={() => setDevice(d)}
                className={cn("grid h-8 w-11 place-items-center", segmentClass(device === d))}
              >
                <Icon name={DEVICES[d].icon} size={17} />
              </button>
            ))}
          </div>

          <div className="flex items-center gap-0.5">
            <IconButton icon="undo" label="Desfazer (Ctrl+Z)" onClick={undo} disabled={!past.length} />
            <IconButton icon="redo" label="Refazer (Ctrl+Shift+Z)" onClick={redo} disabled={!future.length} />
            <span className="mx-1 hidden h-6 w-px bg-white/[0.07] sm:block" />
            {/* o cn só junta classes: o que some no celular fica num invólucro próprio */}
            <span className="hidden sm:flex">
              <IconButton icon="eye" label={preview ? "Sair da visualização" : "Visualizar"} onClick={() => setPreview((p) => !p)} active={preview} />
              <IconButton icon="settings" label="Configurações do site" onClick={() => openDialog("settings")} />
            </span>
            {props.ai.text && (
              <span className="hidden lg:flex">
                <Button tone="ghost" icon="sparkles" onClick={() => openDialog("generate")} disabled={generation.running || site.aiTextRuns >= site.limits.ai_text_per_site}>
                  {site.aiTextRuns >= site.limits.ai_text_per_site ? "Gerado com IA" : "Gerar com IA"}
                </Button>
              </span>
            )}
            {live && (
              <a href={`/sites/${site.slug}`} target="_blank" rel="noopener noreferrer" title="Ver site publicado" aria-label="Ver site publicado" className="hidden size-9 place-items-center text-ink-300 hover:bg-white/[0.06] hover:text-ink-50 sm:grid rounded-xl">
                <Icon name="external" size={17} />
              </a>
            )}
            <Button tone="primary" icon="globe" onClick={() => openDialog("publish")} className="ml-1">
              <span className="hidden sm:inline">{live ? "Publicar alterações" : "Publicar"}</span>
              <span className="sm:hidden">Publicar</span>
            </Button>
          </div>
        </header>

        {saveState === "conflict" && (
          <div className="flex flex-wrap items-center gap-3 border-b border-danger/50 bg-danger/10 px-4 py-2 text-[0.8125rem]">
            Outra pessoa salvou alterações neste site. Recarregue para ver a versão mais recente (suas últimas alterações não salvas serão perdidas).
            <Button size="sm" onClick={() => window.location.reload()}>
              Recarregar
            </Button>
          </div>
        )}

        <div className="relative flex min-h-0 flex-1">
          {showPanels && desktop && (
            <aside aria-label="Seções e estilo" className="w-[272px] shrink-0 overflow-x-hidden overflow-y-auto border-r border-white/[0.06] bg-[#060807]">
              <LeftPanel />
            </aside>
          )}

          <main className="min-w-0 flex-1 overflow-auto bg-[#0b0c0e] [background-image:radial-gradient(rgb(255_255_255/0.035)_1px,transparent_1px)] [background-size:18px_18px]" onClick={(e) => e.target === e.currentTarget && select(null)}>
            <div className={cn("mx-auto px-2 pt-3 pb-24 md:px-8 md:pt-8 lg:pb-12", preview && "md:px-0 md:pt-0")} style={{ maxWidth: preview ? DEVICES[device].width : `calc(${DEVICES[device].width} + 4rem)` }}>
              <div ref={canvasRef} onClickCapture={preview ? (e) => (e.target as HTMLElement).closest("a") && e.preventDefault() : onCanvasClick} className="relative overflow-clip bg-white shadow-[0_24px_80px_-24px_rgb(0_0_0/0.9)] ring-1 ring-ink-800 transition-[max-width] duration-300">
                <SiteView doc={doc} imageBase={props.imageBase} edit={preview ? null : { selectedId, onTextCommit }} animate={MOTION_PLANS.includes(String(site.plan))} />
                {!preview && <SelectionBar canvas={canvasRef} />}
              </div>
            </div>
          </main>

          {showPanels && desktop && (
            <aside aria-label="Propriedades" className="w-[320px] shrink-0 overflow-x-hidden overflow-y-auto border-l border-white/[0.06] bg-[#060807]">
              <Inspector />
            </aside>
          )}

          <GenerationOverlay />
        </div>

        {/* celular: barra inferior e folha */}
        {!desktop && (
          <>
            <nav aria-label="Painéis" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-white/[0.06] bg-[#060807] pb-[env(safe-area-inset-bottom)]">
              {(
                [
                  ["left", "layers", "Seções"],
                  ["inspector", "pencil", "Editar"],
                  ["generate", "sparkles", "IA"],
                  ["settings", "settings", "Ajustes"],
                ] as const
              ).map(([id, icon, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => (id === "left" || id === "inspector" ? setSheet((s) => (s === id ? null : id)) : openDialog(id))}
                  className={cn("flex flex-col items-center gap-1 py-2.5 text-[0.6875rem]", sheet === id ? "text-signal" : "text-ink-300")}
                >
                  <Icon name={icon} size={18} />
                  {label}
                </button>
              ))}
            </nav>
            {sheet && (
              <div className="fixed inset-x-0 bottom-[57px] z-40 max-h-[62svh] overflow-y-auto border-t border-white/10 bg-[#060807] shadow-[0_-20px_60px_-10px_rgb(0_0_0/0.8)]">
                <button type="button" onClick={() => setSheet(null)} className="sticky top-0 z-10 flex w-full justify-center bg-[#060807] py-2" aria-label="Fechar painel">
                  <span className="h-1 w-10 rounded-full bg-ink-600" />
                </button>
                {sheet === "left" ? <LeftPanel /> : <Inspector />}
              </div>
            )}
          </>
        )}

        {dialog === "add" && <AddSectionDialog />}
        {dialog === "settings" && <SettingsDialog />}
        {dialog === "publish" && <PublishDialog />}
        {dialog === "library" && <LibraryDialog />}
        {dialog === "generate" && <GenerateDialog />}
        {dialog === "styles" && <StylesDialog />}

        {toast && (
          <p
            role="status"
            className={cn(
              "fixed bottom-20 left-1/2 z-[70] flex max-w-[90vw] -translate-x-1/2 items-center gap-2 border bg-[#060807] px-4 py-2.5 text-[0.8125rem] text-ink-50 shadow-xl lg:bottom-6 rounded-xl",
              toast.tone === "error" ? "border-danger/60" : "border-signal/50",
            )}
          >
            <Icon name={toast.tone === "error" ? "alert" : "check"} size={15} className={toast.tone === "error" ? "text-danger" : "text-signal"} />
            {toast.text}
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  toast.action!.run();
                  setToast(null);
                }}
                className="ml-2 font-semibold text-signal underline underline-offset-2"
              >
                {toast.action.label}
              </button>
            )}
          </p>
        )}
      </div>
    </EditorContext.Provider>
  );
}
