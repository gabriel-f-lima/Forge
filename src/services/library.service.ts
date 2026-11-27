import { libraryDocs } from "@/content/library";
import { validateLibrary } from "@/domain/library/validate";
import type { LibraryDoc, LibraryIndexEntry } from "@/types/library";

/**
 * Acesso ao acervo da Biblioteca. Hoje lê módulos locais; a mesma interface
 * pode ler de um CMS ou banco sem mudar páginas e componentes.
 */

let validated: LibraryDoc[] | null = null;

function load(): LibraryDoc[] {
  if (validated) return validated;
  const errors = validateLibrary(libraryDocs);
  if (errors.length) {
    throw new Error(`Biblioteca com conteúdo inválido:\n- ${errors.join("\n- ")}`);
  }
  validated = libraryDocs.map((d) => ({
    ...d,
    hasPlayground: d.sections.some((s) => s.blocks.some((b) => b.type === "playground")) || d.hasPlayground,
    hasVideo: !!d.video || d.hasVideo,
  }));
  return validated;
}

function toEntry(d: LibraryDoc): LibraryIndexEntry {
  const { learn: _l, prerequisites: _p, video: _v, sections: _s, mistakes: _m, bestPractices: _b, checklist: _c, next: _n, resources: _r, ...meta } = d;
  return meta;
}

export async function getLibraryIndex(): Promise<LibraryIndexEntry[]> {
  return load().map(toEntry);
}

export async function getLibraryDoc(slug: string): Promise<LibraryDoc | null> {
  return load().find((d) => d.slug === slug) ?? null;
}

export async function getLibrarySlugs(): Promise<string[]> {
  return load().map((d) => d.slug);
}

export async function getLibraryEntries(slugs: string[]): Promise<LibraryIndexEntry[]> {
  const all = load();
  return slugs.map((s) => all.find((d) => d.slug === s)).filter((d): d is LibraryDoc => !!d).map(toEntry);
}

/** Conteúdos relacionados: objetivos e tecnologias em comum, publicados primeiro. */
export async function getRelatedDocs(doc: LibraryDoc, limit = 3): Promise<LibraryIndexEntry[]> {
  const exclude = new Set([doc.slug, ...doc.next.map((n) => n.slug).filter(Boolean)]);
  return load()
    .filter((d) => !exclude.has(d.slug))
    .map((d) => ({
      d,
      score:
        d.objectives.filter((o) => doc.objectives.includes(o)).length * 2 +
        d.technologies.filter((t) => doc.technologies.includes(t)).length +
        (d.category === doc.category ? 2 : 0) +
        (d.status === "publicado" ? 3 : 0),
    }))
    .sort((a, b) => b.score - a.score || b.d.popularity - a.d.popularity)
    .slice(0, limit)
    .map(({ d }) => toEntry(d));
}

export async function getLibraryStats() {
  const docs = load();
  return {
    total: docs.length,
    published: docs.filter((d) => d.status === "publicado").length,
    playgrounds: docs.filter((d) => d.hasPlayground).length,
  };
}
