"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils/cn";
import { FONTS } from "../doc";
import { SiteView } from "../SiteView";
import { applyStyle, designMd, stylesFor, styleSections, type SiteStyle } from "../styles";
import { PALETTES } from "../templates";
import { useEditor } from "./SiteEditor";
import { Button, Dialog } from "./ui";

/** Baixa o texto como arquivo (DESIGN.md). */
export function downloadText(name: string, text: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** Faixa com as cores do estilo (fundo, principal, destaque, texto). */
export function StyleSwatch({ style, className }: { style: SiteStyle; className?: string }) {
  const c = PALETTES[style.palette]?.colors;
  if (!c) return null;
  return (
    <span aria-hidden="true" className={cn("flex overflow-hidden", className)} style={{ background: c.bg }}>
      <span className="m-1.5 flex flex-1 items-end gap-1">
        <span className="h-full w-2/5" style={{ background: c.primary, borderRadius: style.radius === "none" ? 0 : 3 }} />
        <span className="h-3/5 flex-1" style={{ background: c.accent, borderRadius: style.radius === "none" ? 0 : 3 }} />
        <span className="h-2/5 flex-1" style={{ background: c.text, borderRadius: style.radius === "none" ? 0 : 3 }} />
      </span>
    </span>
  );
}

/** O site em largura de computador (1180 px), reduzido para caber na janela: dá para ver a página toda. */
function ScaledPreview({ children, width = 1180 }: { children: React.ReactNode; width?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.55);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setScale(Math.min(1, entry.contentRect.width / width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  return (
    <div ref={ref} data-style-preview className="max-h-[58vh] overflow-x-hidden overflow-y-auto border border-ink-700 bg-white">
      <div style={{ width, zoom: scale }}>{children}</div>
    </div>
  );
}

/**
 * Estilos prontos: escolhe à esquerda e vê à direita o PRÓPRIO site com o estilo (textos e
 * fotos dele). "Usar no meu site" troca tema e layouts de uma vez (Ctrl+Z desfaz).
 */
export function StylesDialog() {
  const { doc, update, site, imageBase, notify, closeDialog, pickTarget } = useEditor();
  const list = useMemo(() => stylesFor(site.niche), [site.niche]);
  const [id, setId] = useState(pickTarget && list.some((s) => s.style.id === pickTarget) ? pickTarget : list[0].style.id);
  const current = list.find((s) => s.style.id === id) ?? list[0];
  const style = current.style;
  const preview = useMemo(() => applyStyle(doc, style), [doc, style]);
  const name = doc.business.name || "Seu site";

  const use = () => {
    update((d) => {
      const next = applyStyle(d, style);
      d.theme = next.theme;
      d.sections = next.sections;
    });
    notify(`Estilo "${style.name}" aplicado. Ctrl+Z desfaz.`);
    closeDialog();
  };

  return (
    <Dialog
      title="Estilos prontos"
      onClose={closeDialog}
      width="max-w-6xl"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <Button icon="download" onClick={() => downloadText(`DESIGN-${style.id}.md`, designMd(preview, { name, style }))}>
            Baixar DESIGN.md
          </Button>
          <div className="flex gap-2">
            <Button tone="ghost" onClick={closeDialog}>
              Cancelar
            </Button>
            <Button tone="primary" icon="check" onClick={use}>
              Usar no meu site
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid min-h-0 md:grid-cols-[18rem_minmax(0,1fr)]">
        <ul role="listbox" aria-label="Estilos" className="flex gap-2 overflow-x-auto border-b border-ink-800 p-3 md:max-h-[68vh] md:flex-col md:overflow-y-auto md:border-r md:border-b-0">
          {list.map(({ style: s, recommended }) => (
            <li key={s.id} role="option" aria-selected={s.id === id} className="shrink-0 md:shrink">
              <button
                type="button"
                onClick={() => setId(s.id)}
                className={cn("grid w-56 gap-2 border p-2.5 text-left transition-colors md:w-full", s.id === id ? "border-signal bg-signal-ghost/30" : "border-ink-700 hover:border-ink-500")}
              >
                <StyleSwatch style={s} className="h-9" />
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate text-[0.8125rem] font-medium text-ink-50">{s.name}</span>
                  {recommended && <span className="shrink-0 border border-signal/40 px-1.5 text-[0.625rem] text-signal">para o seu nicho</span>}
                </span>
                <span className="text-[0.6875rem] text-ink-300">
                  {FONTS[s.fontHeading].label} + {FONTS[s.fontBody].label.toLowerCase()}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="grid min-w-0 content-start gap-3 p-3 md:p-4">
          <div>
            <p className="text-[0.9375rem] font-semibold text-ink-50">{style.name}</p>
            <p className="mt-1 text-[0.8125rem] leading-relaxed text-ink-300">{style.mood}</p>
            <p className="mt-1.5 text-[0.75rem] text-ink-400">{styleSections(style)}</p>
          </div>
          <p className="text-[0.75rem] text-ink-300">Prévia com os textos e as fotos do seu site. Nada muda até você tocar em “Usar no meu site”.</p>
          <ScaledPreview>
            <SiteView doc={preview} imageBase={imageBase} preview />
          </ScaledPreview>
        </div>
      </div>
    </Dialog>
  );
}
