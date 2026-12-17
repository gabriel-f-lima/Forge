import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import {
  brPhone,
  FONTS,
  IMAGE_WIDTHS,
  PADDINGS,
  SECTION_LABELS,
  TEXT_SIZES,
  type Business,
  type ButtonNode,
  type ButtonStyle,
  type ColorToken,
  type GroupNode,
  type ImageNode,
  type LeafNode,
  type Padding,
  type Section,
  type SiteDoc,
  type SiteTheme,
  type TextNode,
  type TextSize,
} from "./doc";
import { bandVars } from "./art";
import { siteFontVariables } from "./fonts";
import { HeroVideoLayer } from "./HeroVideoLayer";

/**
 * Desenha um site a partir do documento. Sem hooks: roda no servidor (página
 * pública) e no navegador (editor, com `edit`). Responsivo pela largura do próprio
 * site (container queries), então a pré-visualização de celular no editor é fiel.
 *
 * Animações (theme.motion, só com `animate`): os elementos ganham marcações `data-*`
 * e o CSS do site (globals.css, "Animações dos sites") faz o resto, sem JavaScript.
 * O que acompanha a rolagem usa `animation-timeline: view()`; por isso caixas que cortam
 * a foto usam `overflow-clip` (overflow-hidden viraria a área de rolagem da animação).
 */

export interface EditHooks {
  selectedId: string | null;
  onTextCommit: (id: string, text: string) => void;
}

interface Ctx {
  business: Business;
  theme: SiteTheme;
  imageBase: string;
  edit: EditHooks | null;
  /** Conteúdo sobre foto (abertura com foto de fundo): texto claro. */
  onImage?: boolean;
  /** Vitrine (página inicial): sem links reais, sem h1 e sem ids que se repetem. */
  preview?: boolean;
  /** Toca o vídeo da abertura (site no ar, exemplos e pré-visualização do editor). */
  play?: boolean;
}

/** Atributos de link; na vitrine o <a> fica sem destino (não é link nem recebe foco). */
function linkAttrs(ctx: Ctx, href: string, external = false) {
  if (ctx.preview) return {};
  return { href, ...(external ? { target: "_blank", rel: "noopener noreferrer" } : {}) };
}

const v = (t: ColorToken) => `var(--s-${t})`;
const ON: Partial<Record<ColorToken, ColorToken>> = { primary: "onPrimary", onPrimary: "primary", text: "bg", accent: "text", bg: "text", surface: "text" };
/** Cor do texto sobre um fundo cheio na cor `t` (nas faixas fortes, `--s-on-*` corrige o contraste). */
const on = (t: ColorToken) => `var(--s-on-${t}, ${v(ON[t] ?? "bg")})`;
const THEME_RADIUS = { none: "0px", sm: "6px", md: "14px", lg: "26px" } as const;
const IMAGE_RADIUS = { none: "0px", sm: "6px", md: "var(--s-radius)", lg: "calc(var(--s-radius) * 2)", full: "9999px" } as const;
const SINGLE_LINE = new Set(["eyebrow", "title", "caption", "price"]);
const WRAP = "mx-auto w-full max-w-[1180px] px-[clamp(18px,5cqi,56px)]";

/**
 * Tamanho fluido pela largura do site: interpola de 360px (celular) a 1200px.
 * Títulos grandes encolhem mais; textos de até 20px ficam fixos.
 */
function fluid(px: number, ratio = px >= 48 ? 0.58 : px >= 28 ? 0.72 : 0.86): string {
  if (px <= 20) return `${px}px`;
  const min = Math.round(px * ratio);
  return `clamp(${min}px, calc(${min}px + ${((px - min) / 840).toFixed(4)} * (100cqi - 360px)), ${px}px)`;
}
const textSize = (s: TextSize) => fluid(typeof s === "number" ? s : TEXT_SIZES[s]);
const padding = (p: Padding) => {
  const px = typeof p === "number" ? p : PADDINGS[p];
  return px === 0 ? "0px" : fluid(px, 0.55);
};
const isEmpty = (n: LeafNode) => (n.kind === "text" ? !!n.draft || !n.text : n.kind === "image" ? !n.src : false);

function mark(ctx: Ctx, id: string) {
  if (!ctx.edit) return {};
  return { "data-node": id, ...(ctx.edit.selectedId === id ? { "data-selected": "" } : {}) };
}

// ── peças ────────────────────────────────────────────────────────────────

function TextView({ node, ctx, h1 = false }: { node: TextNode; ctx: Ctx; h1?: boolean }) {
  if (!ctx.edit && (node.draft || !node.text)) return null;
  const Tag = node.role === "title" ? (h1 ? "h1" : "h2") : "p";
  const editing = ctx.edit?.selectedId === node.id;
  const px = typeof node.size === "number" ? node.size : TEXT_SIZES[node.size];
  const headingFont = FONTS[ctx.theme.fontHeading];
  // letra desenhada à mão só nos títulos grandes; nos pequenos (nome do prato, do serviço) fica a do texto
  const heading = node.font === "heading" && !(headingFont.kind === "script" && px < 26);
  const font = heading ? headingFont : FONTS[ctx.theme.fontBody];
  const weight = node.weight === "bold" ? (heading ? font.bold : 700) : node.weight === "medium" ? (heading ? Math.min(font.bold, 500) : 600) : 400;
  const light = node.role === "title" || node.color === "text" ? "#ffffff" : "rgba(255,255,255,0.86)";
  const style: CSSProperties = {
    fontSize: textSize(node.size),
    color: ctx.onImage ? light : v(node.color),
    fontWeight: weight,
    textAlign: node.align === "start" ? "left" : node.align === "end" ? "right" : "center",
    fontFamily: heading ? "var(--s-font-h)" : "var(--s-font-b)",
    lineHeight: node.role === "title" ? (px >= 48 ? 1.04 : 1.14) + (heading ? (font.lead ?? 0) : 0) : node.role === "eyebrow" || node.role === "price" ? 1.3 : 1.65,
    letterSpacing: node.role === "eyebrow" ? "0.18em" : heading && (px >= 28 || font.caps) ? font.tracking : undefined,
    textWrap: node.role === "title" ? "balance" : "pretty",
    whiteSpace: "pre-line",
    overflowWrap: "anywhere",
    ...(node.role === "eyebrow" || (heading && font.caps) ? { textTransform: "uppercase" } : {}),
    ...(node.role === "body" || node.role === "subtitle" ? { maxWidth: "62ch", marginInline: node.align === "center" ? "auto" : node.align === "end" ? "0 0 0 auto" : undefined } : {}),
  };
  const editable =
    editing && ctx.edit
      ? {
          contentEditable: true,
          suppressContentEditableWarning: true,
          onBlur: (e: React.FocusEvent<HTMLElement>) => ctx.edit!.onTextCommit(node.id, e.currentTarget.innerText),
          onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
            if (e.key === "Escape" || (e.key === "Enter" && SINGLE_LINE.has(node.role))) {
              e.preventDefault();
              e.currentTarget.blur();
            }
          },
          onPaste: (e: React.ClipboardEvent<HTMLElement>) => {
            // só texto puro: nada de HTML colado de outro site
            e.preventDefault();
            document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
          },
        }
      : {};
  return (
    <Tag {...mark(ctx, node.id)} {...editable} data-role={node.role} data-align={node.align} data-draft={node.draft || undefined} style={style}>
      {node.text || (ctx.edit ? "Texto" : null)}
    </Tag>
  );
}

