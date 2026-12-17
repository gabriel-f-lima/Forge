"use client";

import { useRef, useState } from "react";
import { Select } from "@/components/ui/Select";
import { cn } from "@/lib/utils/cn";
import { generateImageAction } from "../actions";
import {
  cleanText,
  findNode,
  FREE,
  IMAGE_WIDTHS,
  LAYOUTS,
  MAX,
  PADDINGS,
  RADII,
  RATIOS,
  safeUrl,
  SECTION_LABELS,
  TEXT_SIZES,
  type ButtonNode,
  type GroupNode,
  type ImageNode,
  type Section,
  type SiteDoc,
  type SiteNode,
  type TextNode,
} from "../doc";
import { applyLayout } from "../templates";
import { prepareImage } from "./compress";
import { LayoutThumb } from "./LayoutThumb";
import { HeroVideoField } from "./HeroVideo";
import { addImage, addItem, duplicateSection } from "./mutations";
import { useEditor } from "./SiteEditor";
import { Button, Divider, Field, Icon, inputClass, Note, Range, Segmented, Swatches } from "./ui";

const ROLE_LABEL: Record<TextNode["role"], string> = { eyebrow: "Sobretítulo", title: "Título", subtitle: "Subtítulo", body: "Texto", caption: "Legenda", price: "Preço" };
const RATIO_LABEL: Record<(typeof RATIOS)[number], string> = { auto: "Original", "1:1": "1:1", "4:3": "4:3", "3:2": "3:2", "16:9": "16:9", "3:4": "3:4" };
const RADIUS_LABEL: Record<(typeof RADII)[number], string> = { none: "Reto", sm: "Leve", md: "Tema", lg: "Mais", full: "Círculo" };
const SIZE_LABEL: Record<keyof typeof TEXT_SIZES, string> = { sm: "P", md: "M", lg: "G", xl: "GG", "2xl": "XL", "3xl": "2XL", "4xl": "3XL" };
const SINGLE = new Set(["eyebrow", "title", "caption", "price"]);

const sizePx = (v: TextNode["size"]) => (typeof v === "number" ? v : TEXT_SIZES[v]);
const widthPct = (v: ImageNode["width"]) => (typeof v === "number" ? v : IMAGE_WIDTHS[v]);
const padPx = (v: Section["padding"]) => (typeof v === "number" ? v : PADDINGS[v]);

function editNode<T extends SiteNode>(id: string, fn: (n: T) => void) {
  return (d: SiteDoc) => {
    const n = findNode(d, id)?.node;
    if (n) fn(n as T);
  };
}

function TextInspector({ node }: { node: TextNode }) {
  const { update, doc } = useEditor();
  const set = (fn: (n: TextNode) => void, merge?: string) => update(editNode<TextNode>(node.id, fn), merge);
  const single = SINGLE.has(node.role);
  return (
    <>
      <Field label="Texto" hint="Dica: dá para clicar e digitar direto no site.">
        {node.draft && (
          <div className="mb-3">
            <Note tone="warn">
              Texto de exemplo: não aparece no site publicado até você editar.{" "}
              <button type="button" className="underline" onClick={() => set((n) => delete n.draft)}>
                Usar assim mesmo
              </button>
            </Note>
          </div>
        )}
        <textarea
          aria-label="Texto"
          value={node.text}
          rows={single ? 2 : 6}
          maxLength={single ? MAX.short : MAX.text}
          onChange={(e) =>
            set((n) => {
              n.text = e.target.value.slice(0, single ? MAX.short : MAX.text);
              delete n.draft;
            }, `text-${node.id}`)
          }
          onBlur={(e) => set((n) => (n.text = cleanText(e.target.value, single ? MAX.short : MAX.text, !single)), `text-${node.id}`)}
          className={inputClass}
        />
      </Field>
      <Divider />
      <Field label="Tamanho">
        <Segmented label="Tamanho do texto" value={typeof node.size === "string" ? node.size : null} options={(Object.keys(TEXT_SIZES) as (keyof typeof TEXT_SIZES)[]).map((k) => ({ value: k, label: SIZE_LABEL[k], title: `${TEXT_SIZES[k]}px` }))} onChange={(v) => set((n) => (n.size = v))} />
        <Range label="Tamanho livre" value={sizePx(node.size)} min={FREE.text[0]} max={FREE.text[1]} suffix="px" onChange={(v) => set((n) => (n.size = v), `size-${node.id}`)} />
      </Field>
      <Field label="Cor">
        <Swatches label="Cor do texto" value={node.color} colors={doc.theme.colors} onChange={(c) => set((n) => (n.color = c))} />
      </Field>
      <Field label="Estilo">
        <div className="grid gap-2">
          <Segmented label="Peso" value={node.weight} options={[{ value: "normal", label: "Normal" }, { value: "medium", label: "Médio" }, { value: "bold", label: "Negrito" }]} onChange={(v) => set((n) => (n.weight = v))} />
          <Segmented label="Alinhamento" value={node.align} options={[{ value: "start", label: "Esquerda" }, { value: "center", label: "Centro" }, { value: "end", label: "Direita" }]} onChange={(v) => set((n) => (n.align = v))} />
          <Segmented label="Fonte" value={node.font} options={[{ value: "heading", label: "Fonte de título" }, { value: "body", label: "Fonte de texto" }]} onChange={(v) => set((n) => (n.font = v))} />
        </div>
      </Field>
    </>
  );
}

