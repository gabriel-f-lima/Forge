import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import {
  brPhone,
  FONTS,
  IMAGE_WIDTHS,
  PADDINGS,
  TEXT_SIZES,
  type Business,
  type ButtonNode,
  type ColorToken,
  type GroupNode,
  type ImageNode,
  type LeafNode,
  type Padding,
  type Section,
  type SiteDoc,
  type TextNode,
  type TextSize,
} from "./doc";

/**
 * Desenha um site a partir do documento. Sem hooks: roda no servidor (página
 * pública) e no navegador (editor, com `edit`). Responsivo pela largura do próprio
 * site (container queries), então a pré-visualização de celular no editor é fiel.
 */

export interface EditHooks {
  selectedId: string | null;
  onTextCommit: (id: string, text: string) => void;
}

interface Ctx {
  business: Business;
  imageBase: string;
  edit: EditHooks | null;
}

const v = (t: ColorToken) => `var(--s-${t})`;
const ON: Partial<Record<ColorToken, ColorToken>> = { primary: "onPrimary", onPrimary: "primary", text: "bg", accent: "text" };
const THEME_RADIUS = { none: "0px", sm: "6px", md: "12px", lg: "22px" } as const;
const IMAGE_RADIUS = { none: "0px", sm: "6px", md: "var(--s-radius)", lg: "24px", full: "9999px" } as const;
const SINGLE_LINE = new Set(["eyebrow", "title", "caption", "price"]);

/** Títulos encolhem no celular; textos pequenos ficam fixos. */
function fluid(px: number, min = 0.6): string {
  return px <= 20 ? `${px}px` : `clamp(${Math.round(px * min)}px, ${(px / 12).toFixed(2)}cqi, ${px}px)`;
}
const textSize = (s: TextSize) => fluid(typeof s === "number" ? s : TEXT_SIZES[s], 0.62);
const padding = (p: Padding) => {
  const px = typeof p === "number" ? p : PADDINGS[p];
  return px === 0 ? "0px" : `clamp(${Math.round(px * 0.55)}px, ${(px / 12).toFixed(2)}cqi, ${px}px)`;
};

function mark(ctx: Ctx, id: string) {
  if (!ctx.edit) return {};
  return { "data-node": id, ...(ctx.edit.selectedId === id ? { "data-selected": "" } : {}) };
}

function TextView({ node, ctx, h1 = false }: { node: TextNode; ctx: Ctx; h1?: boolean }) {
  if (!ctx.edit && (node.draft || !node.text)) return null;
  const Tag = node.role === "title" ? (h1 ? "h1" : "h2") : "p";
  const editing = ctx.edit?.selectedId === node.id;
  const style: CSSProperties = {
    fontSize: textSize(node.size),
    color: v(node.color),
    fontWeight: node.weight === "bold" ? 700 : node.weight === "medium" ? 500 : 400,
    textAlign: node.align === "start" ? "left" : node.align === "end" ? "right" : "center",
    fontFamily: node.font === "heading" ? "var(--s-font-h)" : "var(--s-font-b)",
    lineHeight: node.role === "title" ? 1.12 : 1.6,
    whiteSpace: "pre-line",
    overflowWrap: "anywhere",
    ...(node.role === "eyebrow" ? { textTransform: "uppercase", letterSpacing: "0.14em" } : {}),
  };
  const editable = editing && ctx.edit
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
    <Tag {...mark(ctx, node.id)} {...editable} data-draft={node.draft || undefined} style={style}>
      {node.text || (ctx.edit ? "Texto" : null)}
    </Tag>
  );
}

