"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { routes } from "@/config/site";
import { useMediaQuery } from "@/lib/hooks/useMediaQuery";
import { cn } from "@/lib/utils/cn";
import type { SiteImage } from "../actions";
import { listImagesAction } from "../actions";
import { cleanText, findNode, MAX, type SiteDoc } from "../doc";
import { SiteView } from "../SiteView";
import { Inspector } from "./Inspector";
import { AiPanel, BusinessPanel, ImagesPanel, PublishPanel, SectionsPanel, SharePanel, ThemePanel, VersionsPanel } from "./panels";

export interface EditorSite {
  id: string;
  revision: number;
  role: "owner" | "editor";
  userId: string;
  niche: string | null;
  slug: string | null;
  publishedAt: string | null;
  publishedNumber: number | null;
  aiTextRuns: number;
  aiImages: number;
  limits: { ai_images_per_site: number; ai_text_per_site: number; max_published: number };
}

export type Panel = "inspector" | "sections" | "theme" | "business" | "images" | "ai" | "share" | "versions" | "publish";
type SaveState = "saved" | "dirty" | "saving" | "error" | "conflict";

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
  panel: Panel;
  setPanel: (p: Panel) => void;
  imageBase: string;
  ai: { text: boolean; images: boolean };
  flush: () => Promise<boolean>;
  revision: () => number;
  notify: (text: string, tone?: "ok" | "error") => void;
  images: SiteImage[] | null;
  reloadImages: () => Promise<void>;
  /** Nó de imagem esperando uma imagem da biblioteca. */
  pickTarget: string | null;
  setPickTarget: (id: string | null) => void;
}

const EditorContext = createContext<EditorApi | null>(null);
export function useEditor(): EditorApi {
  const api = useContext(EditorContext);
  if (!api) throw new Error("useEditor fora do editor");
  return api;
}

const NAV: { id: Panel; label: string }[] = [
  { id: "sections", label: "Seções" },
  { id: "theme", label: "Aparência" },
  { id: "business", label: "Dados" },
  { id: "images", label: "Imagens" },
  { id: "ai", label: "IA" },
  { id: "share", label: "Equipe" },
  { id: "versions", label: "Versões" },
  { id: "publish", label: "Publicar" },
];

const DEVICES = { desktop: { label: "Computador", width: "100%" }, tablet: { label: "Tablet", width: "820px" }, mobile: { label: "Celular", width: "390px" } } as const;
const SAVE_LABEL: Record<SaveState, string> = {
  saved: "Salvo",
  dirty: "Alterações não salvas",
  saving: "Salvando…",
  error: "Erro ao salvar, tentando de novo",
  conflict: "Conflito de edição",
};
const SINGLE_LINE = new Set(["eyebrow", "title", "caption", "price"]);