/** Imagem. `fill`: ocupa a caixa do layout (a caixa define proporção e cantos). */
function ImageView({
  node,
  ctx,
  fill = false,
  className,
  label = "Escolher imagem",
  background = false,
  motion = false,
}: {
  node: ImageNode;
  ctx: Ctx;
  fill?: boolean;
  className?: string;
  label?: string;
  /** Fundo da seção: o aviso vai para o canto (no meio, ficaria embaixo do título). */
  background?: boolean;
  /** Foto de fundo da abertura: zoom lento ao abrir e profundidade ao rolar. */
  motion?: boolean;
}) {
  const width = typeof node.width === "number" ? node.width : IMAGE_WIDTHS[node.width];
  const style: CSSProperties = fill
    ? { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: node.fit }
    : { width: `${width}%`, aspectRatio: node.ratio === "auto" ? undefined : node.ratio.replace(":", " / "), objectFit: node.fit, borderRadius: IMAGE_RADIUS[node.radius] };
  if (!node.src) {
    if (!ctx.edit) return null;
    return (
      <div
        {...mark(ctx, node.id)}
        data-empty-image=""
        className={cn(
          "mx-auto flex gap-2 text-[13px] font-medium",
          background ? "items-start justify-end px-5 pt-[104px]" : "flex-col items-center justify-center p-4 text-center",
          className,
        )}
        style={{ ...style, aspectRatio: fill ? undefined : (style.aspectRatio ?? "4 / 3"), background: `color-mix(in srgb, ${v("surface")} 80%, ${v("text")} 6%)`, color: v("muted") }}
      >
        <span
          className={cn("inline-flex items-center gap-2", background ? "rounded-full px-3 py-1.5" : "flex-col")}
          style={background ? { background: `color-mix(in srgb, ${v("surface")} 70%, transparent)`, border: `1px solid color-mix(in srgb, ${v("text")} 14%, transparent)` } : undefined}
        >
          <svg viewBox="0 0 24 24" width={background ? 16 : 22} height={background ? 16 : 22} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <rect x="3" y="4" width="18" height="16" rx="2.5" />
            <circle cx="9" cy="10" r="1.8" />
            <path d="m4 18 5-5 4 4 3-3 4 4" />
          </svg>
          {label}
        </span>
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- imagens enviadas pelo usuário, proporção definida no CSS
    <img
      {...mark(ctx, node.id)}
      {...(motion ? { "data-kb": "" } : {})}
      src={ctx.imageBase + node.src}
      alt={node.alt}
      loading="lazy"
      decoding="async"
      className={cn("mx-auto block h-auto max-w-full", className)}
      style={style}
    />
  );
}

/** Aparece ao rolar; `i` (0 a 2) atrasa um pouco os itens lado a lado numa grade. */
const reveal = (i = 0) => ({ "data-rv": i % 3 });

/**
 * Caixa com proporção e cantos para uma imagem que preenche. `motion`: "reveal" aparece ao
 * rolar (com zoom na foto nas animações marcantes); "hero" entra junto com a abertura;
 * "zoom" só o zoom (a foto já está dentro de um cartão que aparece ao rolar).
 */
function Frame({
  node,
  ctx,
  ratio,
  className,
  radius,
  label,
  motion = "reveal",
  index = 0,
}: {
  node: ImageNode;
  ctx: Ctx;
  ratio?: string;
  className?: string;
  radius?: string;
  label?: string;
  motion?: "reveal" | "hero" | "zoom";
  index?: number;
}) {
  if (!node.src && !ctx.edit) return null;
  return (
    <div
      {...(motion === "hero" ? { "data-hero-img": "" } : motion === "reveal" ? reveal(index) : {})}
      data-zoom=""
      className={cn("relative w-full overflow-clip", className)}
      style={{ aspectRatio: ratio ?? (node.ratio === "auto" ? "4 / 3" : node.ratio.replace(":", " / ")), borderRadius: radius ?? IMAGE_RADIUS[node.radius] }}
    >
      <ImageView node={node} ctx={ctx} fill label={label} />
    </div>
  );
}

function buttonHref(node: ButtonNode, b: Business): { href: string; external: boolean } {
  switch (node.action) {
    case "whatsapp": {
      const n = brPhone(b.whatsapp || b.phone);
      return n ? { href: `https://wa.me/${n}`, external: true } : { href: "#contato", external: false };
    }
    case "phone": {
      const n = brPhone(b.phone || b.whatsapp);
      return { href: n ? `tel:+${n}` : "#contato", external: false };
    }
    case "email":
      return { href: b.email ? `mailto:${b.email}` : "#contato", external: false };
    case "link":
      return node.target ? { href: node.target, external: true } : { href: "#", external: false };
    case "section":
      return { href: node.target ? `#s-${node.target}` : "#", external: false };
  }
}

/**
 * Cores do botão em variáveis (o CSS de globals.css desenha a forma e troca no hover sem
 * !important). Cada forma tem as suas:
 * - block: rótulo + quadrado da seta com as cores invertidas; no hover o rótulo também inverte
 *   e os dois viram um bloco só;
 * - offset: borda e sombra dura na cor do texto (na faixa de destaque, `--s-edge`); no hover o
 *   botão afunda na sombra;
 * - line: texto com sublinhado grosso na cor de destaque; no hover o sublinhado sobe e preenche.
 * Sobre a foto: branco e #111 (lê em qualquer foto), com a cor da marca no quadrado ou na sombra.
 */
export function buttonVars(shape: ButtonStyle, solid: boolean, onImage: boolean | undefined, color: ColorToken): Record<string, string> {
  const W = "#ffffff";
  const K = "#111111";
  // borda/sombra dura: cor do texto, ou a da faixa de destaque (art.ts) que contrasta com o botão
  const edge = `var(--s-edge, ${v("text")})`;
  if (shape === "block") {
    // o quadrado da seta é o inverso do rótulo; sobre a foto, na cor de destaque da marca
    const c = onImage
      ? solid
        ? { bg: W, fg: K, line: W, tile: color === "primary" ? v("primary") : K, tfg: color === "primary" ? on("primary") : W }
        : { bg: "transparent", fg: W, line: W, tile: W, tfg: K }
      : solid
        ? { bg: v(color), fg: on(color), line: v(color), tile: on(color), tfg: v(color) }
        : { bg: "transparent", fg: v(color), line: v(color), tile: v(color), tfg: on(color) };
    return { "--b-bg": c.bg, "--b-fg": c.fg, "--b-line": c.line, "--b-tile": c.tile, "--b-tile-fg": c.tfg, "--b-hbg": c.tile, "--b-hfg": c.tfg, "--b-hline": c.line };
  }
  if (shape === "offset") {
    if (onImage) {
      return solid
        ? { "--b-bg": W, "--b-fg": K, "--b-line": K, "--b-shadow": color === "primary" ? v("primary") : K, "--b-hbg": W, "--b-hfg": K }
        : { "--b-bg": "transparent", "--b-fg": W, "--b-line": W, "--b-shadow": W, "--b-hbg": W, "--b-hfg": K };
    }
    return solid
      ? { "--b-bg": v(color), "--b-fg": on(color), "--b-line": edge, "--b-shadow": edge, "--b-hbg": v(color), "--b-hfg": on(color) }
      : { "--b-bg": on("text"), "--b-fg": v("text"), "--b-line": edge, "--b-shadow": edge, "--b-hbg": on("text"), "--b-hfg": v("text") };
  }
  if (onImage) {
    return solid
      ? { "--b-fg": W, "--b-line": W, "--b-thick": "3px", "--b-hbg": W, "--b-hfg": K }
      : { "--b-fg": W, "--b-line": "rgba(255,255,255,0.6)", "--b-thick": "1.5px", "--b-hbg": W, "--b-hfg": K };
  }
  return solid
    ? { "--b-fg": v("text"), "--b-line": v(color), "--b-thick": "3px", "--b-hbg": v(color), "--b-hfg": on(color) }
    : { "--b-fg": v("text"), "--b-line": `color-mix(in srgb, ${v("text")} 55%, transparent)`, "--b-thick": "1.5px", "--b-hbg": v("text"), "--b-hfg": on("text") };
}

/** Rótulo em caixa-alta espaçada no bloco e com fontes de título em caixa-alta (Anton, Bebas…). */
const buttonCaps = (t: SiteTheme) => t.buttons === "block" || !!FONTS[t.fontHeading].caps;
const BUTTON_FONT = { sm: 14, md: 15, lg: 17 } as const;
const BUTTON_PAD = { sm: ["10px", "16px"], md: ["14px", "22px"], lg: ["17px", "28px"] } as const;

/**
 * Botão do conteúdo, na forma do tema (bloco, sombra marcada ou sublinhado), com a seta no fim
 * no lugar do ícone do WhatsApp: ↗ quando sai do site, → quando leva a outra parte da página.
 */
function ButtonView({ node, ctx }: { node: ButtonNode; ctx: Ctx }) {
  const { href, external } = buttonHref(node, ctx.business);
  const shape = ctx.theme.buttons;
  const caps = shape !== "line" && buttonCaps(ctx.theme);
  const base = BUTTON_FONT[node.size] ?? 15;
  const fontSize = shape === "line" ? base + 3 : Math.round(base * (caps ? 0.84 : 1));
  return (
    <a
      {...mark(ctx, node.id)}
      {...linkAttrs(ctx, href, external)}
      data-variant={node.variant}
      data-shape={shape}
      className={cn("s-btn", caps && "s-btn-caps")}
      style={{ ...buttonVars(shape, node.variant === "solid", ctx.onImage, node.color), "--b-py": (BUTTON_PAD[node.size] ?? BUTTON_PAD.md)[0], "--b-px": (BUTTON_PAD[node.size] ?? BUTTON_PAD.md)[1], fontSize, fontFamily: "var(--s-font-b)" } as CSSProperties}
    >
      <span className="s-btn-label">{node.label}</span>
      <Arrow out={external} size={node.size === "lg" ? 18 : 16} />
    </a>
  );
}

/** Seta do fim do botão: ↗ quando sai do site, → quando fica nele. No hover sai e volta. */
function Arrow({ out, size = 16 }: { out: boolean; size?: number }) {
  return (
    <span data-arrow={out ? "out" : "next"} aria-hidden="true">
      <Icon name={out ? "arrow" : "next"} size={size} />
    </span>
  );
}

/** Textos e botões em ordem; botões seguidos ficam na mesma linha. */
function Content({
  nodes,
  ctx,
  h1 = false,
  className,
  motion,
}: {
  nodes: LeafNode[];
  ctx: Ctx;
  h1?: boolean;
  className?: string;
  /** "hero": cada parte entra em sequência ao abrir a página; "reveal": cada parte sobe ao rolar. */
  motion?: "hero" | "reveal";
}) {
  const out: ReactNode[] = [];
  let row: ButtonNode[] = [];
  const flush = () => {
    if (!row.length) return;
    const center = row.length > 0 && out.length > 0 && nodes.some((n) => n.kind === "text" && n.role === "title" && n.align === "center");
    out.push(
      <div key={`row-${out.length}`} className={cn("mt-3 flex flex-wrap gap-3", center && "justify-center")}>
        {row.map((b) => (
          <ButtonView key={b.id} node={b} ctx={ctx} />
        ))}
      </div>,
    );
    row = [];
  };
  let firstTitle = h1;
  for (const n of nodes) {
    if (n.kind === "button") row.push(n);
    else {
      flush();
      if (n.kind === "text") {
        out.push(<TextView key={n.id} node={n} ctx={ctx} h1={firstTitle && n.role === "title"} />);
        if (n.role === "title") firstTitle = false;
      } else out.push(<ImageView key={n.id} node={n} ctx={ctx} />);
    }
  }
  flush();
  const attrs = motion === "hero" ? { "data-hero": "" } : motion === "reveal" ? { "data-rvh": "" } : {};
  return (
    <div {...attrs} className={cn("flex flex-col gap-4", className)}>
      {out}
    </div>
  );
}

const ICONS: Record<string, ReactNode> = {
  whatsapp: (
    <path d="M12 3.5a8.5 8.5 0 0 0-7.36 12.75L3.5 20.5l4.36-1.12A8.5 8.5 0 1 0 12 3.5Zm-3.1 4.6c.2 0 .42 0 .6.01.2.01.44-.06.68.52.25.6.85 2.08.92 2.23.08.15.13.33.03.53-.1.2-.15.32-.3.5-.15.17-.32.38-.45.52-.15.15-.3.31-.13.6.17.3.77 1.27 1.65 2.06 1.14 1.01 2.1 1.33 2.4 1.48.3.15.47.12.65-.07.17-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.28.1 1.75.83 2.05.98.3.15.5.22.57.35.08.12.08.72-.17 1.42-.25.7-1.45 1.33-2 1.38-.53.05-1.03.25-3.47-.72-2.94-1.16-4.8-4.17-4.95-4.36-.15-.2-1.18-1.57-1.18-3s.75-2.13 1.02-2.43c.27-.3.58-.37.78-.37Z" fill="currentColor" stroke="none" />
  ),
  phone: <path d="M5 4h3.5l1.6 4-2.1 1.3a11 11 0 0 0 4.7 4.7l1.3-2.1 4 1.6V17a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2Z" />,
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m4 7 8 6 8-6" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  arrow: <path d="M7 17 17 7M9 7h8v8" />,
  next: <path d="M5 12h14m-5-5 5 5-5 5" />,
  instagram: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.3" cy="6.7" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
};

function Icon({ name, size = 18 }: { name: keyof typeof ICONS; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      {ICONS[name]}
    </svg>
  );
}

// ── dados do negócio ─────────────────────────────────────────────────────

interface InfoRow {
  icon: keyof typeof ICONS;
  label: string;
  value: string;
  href?: string;
  external?: boolean;
}

function infoRows(b: Business): InfoRow[] {
  const wa = brPhone(b.whatsapp);
  const tel = brPhone(b.phone);
  return [
    { icon: "whatsapp", label: "WhatsApp", value: b.whatsapp, href: wa ? `https://wa.me/${wa}` : undefined, external: true },
    { icon: "phone", label: "Telefone", value: b.phone, href: tel ? `tel:+${tel}` : undefined },
    { icon: "mail", label: "E-mail", value: b.email, href: b.email ? `mailto:${b.email}` : undefined },
    { icon: "pin", label: "Endereço", value: b.address, href: b.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.address)}` : undefined, external: true },
    { icon: "clock", label: "Horário", value: b.hours },
    { icon: "instagram", label: "Instagram", value: b.instagram ? `@${b.instagram}` : "", href: b.instagram ? `https://instagram.com/${b.instagram}` : undefined, external: true },
  ];
}