function ImageView({ node, ctx }: { node: ImageNode; ctx: Ctx }) {
  const width = typeof node.width === "number" ? node.width : IMAGE_WIDTHS[node.width];
  const style: CSSProperties = {
    width: `${width}%`,
    aspectRatio: node.ratio === "auto" ? undefined : node.ratio.replace(":", " / "),
    objectFit: node.fit,
    borderRadius: IMAGE_RADIUS[node.radius],
  };
  if (!node.src) {
    if (!ctx.edit) return null;
    return (
      <div
        {...mark(ctx, node.id)}
        data-empty-image=""
        className="mx-auto flex items-center justify-center text-center text-sm"
        style={{ ...style, aspectRatio: style.aspectRatio ?? "4 / 3", background: v("surface"), border: `2px dashed ${v("muted")}`, color: v("muted") }}
      >
        Escolher imagem
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- imagens enviadas pelo usuário, proporção definida no CSS
    <img
      {...mark(ctx, node.id)}
      src={ctx.imageBase + node.src}
      alt={node.alt}
      loading="lazy"
      decoding="async"
      className="mx-auto block h-auto max-w-full"
      style={style}
    />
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

function ButtonView({ node, ctx }: { node: ButtonNode; ctx: Ctx }) {
  const { href, external } = buttonHref(node, ctx.business);
  const pad = node.size === "sm" ? "8px 16px" : node.size === "lg" ? "15px 30px" : "11px 22px";
  const style: CSSProperties =
    node.variant === "solid"
      ? { background: v(node.color), color: v(ON[node.color] ?? "bg"), border: `2px solid ${v(node.color)}` }
      : { color: v(node.color), border: `2px solid ${v(node.color)}` };
  return (
    <a
      {...mark(ctx, node.id)}
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="inline-flex items-center justify-center font-semibold transition-opacity hover:opacity-85"
      style={{ ...style, padding: pad, borderRadius: "var(--s-radius)", fontSize: node.size === "lg" ? 17 : 15 }}
    >
      {node.label}
    </a>
  );
}

/** Textos e botões em ordem; botões seguidos ficam na mesma linha. */
function Content({ nodes, ctx, center = false, h1 = false }: { nodes: LeafNode[]; ctx: Ctx; center?: boolean; h1?: boolean }) {
  const out: ReactNode[] = [];
  let row: ReactNode[] = [];
  const flush = () => {
    if (row.length) out.push(<div key={`row-${out.length}`} className={cn("mt-2 flex flex-wrap gap-3", center && "justify-center")}>{row}</div>);
    row = [];
  };
  let firstTitle = h1;
  for (const n of nodes) {
    if (n.kind === "button") row.push(<ButtonView key={n.id} node={n} ctx={ctx} />);
    else {
      flush();
      if (n.kind === "text") {
        out.push(<TextView key={n.id} node={n} ctx={ctx} h1={firstTitle && n.role === "title"} />);
        if (n.role === "title") firstTitle = false;
      } else out.push(<ImageView key={n.id} node={n} ctx={ctx} />);
    }
  }
  flush();
  return <div className="flex flex-col gap-4">{out}</div>;
}

function GroupView({ group, ctx, card }: { group: GroupNode; ctx: Ctx; card: boolean }) {
  const empty = group.children.every((c) => (c.kind === "text" ? c.draft || !c.text : c.kind === "image" ? !c.src : false));
  if (!ctx.edit && empty) return null;
  return (
    <div
      {...mark(ctx, group.id)}
      className={cn("flex flex-col gap-2", card ? "p-6" : "pb-5")}
      style={card ? { background: v("bg"), borderRadius: "var(--s-radius)" } : { borderBottom: `1px solid ${v("accent")}` }}
    >
      <Content nodes={group.children} ctx={ctx} />
    </div>
  );
}

function BusinessCard({ ctx }: { ctx: Ctx }) {
  const b = ctx.business;
  const wa = brPhone(b.whatsapp);
  const tel = brPhone(b.phone);
  const rows: { label: string; value: string; href?: string; external?: boolean }[] = [
    { label: "WhatsApp", value: b.whatsapp, href: wa ? `https://wa.me/${wa}` : undefined, external: true },
    { label: "Telefone", value: b.phone, href: tel ? `tel:+${tel}` : undefined },
    { label: "E-mail", value: b.email, href: b.email ? `mailto:${b.email}` : undefined },
    { label: "Endereço", value: b.address, href: b.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.address)}` : undefined, external: true },
    { label: "Horário", value: b.hours },
    { label: "Instagram", value: b.instagram ? `@${b.instagram}` : "", href: b.instagram ? `https://instagram.com/${b.instagram}` : undefined, external: true },
  ];
  const visible = ctx.edit ? rows : rows.filter((r) => r.value);
  if (!visible.length) return null;
  return (
    <dl
      {...(ctx.edit ? { "data-business": "" } : {})}
      className="grid gap-4 p-6"
      style={{ background: v("surface"), borderRadius: "var(--s-radius)" }}
    >
      {visible.map((r) => (
        <div key={r.label}>
          <dt className="text-xs font-bold uppercase" style={{ color: v("primary"), letterSpacing: "0.12em" }}>
            {r.label}
          </dt>
          <dd className="mt-1" style={{ color: r.value ? v("text") : v("muted"), whiteSpace: "pre-line", overflowWrap: "anywhere" }}>
            {!r.value ? (
              <em>a confirmar com o dono</em>
            ) : r.href && !ctx.edit ? (
              <a href={r.href} {...(r.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="underline underline-offset-4">
                {r.value}
              </a>
            ) : (
              r.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function SectionView({ section, ctx, first, contactAnchor }: { section: Section; ctx: Ctx; first: boolean; contactAnchor: boolean }) {
  if (section.hidden && !ctx.edit) return null;
  const groups = section.nodes.filter((n): n is GroupNode => n.kind === "group");
  const images = section.nodes.filter((n): n is ImageNode => n.kind === "image");
  const content = section.nodes.filter((n): n is LeafNode => n.kind !== "group" && n.kind !== "image");
  const center = content.some((n) => n.kind === "text" && n.role === "title" && n.align === "center");
  const header = content.length > 0 && <Content nodes={content} ctx={ctx} center={center} h1={first && section.type === "hero"} />;

  let body: ReactNode;
  switch (section.type) {
    case "hero":
    case "about":
      body = images.length ? (
        <div className="grid items-center gap-10 @3xl:grid-cols-2 @3xl:gap-14">
          <div className={cn(section.variant === "b" && "@3xl:order-2")}>{header}</div>
          <div className={cn("flex flex-col gap-4", section.variant === "b" && "@3xl:order-1")}>
            {images.map((n) => <ImageView key={n.id} node={n} ctx={ctx} />)}
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-3xl">{header}</div>
      );
      break;
    case "features":
    case "testimonials":
      body = (
        <>
          <div className="mx-auto max-w-3xl">{header}</div>
          <div className="mt-10 grid gap-5 @2xl:grid-cols-2 @4xl:grid-cols-3">
            {groups.map((g) => <GroupView key={g.id} group={g} ctx={ctx} card />)}
          </div>
        </>
      );
      break;
    case "menu":
      body = (
        <>
          <div className="max-w-3xl">{header}</div>
          <div className="mt-10 grid gap-x-12 gap-y-6 @3xl:grid-cols-2">
            {groups.map((g) => <GroupView key={g.id} group={g} ctx={ctx} card={false} />)}
          </div>
        </>
      );
      break;
    case "gallery":
      body = (
        <>
          <div className="mx-auto max-w-3xl">{header}</div>
          <div className="mt-10 grid grid-cols-2 gap-4 @3xl:grid-cols-3">
            {images.map((n) => <ImageView key={n.id} node={n} ctx={ctx} />)}
          </div>
        </>
      );
      break;
    case "contact":
      body = (
        <div className="grid items-start gap-10 @3xl:grid-cols-2">
          <div>{header}</div>
          <BusinessCard ctx={ctx} />
        </div>
      );
      break;
    case "cta":
      body = <div className="mx-auto max-w-3xl text-center">{header}</div>;
      break;
    case "footer":
      body = (
        <div className="flex flex-col gap-3 @3xl:flex-row @3xl:items-center @3xl:justify-between">
          <p className="text-lg font-bold" style={{ fontFamily: "var(--s-font-h)", color: v("text") }}>
            {ctx.business.name}
          </p>
          {header}
          {ctx.business.instagram && (
            <a href={`https://instagram.com/${ctx.business.instagram}`} target="_blank" rel="noopener noreferrer" className="text-sm underline underline-offset-4" style={{ color: v("muted") }}>
              @{ctx.business.instagram}
            </a>
          )}
        </div>
      );
      break;
  }

  return (
    <section
      id={`s-${section.id}`}
      {...(ctx.edit ? { "data-section": section.id, ...(ctx.edit.selectedId === section.id ? { "data-selected": "" } : {}) } : {})}
      data-hidden={section.hidden || undefined}
      className="relative px-[clamp(16px,5cqi,48px)]"
      style={{ background: v(section.bg), paddingBlock: padding(section.padding) }}
    >
      {contactAnchor && <span id="contato" className="absolute -top-4" aria-hidden="true" />}
      <div className="mx-auto w-full max-w-[1100px]">{body}</div>
    </section>
  );
}

export function SiteView({ doc, imageBase, edit = null }: { doc: SiteDoc; imageBase: string; edit?: EditHooks | null }) {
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
    "--s-radius": THEME_RADIUS[doc.theme.radius],
    background: c.bg,
    color: c.text,
    fontFamily: "var(--s-font-b)",
  } as CSSProperties;
  const ctx: Ctx = { business: doc.business, imageBase, edit };
  const contactIndex = doc.sections.findIndex((s) => s.type === "contact" && (!s.hidden || edit));
  return (
    <div className={cn("site-view @container min-h-full", edit && "site-edit")} style={style}>
      {doc.sections.map((s, i) => (
        <SectionView key={s.id} section={s} ctx={ctx} first={i === 0} contactAnchor={i === contactIndex} />
      ))}
    </div>
  );
}
