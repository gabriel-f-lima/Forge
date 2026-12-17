"use client";

import Link from "next/link";
import { useState } from "react";
import { routes } from "@/config/site";
import { segmentClass } from "@/components/ui/Chip";
import { cn } from "@/lib/utils/cn";
import { contrast } from "../color";
import { BODY_FONT_IDS, BUTTON_STYLES, COLOR_LABELS, COLOR_TOKENS, FONT_IDS, FONT_KIND_LABELS, FONTS, LAYOUTS, MOTION_PLANS, MOTIONS, SECTION_LABELS, THEME_RADII, walk, type ButtonStyle, type FontId, type FontKind, type Motion } from "../doc";
import { designMd, stylesFor } from "../styles";
import { PALETTES } from "../templates";
import { downloadText, StyleSwatch } from "./StylesDialog";
import { moveSection } from "./mutations";
import { LayoutThumb } from "./LayoutThumb";
import { useEditor } from "./SiteEditor";
import { Button, Divider, Field, Icon, Segmented } from "./ui";

function SectionsTab() {
  const { doc, update, select, selectedId, openDialog, remove } = useEditor();
  const current = doc.sections.find((s) => s.id === selectedId || [...walk(s)].some((n) => n.id === selectedId));
  return (
    <div className="p-2">
      {/* coluna flexível (a grade crescia com o texto e criava rolagem lateral) */}
      <ol className="flex flex-col gap-0.5">
        {doc.sections.map((s, i) => {
          const active = current?.id === s.id;
          const name = SECTION_LABELS[s.type];
          const action = "grid size-7 place-items-center text-ink-300 hover:bg-white/[0.08] hover:text-ink-50 disabled:opacity-20 rounded-lg";
          return (
            <li key={s.id} className={cn("group relative min-w-0 rounded-xl", active ? "bg-white/[0.07] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)]" : "hover:bg-white/[0.03]")}>
              <button type="button" onClick={() => select(s.id, true)} className="flex w-full min-w-0 items-center gap-3 px-2 py-2 text-left">
                <LayoutThumb type={s.type} layout={s.variant} className={cn("h-7 w-11 shrink-0 rounded-md border border-white/10 bg-[#060807] p-0.5", active ? "text-signal" : "text-ink-400")} />
                <span className="min-w-0 flex-1">
                  <span className={cn("block truncate text-[0.8125rem]", s.hidden ? "text-ink-400" : "text-ink-100")}>{name}</span>
                  <span className="block truncate text-[0.6875rem] text-ink-400">{s.hidden ? "Oculta no site" : (LAYOUTS[s.type].find((l) => l.id === s.variant)?.label ?? "")}</span>
                </span>
              </button>
              <div
                className={cn(
                  // fundo opaco (o mesmo tom da linha): cobre o fim do nome por baixo dos botões
                  "absolute inset-y-0 right-0 items-center gap-0.5 rounded-r-xl pr-1 pl-1",
                  active ? "flex bg-[#171a18]" : "hidden bg-[#0d100e] group-focus-within:flex group-hover:flex max-lg:flex max-lg:bg-[#060807]",
                )}
              >
                <button type="button" aria-label={`Subir ${name}`} title="Subir" disabled={i === 0} onClick={() => update((d) => moveSection(d, s.id, -1))} className={action}>
                  <Icon name="up" size={15} />
                </button>
                <button type="button" aria-label={`Descer ${name}`} title="Descer" disabled={i === doc.sections.length - 1} onClick={() => update((d) => moveSection(d, s.id, 1))} className={action}>
                  <Icon name="down" size={15} />
                </button>
                <button
                  type="button"
                  aria-label={s.hidden ? `Mostrar ${name}` : `Ocultar ${name}`}
                  title={s.hidden ? "Mostrar no site" : "Ocultar do site"}
                  onClick={() => update((d) => d.sections.forEach((x) => x.id === s.id && (x.hidden = !x.hidden)))}
                  className={action}
                >
                  <Icon name={s.hidden ? "eyeOff" : "eye"} size={15} />
                </button>
                <button type="button" aria-label={`Excluir ${name}`} title="Excluir seção" onClick={() => remove(s.id)} className={cn(action, "hover:bg-danger/15 hover:text-danger")}>
                  <Icon name="trash" size={15} />
                </button>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="px-2 pt-2 text-[0.6875rem] leading-relaxed text-ink-400">Passe o mouse numa seção para subir, descer, ocultar ou excluir. Com uma seção selecionada, a tecla Delete também exclui.</p>
      <div className="p-2 pt-3">
        <Button icon="plus" onClick={() => openDialog("add")} className="w-full">
          Adicionar seção
        </Button>
      </div>
    </div>
  );
}

const RADIUS_LABEL = { none: "Retos", sm: "Leves", md: "Médios", lg: "Redondos" } as const;
const BUTTON_LABEL: Record<ButtonStyle, string> = { block: "Bloco com seta", offset: "Sombra marcada", line: "Sublinhado" };

/** Miniatura de cada forma de botão, nas cores do site. */
function ButtonSample({ shape, primary }: { shape: ButtonStyle; primary: string }) {
  if (shape === "block") {
    return (
      <span className="flex h-6 w-16 overflow-hidden" style={{ borderRadius: 2 }}>
        <span className="flex-1" style={{ background: primary }} />
        <span className="grid w-6 place-items-center text-[0.6875rem] text-white" style={{ background: `color-mix(in srgb, ${primary} 70%, #000)` }}>
          →
        </span>
      </span>
    );
  }
  // borda e sombra na cor do texto do painel (escuro): a do site some no fundo escuro
  if (shape === "offset") return <span className="h-6 w-16" style={{ background: primary, border: "2px solid currentColor", boxShadow: "3px 3px 0 currentColor", borderRadius: 4 }} />;
  return (
    <span className="flex h-6 w-16 items-center justify-center gap-1 text-[0.75rem] font-semibold text-ink-50" style={{ borderBottom: `3px solid ${primary}` }}>
      Aa →
    </span>
  );
}
const MOTION_OPTION: Record<Motion, string> = { none: "Nenhuma", soft: "Suaves", lively: "Marcantes" };
const MOTION_HINT: Record<Motion, string> = {
  none: "O site aparece todo parado.",
  soft: "A abertura entra com calma e o conteúdo sobe devagar ao rolar a página. Role a prévia para ver.",
  lively: "Soma zoom lento e profundidade na foto da abertura e fotos que se revelam ao rolar. Role a prévia para ver.",
};

function StyleTab() {
  const { doc, update, site, openDialog } = useEditor();
  const [custom, setCustom] = useState(false);
  const t = doc.theme;
  const lowContrast = contrast(t.colors.text, t.colors.bg) < 4.5 || contrast(t.colors.onPrimary, t.colors.primary) < 4.5;
  const suggested = stylesFor(site.niche).slice(0, 3);
  return (
    <div>
      <Field label="Estilos prontos">
        <p className="mb-2 text-[0.6875rem] leading-relaxed text-ink-400">Paleta, fontes, botões e o layout de cada seção de uma vez. Seus textos e fotos ficam.</p>
        <div className="grid gap-1.5">
          {suggested.map(({ style, recommended }) => (
            <button
              key={style.id}
              type="button"
              onClick={() => openDialog("styles", { pickTarget: style.id })}
              className="flex items-center gap-2.5 border border-white/10 p-1.5 text-left transition-colors hover:border-signal rounded-xl"
            >
              <StyleSwatch style={style} className="h-8 w-14 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.75rem] text-ink-50">{style.name}</span>
                {recommended && <span className="block text-[0.625rem] text-signal">para o seu nicho</span>}
              </span>
            </button>
          ))}
        </div>
        <Button size="sm" icon="palette" onClick={() => openDialog("styles")} className="mt-2 w-full">
          Ver todos os estilos
        </Button>
      </Field>
      <Divider />
      <Field label="Paleta de cores">
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(PALETTES).map(([id, p]) => (
            <button
              key={id}
              type="button"
              aria-pressed={t.palette === id}
              onClick={() => update((d) => (d.theme = { ...d.theme, palette: id, colors: { ...p.colors } }))}
              className={cn("overflow-hidden border text-left transition-colors rounded-xl", t.palette === id ? "border-signal" : "border-white/10 hover:border-white/25")}
            >
              <span className="flex h-8" style={{ background: p.colors.bg }}>
                <span className="m-1.5 flex flex-1 items-end gap-1">
                  <span className="h-full w-2/5 rounded-sm" style={{ background: p.colors.primary }} />
                  <span className="h-3/5 flex-1 rounded-sm" style={{ background: p.colors.accent }} />
                  <span className="h-2/5 flex-1 rounded-sm" style={{ background: p.colors.text }} />
                </span>
              </span>
              <span className="block px-1.5 py-1 text-[0.6875rem] text-ink-200">{p.label}</span>
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setCustom((c) => !c)} className="mt-3 flex items-center gap-1.5 text-[0.75rem] text-ink-400 hover:text-ink-100">
          <Icon name={custom ? "up" : "down"} size={14} />
          Ajustar cores uma a uma
        </button>
        {custom && (
          <div className="mt-3 grid gap-2">
            {COLOR_TOKENS.map((k) => (
              <label key={k} className="flex items-center gap-3 text-[0.75rem] text-ink-200">
                <input
                  type="color"
                  value={t.colors[k]}
                  onChange={(e) =>
                    update((d) => {
                      d.theme.colors[k] = e.target.value.toLowerCase();
                      d.theme.palette = "";
                    }, `color-${k}`)
                  }
                  className="h-7 w-9 cursor-pointer border border-white/10 bg-transparent rounded-xl"
                />
                <span className="flex-1">{COLOR_LABELS[k]}</span>
                <span className="font-mono text-[0.6875rem] text-ink-400">{t.colors[k]}</span>
              </label>
            ))}
            {lowContrast && <p className="text-[0.6875rem] text-warn">Atenção: alguns textos podem ficar difíceis de ler com essas cores.</p>}
          </div>
        )}
      </Field>
      <Divider />
      <Field label="Fontes">
        <p className="mb-1.5 text-[0.6875rem] text-ink-400">Títulos</p>
        <FontGrid value={t.fontHeading} onChange={(v) => update((d) => (d.theme.fontHeading = v))} heading />
        <p className="mb-1.5 mt-4 text-[0.6875rem] text-ink-400">Textos</p>
        <FontGrid value={t.fontBody} onChange={(v) => update((d) => (d.theme.fontBody = v))} />
      </Field>
      <Divider />
      <Field label="Botões">
        <div role="radiogroup" aria-label="Forma dos botões" className="grid grid-cols-3 gap-2">
          {BUTTON_STYLES.map((b) => (
            <button
              key={b}
              type="button"
              role="radio"
              aria-checked={t.buttons === b}
              onClick={() => update((d) => (d.theme.buttons = b))}
              className={cn("flex flex-col items-center gap-2 border px-2 py-3 text-[0.6875rem] rounded-xl", t.buttons === b ? "border-signal text-ink-50" : "border-white/10 text-ink-300 hover:border-white/25")}
            >
              <ButtonSample shape={b} primary={t.colors.primary} />
              {BUTTON_LABEL[b]}
            </button>
          ))}
        </div>
      </Field>
      <Field label="Cantos de fotos e cartões">
        <Segmented label="Cantos" value={t.radius} options={THEME_RADII.map((r) => ({ value: r, label: RADIUS_LABEL[r] }))} onChange={(v) => update((d) => (d.theme.radius = v))} />
      </Field>
      <Divider />
      {MOTION_PLANS.includes(String(site.plan)) ? (
        <Field label="Animações" hint={`${MOTION_HINT[t.motion]}${t.motion === "none" ? "" : " Quem pede menos movimento no aparelho vê o site parado."}`}>
          <Segmented label="Animações" value={t.motion} options={MOTIONS.map((m) => ({ value: m, label: MOTION_OPTION[m] }))} onChange={(v) => update((d) => (d.theme.motion = v))} />
        </Field>
      ) : (
        <Field label="Animações">
          <p className="text-[0.6875rem] leading-relaxed text-ink-400">
            Conteúdo que aparece ao rolar, zoom nas fotos e abertura com movimento.{" "}
            {site.role === "owner" ? "Faz parte dos planos Builder e Forge." : "Liberadas quando o dono do site tem o plano Builder ou Forge."}
          </p>
          {site.role === "owner" && (
            <Link href={routes.plans} className="mt-2 inline-flex text-[0.75rem] text-signal underline-offset-4 hover:underline">
              Ver planos
            </Link>
          )}
        </Field>
      )}
      <Divider />
      <Field label="DESIGN.md">
        <p className="mb-2 text-[0.6875rem] leading-relaxed text-ink-400">A direção visual deste site em texto (cores, fontes, formas e seções), para usar com outra IA ou ferramenta.</p>
        <Button size="sm" icon="download" onClick={() => downloadText("DESIGN.md", designMd(doc, { name: doc.business.name }))} className="w-full">
          Baixar DESIGN.md do site
        </Button>
      </Field>
    </div>
  );
}

const FONT_KINDS: FontKind[] = ["serif", "sans", "display", "script"];

/** Fontes agrupadas por tipo; nos textos só aparecem as de leitura (com e sem serifa). */
function FontGrid({ value, onChange, heading = false }: { value: FontId; onChange: (v: FontId) => void; heading?: boolean }) {
  const ids = heading ? FONT_IDS : BODY_FONT_IDS;
  return (
    <div role="radiogroup" aria-label={heading ? "Fonte dos títulos" : "Fonte dos textos"} className="grid gap-3">
      {FONT_KINDS.map((kind) => {
        const group = ids.filter((id) => FONTS[id].kind === kind);
        if (!group.length) return null;
        return (
          <div key={kind}>
            <p className="mb-1 text-[0.625rem] font-medium tracking-[0.12em] text-ink-500 uppercase">{FONT_KIND_LABELS[kind]}</p>
            <div className="grid grid-cols-2 gap-1.5">
              {group.map((id) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={value === id}
                  onClick={() => onChange(id)}
                  className={cn("flex items-baseline gap-2 border px-2.5 py-2 text-left rounded-xl", value === id ? "border-signal bg-signal-ghost/40" : "border-white/10 hover:border-white/25")}
                >
                  <span className="text-[1.125rem] leading-none text-ink-50" style={{ fontFamily: FONTS[id].stack, fontWeight: heading ? FONTS[id].bold : 400 }}>
                    Aa
                  </span>
                  <span className="truncate text-[0.6875rem] text-ink-300">{FONTS[id].label}</span>
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function LeftPanel() {
  const [tab, setTab] = useState<"sections" | "style">("sections");
  return (
    <div>
      <div role="tablist" aria-label="Painel" className="sticky top-0 z-10 border-b border-white/[0.06] bg-[#060807] p-2.5">
        <div className="well-3d grid grid-cols-2 rounded-full p-1">
        {(
          [
            ["sections", "layers", "Seções"],
            ["style", "palette", "Estilo"],
          ] as const
        ).map(([id, icon, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn("flex h-9 items-center justify-center gap-2 text-[0.8125rem]", segmentClass(tab === id))}
          >
            <Icon name={icon} size={15} />
            {label}
          </button>
        ))}
        </div>
      </div>
      {tab === "sections" ? <SectionsTab /> : <StyleTab />}
    </div>
  );
}