function BusinessInfo({ ctx, layout = "list", className }: { ctx: Ctx; layout?: "list" | "row"; className?: string }) {
  const rows = infoRows(ctx.business).filter((r) => ctx.edit || r.value);
  if (!rows.length) return null;
  return (
    <dl {...(ctx.edit ? { "data-business": "" } : {})} data-rvh="" className={cn("grid gap-x-8 gap-y-5", layout === "row" ? "@2xl:grid-cols-2 @4xl:grid-cols-3" : "", className)}>
      {rows.map((r) => (
        <div key={r.label} className={cn("flex gap-3.5", layout === "row" && "flex-col items-center text-center")}>
          <span className="mt-0.5 grid size-10 shrink-0 place-items-center" style={{ background: `color-mix(in srgb, ${v("primary")} 12%, transparent)`, color: v("primary"), borderRadius: "999px" }}>
            <Icon name={r.icon} size={18} />
          </span>
          <div className="min-w-0">
            <dt className="text-[12px] font-semibold tracking-[0.14em] uppercase" style={{ color: v("muted") }}>
              {r.label}
            </dt>
            <dd className="mt-1 text-[16px]" style={{ color: r.value ? v("text") : v("muted"), whiteSpace: "pre-line", overflowWrap: "anywhere" }}>
              {!r.value ? (
                <em>a confirmar com o dono</em>
              ) : r.href && !ctx.edit ? (
                <a {...linkAttrs(ctx, r.href, r.external)} className="s-link">
                  {r.value}
                </a>
              ) : (
                r.value
              )}
            </dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

// ── seções ───────────────────────────────────────────────────────────────

interface Parts {
  leaves: LeafNode[];
  images: ImageNode[];
  groups: GroupNode[];
}

function parts(section: Section): Parts {
  return {
    leaves: section.nodes.filter((n): n is LeafNode => n.kind !== "group" && n.kind !== "image"),
    images: section.nodes.filter((n): n is ImageNode => n.kind === "image"),
    groups: section.nodes.filter((n): n is GroupNode => n.kind === "group"),
  };
}

/** Fundo dos cartões: contrasta com o fundo da seção (nas faixas fortes, "surface" vira um tom da própria faixa). */
const cardBg = (section: Section): ColorToken => (section.bg === "surface" ? "bg" : "surface");

function Item({ group, ctx, className, style, children, index = 0, card = false }: { group: GroupNode; ctx: Ctx; className?: string; style?: CSSProperties; children?: ReactNode; index?: number; card?: boolean }) {
  if (!ctx.edit && group.children.every(isEmpty)) return null;
  return (
    <div {...mark(ctx, group.id)} {...reveal(index)} {...(card ? { "data-card": "" } : {})} className={className} style={style}>
      {children ?? <Content nodes={group.children} ctx={ctx} className="gap-2" />}
    </div>
  );
}

const pick = (group: GroupNode, role: TextNode["role"]) => group.children.find((c): c is TextNode => c.kind === "text" && c.role === role);
const others = (group: GroupNode, used: (LeafNode | undefined)[]) => group.children.filter((c) => !used.includes(c) && c.kind !== "image");
const num = (i: number) => String(i + 1).padStart(2, "0");

function Hero({ section, ctx, p, first }: { section: Section; ctx: Ctx; p: Parts; first: boolean }) {
  const header = <Content nodes={p.leaves} ctx={ctx} h1={first} className="gap-5" motion="hero" />;
  const img = p.images[0];
  if (section.variant === "center") {
    return (
      <div className={WRAP} style={{ paddingBlock: padding(section.padding) }}>
        <div className="mx-auto max-w-3xl">{header}</div>
        {img && <Frame node={img} ctx={ctx} ratio="21 / 9" className="mt-14" radius={IMAGE_RADIUS.lg} label="Escolher imagem de destaque" motion="hero" />}
      </div>
    );
  }
  const left = section.variant === "split-left";
  return (
    <div className={WRAP} style={{ paddingBlock: padding(section.padding) }}>
      <div className="grid items-center gap-12 @3xl:grid-cols-[1.05fr_1fr] @3xl:gap-16">
        <div className={cn(left && "@3xl:order-2")}>{header}</div>
        {img ? (
          <div className={cn("relative", left && "@3xl:order-1")}>
            <div aria-hidden="true" data-hero-decor={left ? "left" : "right"} className="absolute -bottom-4 w-3/4" style={{ [left ? "left" : "right"]: "-16px", top: "18%", background: v("accent"), opacity: 0.45, borderRadius: IMAGE_RADIUS.lg }} />
            <Frame node={img} ctx={ctx} ratio="4 / 5" className="relative" radius={IMAGE_RADIUS.lg} label="Escolher imagem de destaque" motion="hero" />
          </div>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Fundo das aberturas com foto (capa e imersiva): a foto ou, com vídeo, a camada que mostra o
 * 1º quadro e, no site, o vídeo que anda com a rolagem.
 */
function HeroBackground({ img, ctx }: { img: ImageNode | undefined; ctx: Ctx }) {
  if (!img || !(img.src || img.video || ctx.edit)) return null;
  if (!img.video) return <ImageView node={img} ctx={ctx} fill background className="-z-20" label="Escolher imagem de fundo" motion />;
  const url = (path: string) => ctx.imageBase + path;
  return (
    <HeroVideoLayer
      poster={url(img.video.poster)}
      mp4={url(img.video.mp4)}
      webm={img.video.webm ? url(img.video.webm) : undefined}
      alt={img.alt}
      play={!!ctx.play}
      zoom
      lazy={!!ctx.preview}
      nodeProps={mark(ctx, img.id)}
    />
  );
}

/** Com o vídeo tocando, a abertura ocupa a tela toda: presa no topo, nada da página aparece embaixo dela. */
const videoHeight = (img: ImageNode | undefined, ctx: Ctx, min: number): CSSProperties =>
  img?.video && ctx.play ? ({ "--hero-h": `max(${min}px, 100vh)` } as CSSProperties) : {};

function CoverHero({ section, ctx, p, first }: { section: Section; ctx: Ctx; p: Parts; first: boolean }) {
  const img = p.images[0];
  return (
    <div className="relative isolate flex min-h-[var(--hero-h,clamp(540px,86vh,860px))] items-end overflow-clip" style={{ background: v("text"), ...videoHeight(img, ctx, 540) }}>
      <HeroBackground img={img} ctx={ctx} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.38) 0%, rgba(0,0,0,0.12) 32%, rgba(0,0,0,0.78) 100%)" }} />
      <div className={cn(WRAP, "pointer-events-none")} style={{ paddingTop: "140px", paddingBottom: padding(section.padding) }}>
        <div className="pointer-events-auto max-w-[44rem]">
          <Content nodes={p.leaves} ctx={{ ...ctx, onImage: true }} h1={first} className="gap-5" motion="hero" />
        </div>
      </div>
    </div>
  );
}

/**
 * Barra da abertura imersiva: horário e endereço direto sobre a foto, com linhas finas.
 * Sem botão: a abertura já tem o seu e o cabeçalho tem o contato (nada de três botões iguais).
 */
function InfoBar({ ctx }: { ctx: Ctx }) {
  const b = ctx.business;
  const cells = [
    { label: "Horário", value: b.hours.split("\n")[0] },
    { label: "Onde", value: b.address.split("\n")[0] },
  ].filter((c) => c.value || ctx.edit);
  if (!cells.length) return null;
  const line = "rgba(255,255,255,0.3)";
  return (
    <div className="mx-auto grid w-full max-w-[920px] text-left text-white @2xl:flex @2xl:items-center" style={{ borderTop: `1px solid ${line}` }}>
      {cells.map((c, i) => (
        <div key={c.label} className={cn("min-w-0 flex-1 py-4 @2xl:px-7 @2xl:first:pl-0", i > 0 && "border-t @2xl:border-t-0 @2xl:border-l")} style={{ borderColor: line }}>
          <p className="text-[11px] font-semibold tracking-[0.18em] uppercase opacity-70">{c.label}</p>
          <p className="mt-1 truncate text-[15px] font-medium">{c.value || <em className="opacity-70">a confirmar com o dono</em>}</p>
        </div>
      ))}
    </div>
  );
}

/**
 * Abertura imersiva: foto em tela cheia, título grande no centro e a barra com os
 * dados do negócio. Sem foto, um fundo escuro a partir da cor de destaque (texto sempre claro).
 */
function ImmersiveHero({ section, ctx, p, first }: { section: Section; ctx: Ctx; p: Parts; first: boolean }) {
  const img = p.images[0];
  return (
    <div
      className="relative isolate flex min-h-[var(--hero-h,clamp(620px,100vh,940px))] flex-col overflow-clip"
      style={{ background: `linear-gradient(140deg, color-mix(in srgb, ${v("primary")} 55%, #0a0a0a), #0a0a0a 70%)`, ...videoHeight(img, ctx, 620) }}
    >
      <HeroBackground img={img} ctx={ctx} />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.12) 30%, rgba(0,0,0,0.2) 55%, rgba(0,0,0,0.78) 100%)" }}
      />
      <div className={cn(WRAP, "pointer-events-none flex flex-1 flex-col justify-center")} style={{ paddingTop: "150px", paddingBottom: "36px" }}>
        <div className="pointer-events-auto mx-auto max-w-[62rem]">
          <Content nodes={p.leaves} ctx={{ ...ctx, onImage: true }} h1={first} className="gap-6" motion="hero" />
        </div>
      </div>
      <div data-hero-late="" className={cn(WRAP, "pointer-events-auto")} style={{ paddingBottom: padding(section.padding) === "0px" ? "32px" : "clamp(24px, 4cqi, 48px)" }}>
        <InfoBar ctx={ctx} />
      </div>
    </div>
  );
}

function About({ section, ctx, p }: { section: Section; ctx: Ctx; p: Parts }) {
  const img = p.images[0];
  const header = <Content nodes={p.leaves} ctx={ctx} className="gap-5" motion="reveal" />;
  if (section.variant === "quote") {
    return (
      <div className="mx-auto max-w-4xl text-center">
        {header}
        {img && <Frame node={img} ctx={ctx} ratio="16 / 7" className="mt-14" radius={IMAGE_RADIUS.lg} />}
      </div>
    );
  }
  const right = section.variant === "split-right";
  const overlap = section.variant === "overlap";
  return (
    <div className="grid items-center gap-12 @3xl:grid-cols-2 @3xl:gap-20">
      {img ? (
        <div className={cn("relative", right && "@3xl:order-2", overlap && "pb-6 pl-6")}>
          {overlap && <div aria-hidden="true" data-decor="left" className="absolute bottom-0 left-0 h-[78%] w-[78%]" style={{ background: v("primary"), opacity: 0.9, borderRadius: IMAGE_RADIUS.lg }} />}
          <Frame node={img} ctx={ctx} ratio={overlap ? "1 / 1" : "4 / 5"} className="relative" radius={IMAGE_RADIUS.lg} />
        </div>
      ) : null}
      <div className={cn(right && "@3xl:order-1")}>{header}</div>
    </div>
  );
}

function SectionHeader({ p, ctx, center }: { p: Parts; ctx: Ctx; center?: boolean }) {
  if (!p.leaves.length) return null;
  return <Content nodes={p.leaves} ctx={ctx} className={cn("gap-4", center ? "mx-auto max-w-3xl" : "max-w-3xl")} motion="reveal" />;
}

function Features({ section, ctx, p }: { section: Section; ctx: Ctx; p: Parts }) {
  const center = p.leaves.some((n) => n.kind === "text" && n.role === "title" && n.align === "center");
  if (section.variant === "split") {
    return (
      <div className="grid gap-12 @3xl:grid-cols-[0.9fr_1.4fr] @3xl:gap-20">
        <div>
          <SectionHeader p={p} ctx={ctx} />
        </div>
        <div className="grid">
          {p.groups.map((g, i) => {
            const title = pick(g, "title");
            return (
              <Item key={g.id} group={g} ctx={ctx} className="grid grid-cols-[auto_1fr] gap-x-6 border-t py-7 first:border-t-0 first:pt-0" style={{ borderColor: `color-mix(in srgb, ${v("text")} 14%, transparent)` }}>
                <span className="pt-1 text-[15px] font-semibold" style={{ color: v("primary"), fontFamily: "var(--s-font-n)" }}>
                  {num(i)}
                </span>
                <div className="flex flex-col gap-2">
                  {title && <TextView node={title} ctx={ctx} />}
                  <Content nodes={others(g, [title])} ctx={ctx} className="gap-2" />
                </div>
              </Item>
            );
          })}
        </div>
      </div>
    );
  }
  const lines = section.variant === "lines";
  return (
    <>
      <SectionHeader p={p} ctx={ctx} center={center} />
      <div className={cn("grid gap-6 @2xl:grid-cols-2 @4xl:grid-cols-3", p.leaves.length && "mt-14", lines && "gap-x-10 gap-y-12")}>
        {p.groups.map((g, i) => (
          <Item
            key={g.id}
            group={g}
            ctx={ctx}
            index={i}
            card={!lines}
            className={cn("flex flex-col gap-3", lines ? "border-t-2 pt-6" : "p-7 @3xl:p-8")}
            style={lines ? { borderColor: i === 0 ? v("primary") : `color-mix(in srgb, ${v("text")} 16%, transparent)` } : { background: v(cardBg(section)), borderRadius: IMAGE_RADIUS.md }}
          >
            <span className={cn("font-semibold", lines ? "text-[42px] leading-none" : "grid size-11 place-items-center text-[15px]")} style={lines ? { color: `color-mix(in srgb, ${v("primary")} 55%, transparent)`, fontFamily: "var(--s-font-n)" } : { background: v("primary"), color: on("primary"), borderRadius: "999px", fontFamily: "var(--s-font-n)" }}>
              {num(i)}
            </span>
            <Content nodes={g.children} ctx={ctx} className="mt-1 gap-2" />
          </Item>
        ))}
      </div>
    </>
  );
}

function Menu({ section, ctx, p }: { section: Section; ctx: Ctx; p: Parts }) {
  const center = section.variant === "center" || p.leaves.some((n) => n.kind === "text" && n.role === "title" && n.align === "center");
  const items = p.groups.map((g) => ({ g, title: pick(g, "title"), price: pick(g, "price"), image: g.children.find((c): c is ImageNode => c.kind === "image") }));
  let body: ReactNode;
  if (section.variant === "cards") {
    body = (
      <div className="grid gap-6 @2xl:grid-cols-2 @4xl:grid-cols-3">
        {items.map(({ g, title, price, image }, i) => (
          <Item key={g.id} group={g} ctx={ctx} index={i} card className="flex flex-col overflow-clip" style={{ background: v(cardBg(section)), borderRadius: IMAGE_RADIUS.md }}>
            {image && <Frame node={image} ctx={ctx} ratio="4 / 3" radius="0px" motion="zoom" />}
            <div className="flex flex-1 flex-col gap-2 p-6">
              {title && <TextView node={title} ctx={ctx} />}
              <Content nodes={others(g, [title, price])} ctx={ctx} className="gap-2" />
              {price && (
                <div className="mt-auto pt-3">
                  <TextView node={price} ctx={ctx} />
                </div>
              )}
            </div>
          </Item>
        ))}
      </div>
    );
  } else if (section.variant === "center") {
    body = (
      <div className="mx-auto grid max-w-2xl">
        {items.map(({ g, title, price }, i) => (
          <Item key={g.id} group={g} ctx={ctx} className="flex flex-col items-center gap-2 py-7 text-center">
            {i > 0 && <span aria-hidden="true" className="-mt-7 mb-5 h-px w-16" style={{ background: v("accent") }} />}
            {title && <TextView node={title} ctx={ctx} />}
            <Content nodes={others(g, [title, price])} ctx={ctx} className="gap-2" />
            {price && <TextView node={price} ctx={ctx} />}
          </Item>
        ))}
      </div>
    );
  } else {
    body = (
      <div className="grid gap-x-16 gap-y-8 @3xl:grid-cols-2">
        {items.map(({ g, title, price, image }, i) => (
          <Item key={g.id} group={g} ctx={ctx} index={i} className="flex gap-4">
            {image && (image.src || ctx.edit) && (
              <div className="w-20 shrink-0">
                <Frame node={image} ctx={ctx} ratio="1 / 1" radius={IMAGE_RADIUS.sm} label="Foto" motion="zoom" />
              </div>
            )}
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex items-baseline gap-3">
                {title && <TextView node={title} ctx={ctx} />}
                {price && (
                  <>
                    <span aria-hidden="true" data-leader="" className="min-w-6 flex-1 translate-y-[-4px] border-b-2 border-dotted" style={{ borderColor: `color-mix(in srgb, ${v("text")} 22%, transparent)` }} />
                    <span className="shrink-0">
                      <TextView node={price} ctx={ctx} />
                    </span>
                  </>
                )}
              </div>
              <Content nodes={others(g, [title, price])} ctx={ctx} className="gap-1.5" />
            </div>
          </Item>
        ))}
      </div>
    );
  }
  return (
    <>
      <SectionHeader p={p} ctx={ctx} center={center} />
      <div className={cn(p.leaves.length && "mt-14")}>{body}</div>
    </>
  );
}

function Gallery({ section, ctx, p }: { section: Section; ctx: Ctx; p: Parts }) {
  const center = p.leaves.some((n) => n.kind === "text" && n.role === "title" && n.align === "center");
  const images = ctx.edit ? p.images : p.images.filter((i) => i.src);
  let body: ReactNode;
  if (section.variant === "mosaic") {
    body = (
      <div className="grid auto-rows-[clamp(140px,22cqi,260px)] grid-cols-2 gap-4 @3xl:grid-cols-4">
        {images.map((img, i) => (
          <div
            key={img.id}
            {...reveal(i)}
            data-zoom=""
            className={cn("relative overflow-clip", i === 0 || images.length === 2 ? "col-span-2 row-span-2" : images.length === 3 && "col-span-2")}
            style={{ borderRadius: IMAGE_RADIUS.md }}
          >
            <ImageView node={img} ctx={ctx} fill />
          </div>
        ))}
      </div>
    );
  } else if (section.variant === "strip") {
    body = (
      <div className="grid grid-cols-2 gap-4 @3xl:grid-cols-3 @3xl:gap-6">
        {images.map((img, i) => (
          <Frame key={img.id} node={img} ctx={ctx} ratio="3 / 4" className={cn(i % 3 === 1 && "@3xl:mt-12")} radius={IMAGE_RADIUS.md} index={i} />
        ))}
      </div>
    );
  } else {
    body = (
      <div className={cn("grid gap-4 @3xl:gap-5", images.length === 2 ? "@2xl:grid-cols-2" : "grid-cols-2 @3xl:grid-cols-3")}>
        {images.map((img, i) => (
          <Frame key={img.id} node={img} ctx={ctx} ratio={images.length === 2 ? "4 / 3" : "1 / 1"} radius={IMAGE_RADIUS.md} index={i} />
        ))}
      </div>
    );
  }
  return (
    <>
      <SectionHeader p={p} ctx={ctx} center={center} />
      <div className={cn(p.leaves.length && "mt-12")}>{body}</div>
    </>
  );
}

function Testimonials({ section, ctx, p }: { section: Section; ctx: Ctx; p: Parts }) {
  const center = p.leaves.some((n) => n.kind === "text" && n.role === "title" && n.align === "center");
  const quote = (
    <span aria-hidden="true" className="block h-8 text-[64px] leading-none" style={{ color: v("primary"), fontFamily: "var(--s-font-h)" }}>
      “
    </span>
  );
  if (section.variant === "quote") {
    const [main, ...rest] = p.groups;
    return (
      <div className="mx-auto max-w-3xl text-center">
        <SectionHeader p={p} ctx={ctx} center />
        {main && (
          <Item group={main} ctx={ctx} className={cn("flex flex-col items-center gap-4", p.leaves.length && "mt-10")}>
            {quote}
            <Content nodes={main.children} ctx={ctx} className="items-center gap-4" />
          </Item>
        )}
        {rest.length > 0 && (
          <div className="mt-12 grid gap-6 @3xl:grid-cols-2">
            {rest.map((g, i) => (
              <Item key={g.id} group={g} ctx={ctx} index={i} card className="p-6 text-left" style={{ background: v(cardBg(section)), borderRadius: IMAGE_RADIUS.md }} />
            ))}
          </div>
        )}
      </div>
    );
  }
  return (
    <>
      <SectionHeader p={p} ctx={ctx} center={center} />
      <div className={cn("grid gap-6 @2xl:grid-cols-2 @4xl:grid-cols-3", p.leaves.length && "mt-14")}>
        {p.groups.map((g, i) => (
          <Item key={g.id} group={g} ctx={ctx} index={i} card className="flex flex-col gap-4 p-7" style={{ background: v(cardBg(section)), borderRadius: IMAGE_RADIUS.md }}>
            {quote}
            <Content nodes={g.children} ctx={ctx} className="gap-4" />
          </Item>
        ))}
      </div>
    </>
  );
}

function Contact({ section, ctx, p }: { section: Section; ctx: Ctx; p: Parts }) {
  if (section.variant === "center") {
    return (
      <div className="text-center">
        <SectionHeader p={p} ctx={ctx} center />
        <BusinessInfo ctx={ctx} layout="row" className={cn("mx-auto max-w-5xl text-left", p.leaves.length && "mt-14")} />
      </div>
    );
  }
  if (section.variant === "card") {
    return (
      <div data-pop="" className="grid gap-12 p-[clamp(24px,5cqi,64px)] @3xl:grid-cols-2" style={{ background: v(cardBg(section)), borderRadius: IMAGE_RADIUS.lg }}>
        <Content nodes={p.leaves} ctx={ctx} className="gap-4" />
        <BusinessInfo ctx={ctx} />
      </div>
    );
  }
  return (
    <div className="grid items-start gap-12 @3xl:grid-cols-[1fr_1.1fr] @3xl:gap-20">
      <Content nodes={p.leaves} ctx={ctx} className="gap-4" motion="reveal" />
      <BusinessInfo ctx={ctx} className="p-[clamp(22px,4cqi,40px)]" />
    </div>
  );
}

function Cta({ section, ctx, p }: { section: Section; ctx: Ctx; p: Parts }) {
  if (section.variant === "card") {
    return (
      <div data-pop="" className="relative overflow-clip px-[clamp(24px,6cqi,80px)] py-[clamp(40px,7cqi,96px)]" style={{ background: ctx.theme.colors.primary, ...bandVars("primary", ctx.theme.colors), borderRadius: IMAGE_RADIUS.lg }}>
        <div aria-hidden="true" data-orb="" className="absolute -top-24 -right-24 size-72 rounded-full" style={{ background: v("onPrimary"), opacity: 0.08 }} />
        <Content nodes={p.leaves} ctx={ctx} className="relative mx-auto max-w-3xl gap-4" />
      </div>
    );
  }
  if (section.variant === "split") {
    const buttons = p.leaves.filter((n) => n.kind === "button");
    const texts = p.leaves.filter((n) => n.kind !== "button");
    return (
      <div className="flex flex-col gap-8 @3xl:flex-row @3xl:items-center @3xl:justify-between">
        <Content nodes={texts} ctx={ctx} className="max-w-2xl gap-3" motion="reveal" />
        <Content nodes={buttons} ctx={ctx} className="shrink-0" motion="reveal" />
      </div>
    );
  }
  return <Content nodes={p.leaves} ctx={ctx} className="mx-auto max-w-3xl gap-4" motion="reveal" />;
}

function Footer({ section, ctx, p, nav }: { section: Section; ctx: Ctx; p: Parts; nav: NavLink[] }) {
  const b = ctx.business;
  const brand = (
    <p className="text-[22px]" style={{ fontFamily: "var(--s-font-h)", fontWeight: FONTS[ctx.theme.fontHeading].bold, color: v("text"), letterSpacing: FONTS[ctx.theme.fontHeading].tracking, textTransform: FONTS[ctx.theme.fontHeading].caps ? "uppercase" : undefined }}>
      {b.name}
    </p>
  );
  if (section.variant === "columns") {
    const rows = infoRows(b).filter((r) => r.value && r.icon !== "instagram");
    return (
      <div className="grid gap-10 @3xl:grid-cols-[1.3fr_1fr_1fr]">
        <div className="flex flex-col gap-3">
          {brand}
          <Content nodes={p.leaves} ctx={ctx} className="gap-2" />
        </div>
        <div className="flex flex-col gap-2 text-[15px]" style={{ color: v("muted") }}>
          <p className="mb-1 text-[12px] font-semibold tracking-[0.14em] uppercase" style={{ color: v("text") }}>
            Contato
          </p>
          {rows.length ? rows.map((r) => <span key={r.label}>{r.value}</span>) : ctx.edit ? <em {...{ "data-business": "" }}>Dados a confirmar com o dono</em> : null}
        </div>
        <div className="flex flex-col gap-2 text-[15px]">
          <p className="mb-1 text-[12px] font-semibold tracking-[0.14em] uppercase" style={{ color: v("text") }}>
            Navegue
          </p>
          {nav.map((l) => (
            <a key={l.href} {...linkAttrs(ctx, l.href)} className="s-link" style={{ color: v("muted") }}>
              {l.label}
            </a>
          ))}
          {b.instagram && (
            <a {...linkAttrs(ctx, `https://instagram.com/${b.instagram}`, true)} className="s-link" style={{ color: v("muted") }}>
              @{b.instagram}
            </a>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4 @3xl:flex-row @3xl:items-center @3xl:justify-between">
      {brand}
      <Content nodes={p.leaves} ctx={ctx} className="gap-1" />
      {b.instagram && (
        <a {...linkAttrs(ctx, `https://instagram.com/${b.instagram}`, true)} className="inline-flex items-center gap-2 text-[15px]" style={{ color: v("muted") }}>
          <Icon name="instagram" size={17} />@{b.instagram}
        </a>
      )}
    </div>
  );
}

// ── cabeçalho, botão flutuante e página ──────────────────────────────────

interface NavLink {
  href: string;
  label: string;
}

const NAV_TYPES = ["about", "menu", "gallery", "testimonials", "contact"] as const;

function navLinks(doc: SiteDoc, edit: boolean): NavLink[] {
  const out: NavLink[] = [];
  for (const s of doc.sections) {
    // o menu mostra o que o público vê (no editor, seção oculta também fica de fora)
    if (s.hidden || (!edit && !hasContent(s)) || !(NAV_TYPES as readonly string[]).includes(s.type)) continue;
    const title = s.nodes.find((n): n is TextNode => n.kind === "text" && n.role === "title" && !n.draft && !!n.text);
    const label = s.type === "menu" && title && title.text.length <= 16 ? title.text : s.type === "about" ? "Sobre" : SECTION_LABELS[s.type].split(" /")[0];
    if (!out.some((l) => l.label === label)) out.push({ href: `#s-${s.id}`, label });
  }
  return out.slice(0, 4);
}

/** Botão do cabeçalho: contornado, na mesma forma dos botões do site; branco sobre a foto. */
function headerCtaVars(shape: ButtonStyle, overlay: boolean): Record<string, string> {
  return buttonVars(shape, false, overlay, "text");
}

/**
 * Cabeçalho: sobre a foto da abertura é 100% transparente (texto branco); nas outras aberturas
 * é 100% sólido na cor do fundo. Nada de vidro meio transparente. O contato é um botão
 * contornado que se preenche no hover; links com sublinhado que cresce no hover (CSS .s-nav).
 */
function SiteHeader({ ctx, nav, overlay }: { ctx: Ctx; nav: NavLink[]; overlay: boolean }) {
  const b = ctx.business;
  const wa = brPhone(b.whatsapp);
  const tel = brPhone(b.phone);
  const cta = wa ? { href: `https://wa.me/${wa}`, label: "WhatsApp", external: true } : tel ? { href: `tel:+${tel}`, label: "Ligar", external: false } : { href: "#contato", label: "Contato", external: false };
  const font = FONTS[ctx.theme.fontHeading];
  return (
    <header
      {...(ctx.edit ? { "data-business": "" } : {})}
      {...(overlay ? { "data-head-clear": "" } : { "data-head": "" })}
      className={cn("z-30 w-full", overlay ? "absolute inset-x-0 top-0" : "sticky top-0 border-b")}
      style={overlay ? { color: "#ffffff" } : { background: v("bg"), borderColor: `color-mix(in srgb, ${v("text")} 10%, transparent)`, color: v("text") }}
    >
      <div className={cn(WRAP, "flex items-center gap-6", overlay ? "h-[84px]" : "h-[68px]")}>
        <a
          {...linkAttrs(ctx, "#topo")}
          className="min-w-0 truncate text-[19px]"
          style={{ fontFamily: "var(--s-font-h)", fontWeight: font.bold, letterSpacing: font.tracking, textTransform: font.caps ? "uppercase" : undefined, ...(font.kind === "script" ? { fontSize: 23, lineHeight: 1.5 } : {}) }}
        >
          {b.name}
        </a>
        <nav aria-label="Seções" className="ml-auto hidden items-center gap-8 text-[15px] font-medium @3xl:flex">
          {/* sem WhatsApp nem telefone, o botão já é "Contato": não repete o link ao lado */}
          {nav.filter((l) => l.label !== cta.label).map((l) => (
            <a key={l.href} {...linkAttrs(ctx, l.href)} className="s-nav">
              {l.label}
            </a>
          ))}
        </nav>
        <a
          {...linkAttrs(ctx, cta.href, cta.external)}
          data-variant="outline"
          data-shape={ctx.theme.buttons}
          className={cn("s-btn s-head-cta ml-auto shrink-0 @3xl:ml-0", ctx.theme.buttons !== "line" && buttonCaps(ctx.theme) && "s-btn-caps")}
          style={
            {
              // contornado nos dois casos: o botão cheio da página fica sendo o da abertura
              ...headerCtaVars(ctx.theme.buttons, overlay),
              "--b-py": "9px",
              "--b-px": "16px",
              fontSize: ctx.theme.buttons === "line" ? 15 : buttonCaps(ctx.theme) ? 12 : 14,
            } as CSSProperties
          }
        >
          <span className="s-btn-label">{cta.label}</span>
          <Arrow out={cta.external} size={15} />
        </a>
      </div>
    </header>
  );
}

/**
 * No site publicado, seção sem conteúdo real (só textos de exemplo) não aparece:
 * melhor esconder do que mostrar um título solto.
 */
export function hasContent(section: Section): boolean {
  const real = (n: LeafNode) => !isEmpty(n);
  const groups = section.nodes.filter((n): n is GroupNode => n.kind === "group");
  switch (section.type) {
    case "about":
      return section.nodes.some((n) => n.kind === "text" && (n.role === "title" || n.role === "body") && real(n));
    case "features":
    case "menu":
    case "testimonials":
      return groups.some((g) => g.children.some((c) => c.kind === "text" && c.role !== "price" && real(c)));
    case "gallery":
      return section.nodes.some((n) => n.kind === "image" && !!n.src);
    default:
      return true;
  }
}

function SectionView({ section, ctx, first, contactAnchor, nav }: { section: Section; ctx: Ctx; first: boolean; contactAnchor: boolean; nav: NavLink[] }) {
  if (!ctx.edit && (section.hidden || !hasContent(section))) return null;
  const p = parts(section);
  const bleed = section.type === "hero";
  let body: ReactNode;
  switch (section.type) {
    case "hero":
      body =
        section.variant === "cover" ? (
          <CoverHero section={section} ctx={ctx} p={p} first={first} />
        ) : section.variant === "immersive" ? (
          <ImmersiveHero section={section} ctx={ctx} p={p} first={first} />
        ) : (
          <Hero section={section} ctx={ctx} p={p} first={first} />
        );
      break;
    case "about":
      body = <About section={section} ctx={ctx} p={p} />;
      break;
    case "features":
      body = <Features section={section} ctx={ctx} p={p} />;
      break;
    case "menu":
      body = <Menu section={section} ctx={ctx} p={p} />;
      break;
    case "gallery":
      body = <Gallery section={section} ctx={ctx} p={p} />;
      break;
    case "testimonials":
      body = <Testimonials section={section} ctx={ctx} p={p} />;
      break;
    case "contact":
      body = <Contact section={section} ctx={ctx} p={p} />;
      break;
    case "cta":
      body = <Cta section={section} ctx={ctx} p={p} />;
      break;
    case "footer":
      body = <Footer section={section} ctx={ctx} p={p} nav={nav} />;
      break;
  }
  const band = section.type === "cta" && section.variant === "card" ? "bg" : section.bg;
  // faixa forte: as cores de dentro se invertem; o fundo usa a cor original (as variáveis mudam na própria seção)
  const local = bandVars(band, ctx.theme.colors);
  return (
    <section
      id={ctx.preview ? undefined : `s-${section.id}`}
      {...(ctx.edit ? { "data-section": section.id, ...(ctx.edit.selectedId === section.id ? { "data-selected": "" } : {}) } : {})}
      data-hidden={section.hidden || undefined}
      className="relative scroll-mt-20"
      style={{ background: local ? ctx.theme.colors[band] : v(band), ...local, ...(bleed ? {} : { paddingBlock: padding(section.padding) }) }}
    >
      {contactAnchor && !ctx.preview && <span id="contato" className="absolute -top-20" aria-hidden="true" />}
      {bleed ? body : <div className={WRAP}>{body}</div>}
    </section>
  );
}

export function SiteView({
  doc,
  imageBase,
  edit = null,
  preview = false,
  animate = false,
}: {
  doc: SiteDoc;
  imageBase: string;
  edit?: EditHooks | null;
  preview?: boolean;
  /** Liga as animações do tema (site no ar, editor e .zip). Miniaturas ficam paradas. */
  animate?: boolean;
}) {
  const c = doc.theme.colors;
  const style = {
    "--s-bg": c.bg,
    "--s-surface": c.surface,
    "--s-text": c.text,
    "--s-muted": c.muted,
    "--s-primary": c.primary,
    "--s-accent": c.accent,
    "--s-onPrimary": c.onPrimary,
    "--s-font-h": FONTS[doc.theme.fontHeading].stack,
    "--s-font-b": FONTS[doc.theme.fontBody].stack,
    // números das listas: a letra desenhada à mão não serve para "01", "02"
    "--s-font-n": FONTS[doc.theme.fontHeading].kind === "script" ? "var(--s-font-b)" : "var(--s-font-h)",
    "--s-radius": THEME_RADIUS[doc.theme.radius],
    background: c.bg,
    color: c.text,
    fontFamily: "var(--s-font-b)",
  } as CSSProperties;
  const ctx: Ctx = { business: doc.business, theme: doc.theme, imageBase, edit, preview, play: animate && !edit };
  const visible = doc.sections.filter((s) => edit || (!s.hidden && hasContent(s)));
  const contactIndex = doc.sections.findIndex((s) => s.type === "contact" && visible.includes(s));
  const nav = navLinks(doc, !!edit);
  const heroVariant = visible[0]?.type === "hero" ? visible[0].variant : null;
  const overlay = heroVariant === "cover" || heroVariant === "immersive";
  const wa = brPhone(doc.business.whatsapp);
  const motion = animate && doc.theme.motion && doc.theme.motion !== "none" ? doc.theme.motion : undefined;
  return (
    <div
      id={preview ? undefined : "topo"}
      data-motion={motion}
      className={cn("site-view @container relative min-h-full antialiased", siteFontVariables, edit && "site-edit")}
      style={style}
    >
      {doc.business.name && <SiteHeader ctx={ctx} nav={nav} overlay={overlay} />}
      {doc.sections.map((s, i) => (
        <SectionView key={s.id} section={s} ctx={ctx} first={!preview && (s === visible[0] || i === 0)} contactAnchor={i === contactIndex} nav={nav} />
      ))}
      {/* botão flutuante só quando o cabeçalho não acompanha a rolagem (abertura com foto ou site
          sem nome); com foto, ele aparece depois da abertura, onde o botão dela já não está na tela */}
      {wa && (overlay || !doc.business.name) && (
        <div {...(overlay && doc.business.name ? { "data-wa-late": "" } : {})} className="pointer-events-none sticky bottom-5 z-30 -mt-16 flex h-16 justify-end px-5">
          <a
            {...linkAttrs(ctx, `https://wa.me/${wa}`, true)}
            aria-label="Conversar no WhatsApp"
            data-wa=""
            className="pointer-events-auto relative grid size-14 place-items-center rounded-full text-white shadow-[0_10px_30px_-8px_rgb(0_0_0/0.5)] transition-transform hover:scale-105"
            style={{ background: "#25d366" }}
          >
            <Icon name="whatsapp" size={28} />
          </a>
        </div>
      )}
    </div>
  );
}