function ImageInspector({ node }: { node: ImageNode }) {
  const { update, doc, site, patchSite, ai, imageBase, notify, openDialog, reloadImages } = useEditor();
  const set = (fn: (n: ImageNode) => void, merge?: string) => update(editNode<ImageNode>(node.id, fn), merge);
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"upload" | "ai" | null>(null);
  const left = site.imagesToday.limit - site.imagesToday.used;

  const upload = async (f: File | undefined) => {
    if (!f) return;
    setBusy("upload");
    try {
      const form = new FormData();
      form.append("file", await prepareImage(f), "imagem");
      const res = await fetch(`/api/sites/${site.id}/images`, { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Não foi possível enviar a imagem.");
      set((n) => {
        n.src = data.path;
        delete n.video; // o vídeo era da foto antiga
        if (!n.alt) n.alt = cleanText(f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "), MAX.alt);
      });
      void reloadImages();
      notify("Imagem trocada.");
    } catch (e) {
      notify(e instanceof Error ? e.message : "Não foi possível enviar a imagem.", "error");
    } finally {
      setBusy(null);
      if (file.current) file.current.value = "";
    }
  };

  const generate = async () => {
    setBusy("ai");
    const res = await generateImageAction(site.id, node.role, node.prompt);
    setBusy(null);
    if (!res.ok) return notify(res.error, "error");
    patchSite({ aiImages: site.aiImages + 1, imagesToday: { ...site.imagesToday, used: site.imagesToday.used + 1 } });
    set((n) => {
      n.src = res.path;
      delete n.video;
      if (!n.alt) n.alt = cleanText(doc.business.name, MAX.alt);
    });
    void reloadImages();
    notify("Imagem gerada.");
  };

  return (
    <>
      <Field>
        <div className="relative grid aspect-[4/3] place-items-center overflow-hidden border border-white/10 bg-white/[0.03] rounded-xl">
          {node.src ? (
            // eslint-disable-next-line @next/next/no-img-element -- prévia da imagem do usuário
            <img src={imageBase + node.src} alt="" className="size-full object-cover" />
          ) : (
            <span className="flex flex-col items-center gap-2 px-6 text-center text-[0.75rem] text-ink-400">
              <Icon name="image" size={22} />
              Sem imagem: no site publicado, este espaço não aparece.
            </span>
          )}
          {busy && (
            <span className="absolute inset-0 grid place-items-center bg-void/70 text-[0.75rem] text-ink-100">
              {busy === "ai" ? "Gerando… (até 1 min)" : "Enviando…"}
            </span>
          )}
        </div>
        <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => void upload(e.target.files?.[0])} />
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button tone="primary" icon="upload" disabled={!!busy} onClick={() => file.current?.click()}>
            Enviar foto
          </Button>
          <Button icon="image" disabled={!!busy} onClick={() => openDialog("library", { pickTarget: node.id })}>
            Biblioteca
          </Button>
        </div>
        {node.src && (
          <button type="button" disabled={!!busy} onClick={() =>
              set((n) => {
                n.src = null;
                delete n.video;
              })
            } className="mt-2 text-[0.75rem] text-ink-400 hover:text-danger">
            Tirar a imagem
          </button>
        )}
        <p className="mt-2 text-[0.6875rem] leading-relaxed text-ink-400">JPG, PNG ou WebP. A foto é reduzida e os dados de localização são removidos antes do envio.</p>
      </Field>
      {node.role === "hero" && (
        <>
          <Divider />
          <HeroVideoField node={node} />
        </>
      )}
      {ai.images && (
        <>
          <Divider />
          <Field label="Gerar com IA">
            <textarea
              aria-label="Descrição da imagem"
              value={node.prompt}
              rows={3}
              maxLength={MAX.prompt}
              placeholder="Descreva a foto (ex.: bolo de morango em mesa clara, luz natural)"
              onChange={(e) => set((n) => (n.prompt = e.target.value.slice(0, MAX.prompt)), `prompt-${node.id}`)}
              className={inputClass}
            />
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[0.6875rem] text-ink-400">{left > 0 ? `${left} de ${site.imagesToday.limit} fotos hoje` : "Cota de fotos de hoje usada"}</span>
              <Button size="sm" icon="sparkles" disabled={!!busy || left <= 0 || node.prompt.trim().length < 8} onClick={() => void generate()}>
                Gerar
              </Button>
            </div>
          </Field>
        </>
      )}
      <Divider />
      <Field label="Descrição (acessibilidade)">
        <input aria-label="Texto alternativo" value={node.alt} maxLength={MAX.alt} onChange={(e) => set((n) => (n.alt = e.target.value.slice(0, MAX.alt)), `alt-${node.id}`)} className={inputClass} placeholder="O que aparece na foto" />
      </Field>
      <Field label="Encaixe e formato" hint="Em layouts com moldura, o próprio layout define o formato.">
        <div className="grid gap-2">
          <Segmented label="Encaixe" value={node.fit} options={[{ value: "cover", label: "Preencher" }, { value: "contain", label: "Inteira" }]} onChange={(v) => set((n) => (n.fit = v))} />
          <Segmented label="Proporção" value={node.ratio} options={RATIOS.map((r) => ({ value: r, label: RATIO_LABEL[r] }))} onChange={(v) => set((n) => (n.ratio = v))} />
          <Segmented label="Cantos" value={node.radius} options={RADII.map((r) => ({ value: r, label: RADIUS_LABEL[r] }))} onChange={(v) => set((n) => (n.radius = v))} />
        </div>
        <Range label="Largura" value={widthPct(node.width)} min={FREE.image[0]} max={FREE.image[1]} suffix="%" onChange={(v) => set((n) => (n.width = v), `width-${node.id}`)} />
      </Field>
    </>
  );
}

function ButtonInspector({ node }: { node: ButtonNode }) {
  const { update, doc } = useEditor();
  const set = (fn: (n: ButtonNode) => void, merge?: string) => update(editNode<ButtonNode>(node.id, fn), merge);
  const [url, setUrl] = useState(node.action === "link" ? node.target : "");
  return (
    <>
      <Field label="Texto do botão">
        <input aria-label="Texto do botão" value={node.label} maxLength={MAX.label} onChange={(e) => set((n) => (n.label = e.target.value.slice(0, MAX.label)), `label-${node.id}`)} className={inputClass} />
      </Field>
      <Field label="Ao clicar">
        <Select
          square
          label="Ação do botão"
          value={node.action}
          options={[
            { value: "whatsapp", label: "Abrir o WhatsApp" },
            { value: "phone", label: "Ligar" },
            { value: "email", label: "Enviar e-mail" },
            { value: "link", label: "Abrir um link" },
            { value: "section", label: "Ir para uma seção" },
          ]}
          onChange={(v) =>
            set((n) => {
              n.action = v as ButtonNode["action"];
              n.target = "";
            })
          }
        />
        {node.action === "link" && (
          <div className="mt-2">
            <input aria-label="Endereço do link" value={url} placeholder="https://" onChange={(e) => setUrl(e.target.value)} onBlur={() => set((n) => (n.target = safeUrl(url) ?? ""))} className={inputClass} />
            {url && !safeUrl(url) && <p className="mt-1 text-[0.6875rem] text-danger">Use um endereço http(s) válido.</p>}
          </div>
        )}
        {node.action === "section" && (
          <div className="mt-2">
            <Select square label="Seção de destino" value={node.target} placeholder="Escolha a seção" options={doc.sections.map((s, i) => ({ value: s.id, label: `${i + 1}. ${SECTION_LABELS[s.type]}` }))} onChange={(v) => set((n) => (n.target = v))} />
          </div>
        )}
        {["whatsapp", "phone", "email"].includes(node.action) && <p className="mt-2 text-[0.6875rem] text-ink-400">Usa o contato dos dados do negócio (Configurações).</p>}
      </Field>
      <Field label="Aparência">
        <div className="grid gap-2">
          <Segmented label="Estilo" value={node.variant} options={[{ value: "solid", label: "Preenchido" }, { value: "outline", label: "Contorno" }]} onChange={(v) => set((n) => (n.variant = v))} />
          <Segmented label="Tamanho do botão" value={node.size} options={[{ value: "sm", label: "Pequeno" }, { value: "md", label: "Médio" }, { value: "lg", label: "Grande" }]} onChange={(v) => set((n) => (n.size = v))} />
        </div>
        <div className="mt-3">
          <Swatches label="Cor do botão" value={node.color} colors={doc.theme.colors} onChange={(c) => set((n) => (n.color = c))} />
        </div>
      </Field>
    </>
  );
}

function GroupInspector({ node }: { node: GroupNode }) {
  const { select } = useEditor();
  return (
    <Field label="Partes deste item" hint="Clique numa parte para editar.">
      <div className="grid gap-1">
        {node.children.map((c) => (
          <button key={c.id} type="button" onClick={() => select(c.id)} className="flex items-center gap-2 truncate border border-white/10 px-3 py-2 text-left text-[0.75rem] text-ink-200 hover:border-white/25 rounded-xl">
            <Icon name={c.kind === "image" ? "image" : "pencil"} size={13} className="text-ink-400" />
            <span className="truncate">{c.kind === "text" ? `${ROLE_LABEL[c.role]}: ${c.text || "(vazio)"}` : c.kind === "image" ? "Imagem" : `Botão: ${c.label}`}</span>
          </button>
        ))}
      </div>
    </Field>
  );
}

function SectionInspector({ section }: { section: Section }) {
  const { update, doc, select, remove } = useEditor();
  const set = (fn: (s: Section) => void, merge?: string) =>
    update((d) => {
      const s = d.sections.find((x) => x.id === section.id);
      if (s) fn(s);
    }, merge);
  const hasGroups = section.nodes.some((n) => n.kind === "group");
  return (
    <>
      <Field label="Layout">
        <div role="radiogroup" aria-label="Layout da seção" className="grid grid-cols-2 gap-2">
          {LAYOUTS[section.type].map((l) => (
            <button
              key={l.id}
              type="button"
              role="radio"
              aria-checked={section.variant === l.id}
              onClick={() => set((s) => applyLayout(s, l.id))}
              className={cn("border p-2 text-left transition-colors rounded-xl", section.variant === l.id ? "border-signal bg-signal-ghost/30" : "border-white/10 hover:border-white/25")}
            >
              <LayoutThumb type={section.type} layout={l.id} className={cn("h-12 w-full", section.variant === l.id ? "text-signal" : "text-ink-400")} />
              <span className="mt-1.5 block text-[0.6875rem] text-ink-200">{l.label}</span>
            </button>
          ))}
        </div>
      </Field>
      <Divider />
      <Field label="Fundo">
        <Swatches label="Cor de fundo" value={section.bg} colors={doc.theme.colors} onChange={(c) => set((s) => (s.bg = c))} />
      </Field>
      <Field label="Espaçamento">
        <Segmented label="Espaçamento" value={typeof section.padding === "string" ? section.padding : null} options={[{ value: "sm" as const, label: "Pequeno" }, { value: "md" as const, label: "Médio" }, { value: "lg" as const, label: "Grande" }]} onChange={(v) => set((s) => (s.padding = v))} />
        <Range label="Espaçamento livre" value={padPx(section.padding)} min={FREE.padding[0]} max={FREE.padding[1]} suffix="px" onChange={(v) => set((s) => (s.padding = v), `pad-${section.id}`)} />
      </Field>
      {(hasGroups || section.type === "gallery") && (
        <>
          <Divider />
          <Field label="Conteúdo">
            <div className="flex flex-wrap gap-2">
              {hasGroups && (
                <Button
                  size="sm"
                  icon="plus"
                  onClick={() => {
                    let id: string | null = null;
                    update((d) => (id = addItem(d, section.id)));
                    if (id) select(id);
                  }}
                >
                  Novo item
                </Button>
              )}
              {section.type === "gallery" && (
                <Button
                  size="sm"
                  icon="plus"
                  onClick={() => {
                    let id: string | null = null;
                    update((d) => (id = addImage(d, section.id)));
                    if (id) select(id);
                  }}
                >
                  Nova foto
                </Button>
              )}
            </div>
          </Field>
        </>
      )}
      <Divider />
      <Field>
        <label className="flex cursor-pointer items-center justify-between gap-3 text-[0.8125rem] text-ink-100">
          Mostrar no site publicado
          <input type="checkbox" checked={!section.hidden} onChange={(e) => set((s) => (s.hidden = !e.target.checked))} className="size-4 accent-[#2dff85]" />
        </label>
        {section.type === "testimonials" && <p className="mt-2 text-[0.6875rem] leading-relaxed text-ink-400">Use só depoimentos reais, com autorização do cliente.</p>}
      </Field>
      <Divider />
      <Field>
        <div className="grid grid-cols-2 gap-2">
          <Button
            icon="copy"
            onClick={() => {
              let id: string | null = null;
              update((d) => (id = duplicateSection(d, section.id)));
              if (id) select(id, true);
            }}
          >
            Duplicar
          </Button>
          <Button tone="danger" icon="trash" onClick={() => remove(section.id)}>
            Excluir seção
          </Button>
        </div>
      </Field>
    </>
  );
}

function Empty() {
  const { doc, openDialog, ai, generation } = useEditor();
  const b = doc.business;
  const missing = [!b.whatsapp && !b.phone && "WhatsApp ou telefone", !b.address && "endereço", !b.hours && "horário"].filter(Boolean) as string[];
  return (
    <div>
      <Field label="Editar o site">
        <ul className="grid gap-2.5 text-[0.8125rem] text-ink-300">
          <li className="flex gap-2.5">
            <Icon name="pencil" size={15} className="mt-0.5 text-signal" />
            Clique em qualquer texto do site para escrever direto nele.
          </li>
          <li className="flex gap-2.5">
            <Icon name="image" size={15} className="mt-0.5 text-signal" />
            Clique numa foto para trocar, enviar ou gerar com IA.
          </li>
          <li className="flex gap-2.5">
            <Icon name="layers" size={15} className="mt-0.5 text-signal" />
            Clique no fundo de uma seção para mudar o layout e as cores.
          </li>
        </ul>
      </Field>
      <Divider />
      <Field label="Dados do negócio">
        {b.confirmed ? (
          <Note tone="ok">Dados confirmados com o responsável.</Note>
        ) : (
          <Note tone="warn">
            Antes de publicar, confirme os dados com o dono{missing.length ? ` (faltam: ${missing.join(", ")})` : ""}.
          </Note>
        )}
        <Button className="mt-3 w-full" onClick={() => openDialog("settings", { tab: "business" })}>
          Abrir dados do negócio
        </Button>
      </Field>
      {ai.text && (
        <>
          <Divider />
          <Field label="IA">
            <Button icon="sparkles" className="w-full" disabled={generation.running} onClick={() => openDialog("generate")}>
              Gerar o site de novo
            </Button>
          </Field>
        </>
      )}
    </div>
  );
}

export function Inspector() {
  const { doc, selectedId, select, remove } = useEditor();
  const section = doc.sections.find((s) => s.id === selectedId);
  const found = !section && selectedId ? findNode(doc, selectedId) : null;
  if (!section && !found) return <Empty />;
  const owner = section ?? found!.section;
  const node = found?.node;
  const label = !node ? "Seção" : node.kind === "text" ? ROLE_LABEL[node.role] : node.kind === "image" ? "Imagem" : node.kind === "button" ? "Botão" : "Item";
  return (
    <div>
      <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-white/[0.06] bg-[#060807] px-4 py-3">
        <nav aria-label="Seleção" className="flex min-w-0 flex-1 flex-wrap items-center gap-1 text-[0.75rem]">
          <button type="button" className={cn("truncate", node ? "text-ink-400 hover:text-ink-50" : "font-medium text-ink-50")} onClick={() => select(owner.id)}>
            {SECTION_LABELS[owner.type]}
          </button>
          {found?.group && (
            <>
              <span className="text-ink-600">/</span>
              <button type="button" className="text-ink-400 hover:text-ink-50" onClick={() => select(found.group!.id)}>
                Item
              </button>
            </>
          )}
          {node && (
            <>
              <span className="text-ink-600">/</span>
              <span className="font-medium text-ink-50">{label}</span>
            </>
          )}
        </nav>
        <button type="button" aria-label="Fechar seleção" onClick={() => select(null)} className="grid size-7 place-items-center text-ink-400 hover:bg-white/[0.06] hover:text-ink-50 rounded-lg">
          <Icon name="close" size={15} />
        </button>
      </div>
      {section && <SectionInspector section={section} />}
      {node?.kind === "text" && <TextInspector key={node.id} node={node} />}
      {node?.kind === "image" && <ImageInspector key={node.id} node={node} />}
      {node?.kind === "button" && <ButtonInspector key={node.id} node={node} />}
      {node?.kind === "group" && <GroupInspector node={node} />}
      {node && (
        <>
          <Divider />
          <Field>
            <Button tone="danger" icon="trash" className="w-full" onClick={() => remove(node.id)}>
              Excluir {node.kind === "group" ? "item" : label.toLowerCase()}
            </Button>
          </Field>
        </>
      )}
    </div>
  );
}
