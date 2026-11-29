import { MAX, uid, type GroupNode, type LeafNode, type Section, type SiteDoc, type SiteNode } from "../doc";

/** Operações puras sobre o documento (recebem um rascunho já clonado). */

const reId = <T extends SiteNode | Section>(item: T): T => {
  const copy = structuredClone(item) as T & { nodes?: SiteNode[]; children?: LeafNode[] };
  copy.id = uid();
  if (copy.nodes) copy.nodes = copy.nodes.map(reId);
  if (copy.children) copy.children = copy.children.map(reId);
  return copy;
};

const move = <T>(list: T[], index: number, delta: number) => {
  const to = index + delta;
  if (index < 0 || to < 0 || to >= list.length) return;
  [list[index], list[to]] = [list[to], list[index]];
};

export function sectionIndex(doc: SiteDoc, id: string) {
  return doc.sections.findIndex((s) => s.id === id);
}

export function moveSection(doc: SiteDoc, id: string, delta: number) {
  move(doc.sections, sectionIndex(doc, id), delta);
}

export function duplicateSection(doc: SiteDoc, id: string): string | null {
  const i = sectionIndex(doc, id);
  if (i < 0 || doc.sections.length >= MAX.sections) return null;
  const copy = reId(doc.sections[i]);
  doc.sections.splice(i + 1, 0, copy);
  return copy.id;
}

export function removeSection(doc: SiteDoc, id: string) {
  doc.sections = doc.sections.filter((s) => s.id !== id);
}

/** Insere depois da seção indicada (ou antes do rodapé, se não houver). */
export function insertSection(doc: SiteDoc, section: Section, afterId: string | null) {
  if (doc.sections.length >= MAX.sections) return false;
  const after = afterId ? sectionIndex(doc, afterId) : -1;
  const footer = doc.sections.findIndex((s) => s.type === "footer");
  const at = after >= 0 ? after + 1 : footer >= 0 ? footer : doc.sections.length;
  doc.sections.splice(at, 0, section);
  return true;
}

/** Lista onde o nó está (nós da seção ou filhos do grupo) e a posição dele. */
function locate(doc: SiteDoc, id: string): { list: SiteNode[]; index: number; section: Section } | null {
  for (const section of doc.sections) {
    const i = section.nodes.findIndex((n) => n.id === id);
    if (i >= 0) return { list: section.nodes, index: i, section };
    for (const n of section.nodes) {
      if (n.kind !== "group") continue;
      const j = n.children.findIndex((c) => c.id === id);
      if (j >= 0) return { list: n.children, index: j, section };
    }
  }
  return null;
}

export function moveNode(doc: SiteDoc, id: string, delta: number) {
  const at = locate(doc, id);
  if (at) move(at.list, at.index, delta);
}

export function duplicateNode(doc: SiteDoc, id: string): string | null {
  const at = locate(doc, id);
  if (!at) return null;
  const isChild = !at.section.nodes.includes(at.list[at.index]);
  const limit = isChild ? MAX.children : at.list[at.index].kind === "group" ? MAX.groups : MAX.nodes;
  if (at.list.length >= limit || at.section.nodes.length >= MAX.nodes) return null;
  const copy = reId(at.list[at.index]);
  at.list.splice(at.index + 1, 0, copy);
  return copy.id;
}

export function removeNode(doc: SiteDoc, id: string) {
  const at = locate(doc, id);
  if (at) at.list.splice(at.index, 1);
}

/** Novo item (cópia vazia do último) em seções de cards/lista. */
export function addItem(doc: SiteDoc, sectionId: string): string | null {
  const section = doc.sections.find((s) => s.id === sectionId);
  const groups = section?.nodes.filter((n): n is GroupNode => n.kind === "group") ?? [];
  if (!section || !groups.length || groups.length >= MAX.groups) return null;
  const copy = reId(groups[groups.length - 1]);
  copy.children.forEach((c) => {
    if (c.kind === "text") c.draft = true;
    if (c.kind === "image") c.src = null;
  });
  section.nodes.push(copy);
  return copy.id;
}

/** Nova imagem na galeria (cópia vazia da última). */
export function addImage(doc: SiteDoc, sectionId: string): string | null {
  const section = doc.sections.find((s) => s.id === sectionId);
  const images = section?.nodes.filter((n) => n.kind === "image") ?? [];
  if (!section || !images.length || images.length >= MAX.groups) return null;
  const copy = reId(images[images.length - 1]);
  if (copy.kind === "image") copy.src = null;
  section.nodes.push(copy);
  return copy.id;
}

/** Endereço público sugerido a partir do nome. */
export function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
}
