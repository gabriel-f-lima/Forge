"use client";

import { useRef, useState } from "react";
import { Select } from "@/components/ui/Select";
import { generateImageAction } from "../actions";
import {
  cleanText,
  FREE,
  IMAGE_WIDTHS,
  MAX,
  PADDINGS,
  RADII,
  RATIOS,
  SECTION_LABELS,
  TEXT_SIZES,
  findNode,
  safeUrl,
  type ButtonNode,
  type GroupNode,
  type ImageNode,
  type Section,
  type SiteDoc,
  type SiteNode,
  type TextNode,
} from "../doc";
import { prepareImage } from "./compress";
import { addImage, addItem, duplicateNode, duplicateSection, moveNode, moveSection, removeNode, removeSection } from "./mutations";
import { useEditor } from "./SiteEditor";
import { Group, inputClass, Note, PanelTitle, Range, Segmented, Swatches, ToolButton } from "./ui";

const ROLE_LABEL: Record<TextNode["role"], string> = {
  eyebrow: "Chamada pequena",
  title: "Título",
  subtitle: "Subtítulo",
  body: "Texto",
  caption: "Legenda",
  price: "Preço",
};
const RATIO_LABEL: Record<(typeof RATIOS)[number], string> = { auto: "Original", "1:1": "Quadrada", "4:3": "4:3", "3:2": "3:2", "16:9": "Larga", "3:4": "Retrato" };
const RADIUS_LABEL: Record<(typeof RADII)[number], string> = { none: "Reto", sm: "Leve", md: "Tema", lg: "Arredondado", full: "Círculo" };
const SINGLE = new Set(["eyebrow", "title", "caption", "price"]);

const sizePx = (v: TextNode["size"]) => (typeof v === "number" ? v : TEXT_SIZES[v]);
const widthPct = (v: ImageNode["width"]) => (typeof v === "number" ? v : IMAGE_WIDTHS[v]);
const padPx = (v: Section["padding"]) => (typeof v === "number" ? v : PADDINGS[v]);

/** Edita o nó selecionado no rascunho. */
function editNode<T extends SiteNode>(id: string, fn: (n: T) => void) {
  return (d: SiteDoc) => {
    const n = findNode(d, id)?.node;
    if (n) fn(n as T);
  };
}

function NodeActions({ id, label }: { id: string; label: string }) {
  const { update, select } = useEditor();
  return (
    <Group label={`${label}: posição`}>
      <div className="flex flex-wrap gap-1.5">
        <ToolButton onClick={() => update((d) => moveNode(d, id, -1))}>↑ Subir</ToolButton>
        <ToolButton onClick={() => update((d) => moveNode(d, id, 1))}>↓ Descer</ToolButton>
        <ToolButton
          onClick={() => {
            let copy: string | null = null;
            update((d) => {
              copy = duplicateNode(d, id);
            });
            if (copy) select(copy);
          }}
        >
          Duplicar
        </ToolButton>
        <ToolButton
          tone="danger"
          onClick={() => {
            update((d) => removeNode(d, id));
            select(null);
          }}
        >
          Remover
        </ToolButton>
      </div>
    </Group>
  );
}

function TextInspector({ node }: { node: TextNode }) {
  const { update, doc } = useEditor();
  const set = (fn: (n: TextNode) => void, merge?: string) => update(editNode<TextNode>(node.id, fn), merge);
  const single = SINGLE.has(node.role);
  const presets = (Object.keys(TEXT_SIZES) as (keyof typeof TEXT_SIZES)[]).map((k) => ({ value: k, label: k.toUpperCase() }));
  return (
    <>
      <Group label={ROLE_LABEL[node.role]}>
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
          rows={single ? 2 : 5}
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
        <p className="mt-1 text-[0.6875rem] text-ink-500">Dica: dá para clicar e digitar direto no site.</p>
      </Group>
      <Group label="Tamanho">
        <Segmented label="Tamanho do texto" value={typeof node.size === "string" ? node.size : null} options={presets} onChange={(v) => set((n) => (n.size = v))} />
        <Range label="Tamanho livre" value={sizePx(node.size)} min={FREE.text[0]} max={FREE.text[1]} suffix="px" onChange={(v) => set((n) => (n.size = v), `size-${node.id}`)} />
      </Group>
      <Group label="Cor">
        <Swatches label="Cor do texto" value={node.color} colors={doc.theme.colors} onChange={(c) => set((n) => (n.color = c))} />
      </Group>
      <Group label="Estilo">
        <div className="flex flex-col gap-2">
          <Segmented label="Peso" value={node.weight} options={[{ value: "normal", label: "Normal" }, { value: "medium", label: "Médio" }, { value: "bold", label: "Negrito" }]} onChange={(v) => set((n) => (n.weight = v))} />
          <Segmented label="Alinhamento" value={node.align} options={[{ value: "start", label: "Esquerda" }, { value: "center", label: "Centro" }, { value: "end", label: "Direita" }]} onChange={(v) => set((n) => (n.align = v))} />
          <Segmented label="Fonte" value={node.font} options={[{ value: "heading", label: "Fonte de título" }, { value: "body", label: "Fonte de texto" }]} onChange={(v) => set((n) => (n.font = v))} />
        </div>
      </Group>
    </>
  );
}