export function SiteEditor(props: { site: EditorSite; initialDoc: SiteDoc; imageBase: string; ai: { text: boolean; images: boolean } }) {
  const [site, setSite] = useState(props.site);
  const [doc, setDoc] = useState(props.initialDoc);
  const [past, setPast] = useState<SiteDoc[]>([]);
  const [future, setFuture] = useState<SiteDoc[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [panel, setPanelState] = useState<Panel>("sections");
  const [sheet, setSheet] = useState(false);
  const [device, setDevice] = useState<keyof typeof DEVICES>("desktop");
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [toast, setToast] = useState<{ text: string; tone: "ok" | "error" } | null>(null);
  const [images, setImages] = useState<SiteImage[] | null>(null);
  const [pickTarget, setPickTarget] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  // um painel só: lateral no computador, folha inferior no celular
  const desktop = useMediaQuery("(min-width: 1024px)", true);

  const docRef = useRef(doc);
  const revisionRef = useRef(site.revision);
  const dirty = useRef(false);
  const saving = useRef(false);
  const pending = useRef(false);
  const conflict = useRef(false);
  const mergeRef = useRef<{ key: string | null; at: number }>({ key: null, at: 0 });
  const canvasRef = useRef<HTMLDivElement>(null);

  const notify = useCallback((text: string, tone: "ok" | "error" = "ok") => setToast({ text, tone }), []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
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
      const res = await fetch(`/api/sites/${site.id}/doc`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: body.length < 60_000,
      });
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

  // ── atalhos: Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y ──
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName)) return;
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
  }, [undo, redo]);

  const setPanel = useCallback((p: Panel) => {
    setPanelState(p);
    setSheet(true);
  }, []);

  const select = useCallback((id: string | null, scroll = false) => {
    setSelectedId(id);
    if (id) {
      setPanelState("inspector");
      setSheet(true);
    }
    if (id && scroll) {
      requestAnimationFrame(() =>
        canvasRef.current?.querySelector(`[data-section="${CSS.escape(id)}"], [data-node="${CSS.escape(id)}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" }),
      );
    }
  }, []);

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

  const onCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("a")) e.preventDefault(); // no editor, links não navegam
    if (target.closest('[contenteditable="true"]')) return;
    if (target.closest("[data-business]")) {
      setSelectedId(null);
      setPanel("business");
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

  const api = useMemo<EditorApi>(
    () => ({
      site,
      patchSite: (patch) => setSite((s) => ({ ...s, ...patch })),
      doc,
      update,
      replaceDoc,
      selectedId,
      select,
      panel,
      setPanel,
      imageBase: props.imageBase,
      ai: props.ai,
      flush,
      revision: () => revisionRef.current,
      notify,
      images,
      reloadImages,
      pickTarget,
      setPickTarget,
    }),
    [site, doc, update, replaceDoc, selectedId, select, panel, setPanel, props.imageBase, props.ai, flush, notify, images, reloadImages, pickTarget],
  );

  const shown = panel === "inspector" && !selectedId ? "sections" : panel;
  const content = {
    inspector: <Inspector />,
    sections: <SectionsPanel />,
    theme: <ThemePanel />,
    business: <BusinessPanel />,
    images: <ImagesPanel />,
    ai: <AiPanel />,
    share: <SharePanel />,
    versions: <VersionsPanel />,
    publish: <PublishPanel />,
  }[shown];

  return (
    <EditorContext.Provider value={api}>
      <div className="flex h-svh flex-col bg-ink-950 text-ink-100">
        <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-ink-700 px-3 py-2 md:px-4">
          <Link href={routes.projects} className="label-sys text-[0.625rem] text-ink-400 hover:text-signal">
            ← Projetos
          </Link>
          <p className="min-w-0 flex-1 truncate text-[0.9375rem] font-medium text-ink-50">{doc.business.name || "Site sem nome"}</p>
          <p
            role="status"
            className={cn(
              "font-mono text-[0.6875rem]",
              saveState === "saved" ? "text-ink-500" : saveState === "error" || saveState === "conflict" ? "text-danger" : "text-warn",
            )}
          >
            {SAVE_LABEL[saveState]}
          </p>
          <div className="flex items-center gap-1">
            <button type="button" onClick={undo} disabled={!past.length} className="border border-ink-600 px-2 py-1 text-[0.75rem] disabled:opacity-30" title="Desfazer (Ctrl+Z)">
              Desfazer
            </button>
            <button type="button" onClick={redo} disabled={!future.length} className="border border-ink-600 px-2 py-1 text-[0.75rem] disabled:opacity-30" title="Refazer (Ctrl+Shift+Z)">
              Refazer
            </button>
          </div>
          <div role="radiogroup" aria-label="Pré-visualização" className="hidden items-center gap-1 md:flex">
            {(Object.keys(DEVICES) as (keyof typeof DEVICES)[]).map((d) => (
              <button
                key={d}
                type="button"
                role="radio"
                aria-checked={device === d}
                onClick={() => setDevice(d)}
                className={cn("border px-2 py-1 text-[0.75rem]", device === d ? "border-signal text-signal" : "border-ink-600 text-ink-300")}
              >
                {DEVICES[d].label}
              </button>
            ))}
          </div>
          {site.slug && site.publishedAt && (
            <a href={`/sites/${site.slug}`} target="_blank" rel="noopener noreferrer" className="text-[0.75rem] text-signal underline underline-offset-2">
              Ver publicado
            </a>
          )}
        </header>

        {saveState === "conflict" && (
          <div className="flex flex-wrap items-center gap-3 border-b border-danger/50 bg-danger/10 px-4 py-2 text-[0.8125rem]">
            Outra pessoa salvou alterações neste site. Recarregue para ver a versão mais recente (suas últimas alterações não salvas serão perdidas).
            <button type="button" onClick={() => window.location.reload()} className="border border-ink-400 px-2 py-1 text-[0.75rem]">
              Recarregar
            </button>
          </div>
        )}

        <div className="flex min-h-0 flex-1">
          <nav aria-label="Painéis" className="hidden w-20 shrink-0 flex-col border-r border-ink-700 lg:flex">
            {NAV.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => setPanel(n.id)}
                aria-current={shown === n.id ? "true" : undefined}
                className={cn(
                  "border-b border-ink-800 px-2 py-3 text-center text-[0.6875rem] transition-colors",
                  shown === n.id ? "bg-ink-900 text-signal" : "text-ink-300 hover:text-ink-50",
                )}
              >
                {n.label}
              </button>
            ))}
          </nav>

          <main className="min-w-0 flex-1 overflow-auto bg-ink-900 p-2 pb-20 md:p-6 lg:pb-6">
            <div
              ref={canvasRef}
              onClickCapture={onCanvasClick}
              className="mx-auto overflow-hidden shadow-[0_20px_80px_-20px_rgb(0_0_0/0.8)] transition-[max-width] duration-300"
              style={{ maxWidth: DEVICES[device].width }}
            >
              <SiteView doc={doc} imageBase={props.imageBase} edit={{ selectedId, onTextCommit }} />
            </div>
          </main>

          {desktop && (
            <aside aria-label="Painel" className="w-[340px] shrink-0 overflow-y-auto border-l border-ink-700">
              {content}
            </aside>
          )}
        </div>

        {/* celular: barra de painéis e folha inferior */}
        <nav aria-label="Painéis" className="fixed inset-x-0 bottom-0 z-40 flex overflow-x-auto border-t border-ink-700 bg-ink-950 lg:hidden">
          {NAV.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => setPanel(n.id)}
              className={cn("shrink-0 px-3 py-3 text-[0.75rem]", shown === n.id && sheet ? "text-signal" : "text-ink-300")}
            >
              {n.label}
            </button>
          ))}
        </nav>
        {sheet && !desktop && (
          <div className="fixed inset-x-0 bottom-12 z-40 max-h-[60svh] overflow-y-auto border-t border-ink-600 bg-ink-950 shadow-2xl">
            <button type="button" onClick={() => setSheet(false)} className="sticky top-0 z-10 w-full bg-ink-900 py-1.5 text-[0.6875rem] text-ink-400">
              Fechar painel
            </button>
            {content}
          </div>
        )}

        {toast && (
          <p
            role="status"
            className={cn(
              "fixed bottom-16 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 border px-4 py-2 text-[0.8125rem] shadow-xl lg:bottom-6",
              toast.tone === "error" ? "border-danger/60 bg-ink-950 text-ink-50" : "border-signal/50 bg-ink-950 text-ink-50",
            )}
          >
            {toast.text}
          </p>
        )}
      </div>
    </EditorContext.Provider>
  );
}