function ImageInspector({ node }: { node: ImageNode }) {
  const { update, doc, site, patchSite, ai, imageBase, notify, setPanel, setPickTarget, reloadImages } = useEditor();
  const set = (fn: (n: ImageNode) => void, merge?: string) => update(editNode<ImageNode>(node.id, fn), merge);
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"upload" | "ai" | null>(null);
  const left = site.limits.ai_images_per_site - site.aiImages;

  const upload = async (f: File | undefined) => {
    if (!f) return;
    setBusy("upload");
    try {
      const blob = await prepareImage(f);
      const form = new FormData();
      form.append("file", blob, "imagem");
      const res = await fetch(`/api/sites/${site.id}/images`, { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Não foi possível enviar a imagem.");
      set((n) => {
        n.src = data.path;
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
    patchSite({ aiImages: site.aiImages + 1 });
    set((n) => {
      n.src = res.path;
      if (!n.alt) n.alt = cleanText(doc.business.name, MAX.alt);
    });
    void reloadImages();
    notify("Imagem gerada.");
  };

  return (
    <>
      <Group label="Imagem">
        {node.src ? (
          // eslint-disable-next-line @next/next/no-img-element -- prévia da imagem do usuário
          <img src={imageBase + node.src} alt="" className="mb-3 max-h-40 w-full object-contain" />
        ) : (
          <p className="mb-3 text-[0.75rem] text-ink-500">Sem imagem: no site publicado, este espaço não aparece.</p>
        )}
        <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => void upload(e.target.files?.[0])} />
        <div className="flex flex-wrap gap-1.5">
          <ToolButton tone="primary" disabled={!!busy} onClick={() => file.current?.click()}>
            {busy === "upload" ? "Enviando…" : "Trocar imagem"}
          </ToolButton>
          <ToolButton
            disabled={!!busy}
            onClick={() => {
              setPickTarget(node.id);
              setPanel("images");
            }}
          >
            Biblioteca
          </ToolButton>
          {node.src && (
            <ToolButton tone="danger" disabled={!!busy} onClick={() => set((n) => (n.src = null))}>
              Tirar
            </ToolButton>
          )}
        </div>
        <p className="mt-2 text-[0.6875rem] text-ink-500">JPG, PNG ou WebP. A foto é reduzida e os dados de localização são removidos antes do envio.</p>
      </Group>
      {ai.images && (
        <Group label="Gerar com IA">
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
            <span className="text-[0.6875rem] text-ink-500">
              {left > 0 ? `${left} de ${site.limits.ai_images_per_site} imagens restantes neste site` : "Limite de imagens de IA deste site atingido"}
            </span>
            <ToolButton disabled={!!busy || left <= 0 || node.prompt.trim().length < 8} onClick={() => void generate()}>
              {busy === "ai" ? "Gerando… (até 1 min)" : "Gerar"}
            </ToolButton>
          </div>
        </Group>
      )}
      <Group label="Descrição (acessibilidade)">
        <input aria-label="Texto alternativo" value={node.alt} maxLength={MAX.alt} onChange={(e) => set((n) => (n.alt = e.target.value.slice(0, MAX.alt)), `alt-${node.id}`)} className={inputClass} placeholder="O que aparece na foto" />
      </Group>
      <Group label="Tamanho e formato">
        <Segmented
          label="Largura"
          value={typeof node.width === "string" ? node.width : null}
          options={[{ value: "sm", label: "P" }, { value: "md", label: "M" }, { value: "lg", label: "G" }, { value: "full", label: "Inteira" }]}
          onChange={(v) => set((n) => (n.width = v))}
        />
        <Range label="Largura livre" value={widthPct(node.width)} min={FREE.image[0]} max={FREE.image[1]} suffix="%" onChange={(v) => set((n) => (n.width = v), `width-${node.id}`)} />
        <div className="mt-3 flex flex-col gap-2">
          <Segmented label="Proporção" value={node.ratio} options={RATIOS.map((r) => ({ value: r, label: RATIO_LABEL[r] }))} onChange={(v) => set((n) => (n.ratio = v))} />
          <Segmented label="Cantos" value={node.radius} options={RADII.map((r) => ({ value: r, label: RADIUS_LABEL[r] }))} onChange={(v) => set((n) => (n.radius = v))} />
          <Segmented label="Encaixe" value={node.fit} options={[{ value: "cover", label: "Preencher" }, { value: "contain", label: "Mostrar inteira" }]} onChange={(v) => set((n) => (n.fit = v))} />
        </div>
      </Group>
    </>
  );
}

function ButtonInspector({ node }: { node: ButtonNode }) {
  const { update, doc } = useEditor();
  const set = (fn: (n: ButtonNode) => void, merge?: string) => update(editNode<ButtonNode>(node.id, fn), merge);
  const [url, setUrl] = useState(node.action === "link" ? node.target : "");
  return (
    <>
      <Group label="Botão">
        <input aria-label="Texto do botão" value={node.label} maxLength={MAX.label} onChange={(e) => set((n) => (n.label = e.target.value.slice(0, MAX.label)), `label-${node.id}`)} className={inputClass} />
      </Group>
      <Group label="Ao clicar">
        <Segmented
          label="Ação do botão"
          value={node.action}
          options={[
            { value: "whatsapp", label: "WhatsApp" },
            { value: "phone", label: "Ligar" },
            { value: "email", label: "E-mail" },
            { value: "link", label: "Link" },
            { value: "section", label: "Ir para seção" },
          ]}
          onChange={(v) =>
            set((n) => {
              n.action = v;
              n.target = "";
            })
          }
        />
        {node.action === "link" && (
          <div className="mt-2">
            <input
              aria-label="Endereço do link"
              value={url}
              placeholder="https://"
              onChange={(e) => setUrl(e.target.value)}
              onBlur={() => set((n) => (n.target = safeUrl(url) ?? ""))}
              className={inputClass}
            />
            {url && !safeUrl(url) && <p className="mt-1 text-[0.6875rem] text-danger">Use um endereço http(s) válido.</p>}
          </div>
        )}
        {node.action === "section" && (
          <div className="mt-2">
            <Select
              label="Seção de destino"
              value={node.target}
              placeholder="Escolha a seção"
              options={doc.sections.map((s, i) => ({ value: s.id, label: `${i + 1}. ${SECTION_LABELS[s.type]}` }))}
              onChange={(v) => set((n) => (n.target = v))}
            />
          </div>
        )}
        {["whatsapp", "phone", "email"].includes(node.action) && (
          <p className="mt-2 text-[0.6875rem] text-ink-500">Usa o contato informado em Dados do estabelecimento.</p>
        )}
      </Group>
      <Group label="Aparência">
        <div className="flex flex-col gap-2">
          <Segmented label="Estilo" value={node.variant} options={[{ value: "solid", label: "Preenchido" }, { value: "outline", label: "Contorno" }]} onChange={(v) => set((n) => (n.variant = v))} />
          <Segmented label="Tamanho do botão" value={node.size} options={[{ value: "sm", label: "P" }, { value: "md", label: "M" }, { value: "lg", label: "G" }]} onChange={(v) => set((n) => (n.size = v))} />
          <Swatches label="Cor do botão" value={node.color} colors={doc.theme.colors} onChange={(c) => set((n) => (n.color = c))} />
        </div>
      </Group>
    </>
  );
}

function GroupInspector({ node }: { node: GroupNode }) {
  const { select } = useEditor();
  return (
    <Group label="Conteúdo do item">
      <div className="flex flex-col gap-1">
        {node.children.map((c) => (
          <button key={c.id} type="button" onClick={() => select(c.id)} className="truncate border border-ink-700 px-2 py-1.5 text-left text-[0.75rem] text-ink-200 hover:border-ink-500">
            {c.kind === "text" ? `${ROLE_LABEL[c.role]}: ${c.text || "(vazio)"}` : c.kind === "image" ? "Imagem" : `Botão: ${c.label}`}
          </button>
        ))}
      </div>
    </Group>
  );
}

function SectionInspector({ section }: { section: Section }) {
  const { update, doc, select } = useEditor();
  const set = (fn: (s: Section) => void, merge?: string) =>
    update((d) => {
      const s = d.sections.find((x) => x.id === section.id);
      if (s) fn(s);
    }, merge);
  const hasGroups = section.nodes.some((n) => n.kind === "group");
  const hasImages = section.nodes.some((n) => n.kind === "image");
  const presets = [
    { value: "sm" as const, label: "Pequeno" },
    { value: "md" as const, label: "Médio" },
    { value: "lg" as const, label: "Grande" },
  ];
  return (
    <>
      <Group label="Fundo">
        <Swatches label="Cor de fundo" value={section.bg} colors={doc.theme.colors} onChange={(c) => set((s) => (s.bg = c))} />
      </Group>
      <Group label="Espaçamento">
        <Segmented label="Espaçamento" value={typeof section.padding === "string" ? section.padding : null} options={presets} onChange={(v) => set((s) => (s.padding = v))} />
        <Range label="Espaçamento livre" value={padPx(section.padding)} min={FREE.padding[0]} max={FREE.padding[1]} suffix="px" onChange={(v) => set((s) => (s.padding = v), `pad-${section.id}`)} />
      </Group>
      {(section.type === "hero" || section.type === "about") && hasImages && (
        <Group label="Layout">
          <Segmented label="Posição da imagem" value={section.variant} options={[{ value: "a", label: "Imagem à direita" }, { value: "b", label: "Imagem à esquerda" }]} onChange={(v) => set((s) => (s.variant = v))} />
        </Group>
      )}
      <Group label="Seção">
        <div className="flex flex-wrap gap-1.5">
          {hasGroups && (
            <ToolButton
              onClick={() => {
                let id: string | null = null;
                update((d) => (id = addItem(d, section.id)));
                if (id) select(id);
              }}
            >
              + Item
            </ToolButton>
          )}
          {section.type === "gallery" && (
            <ToolButton
              onClick={() => {
                let id: string | null = null;
                update((d) => (id = addImage(d, section.id)));
                if (id) select(id);
              }}
            >
              + Imagem
            </ToolButton>
          )}
          <ToolButton onClick={() => update((d) => moveSection(d, section.id, -1))}>↑ Subir</ToolButton>
          <ToolButton onClick={() => update((d) => moveSection(d, section.id, 1))}>↓ Descer</ToolButton>
          <ToolButton onClick={() => set((s) => (s.hidden = !s.hidden))}>{section.hidden ? "Mostrar no site" : "Ocultar"}</ToolButton>
          <ToolButton
            onClick={() => {
              let id: string | null = null;
              update((d) => (id = duplicateSection(d, section.id)));
              if (id) select(id, true);
            }}
          >
            Duplicar
          </ToolButton>
          <ToolButton
            tone="danger"
            onClick={() => {
              if (!window.confirm("Remover esta seção?")) return;
              update((d) => removeSection(d, section.id));
              select(null);
            }}
          >
            Remover
          </ToolButton>
        </div>
        {section.hidden && <p className="mt-2 text-[0.6875rem] text-ink-500">Seção oculta: aparece apagada aqui e não vai para o site publicado.</p>}
      </Group>
    </>
  );
}

export function Inspector() {
  const { doc, selectedId, select } = useEditor();
  const section = doc.sections.find((s) => s.id === selectedId);
  if (section) {
    return (
      <div>
        <PanelTitle hint="Clique em um texto, imagem ou botão para editar.">Seção · {SECTION_LABELS[section.type]}</PanelTitle>
        <SectionInspector section={section} />
      </div>
    );
  }
  const found = selectedId ? findNode(doc, selectedId) : null;
  if (!found) return <PanelTitle hint="Clique em qualquer parte do site para editar.">Nada selecionado</PanelTitle>;
  const { node, group } = found;
  const label = node.kind === "text" ? ROLE_LABEL[node.role] : node.kind === "image" ? "Imagem" : node.kind === "button" ? "Botão" : "Item";
  return (
    <div>
      <PanelTitle>
        <span className="flex flex-wrap items-center gap-1">
          <button type="button" className="hover:text-signal" onClick={() => select(found.section.id)}>
            {SECTION_LABELS[found.section.type]}
          </button>
          {group && (
            <>
              <span className="text-ink-500">/</span>
              <button type="button" className="hover:text-signal" onClick={() => select(group.id)}>
                Item
              </button>
            </>
          )}
          <span className="text-ink-500">/</span>
          <span className="text-signal">{label}</span>
        </span>
      </PanelTitle>
      {node.kind === "text" && <TextInspector key={node.id} node={node} />}
      {node.kind === "image" && <ImageInspector key={node.id} node={node} />}
      {node.kind === "button" && <ButtonInspector key={node.id} node={node} />}
      {node.kind === "group" && <GroupInspector node={node} />}
      <NodeActions id={node.id} label={label} />
    </div>
  );
}
