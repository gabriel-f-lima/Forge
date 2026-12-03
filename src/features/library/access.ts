import { checkAreaAccess, type Session } from "@/auth";
import { getArea } from "@/config/areas";
import { recommendedKnowledge } from "@/features/plans/knowledge";

/**
 * Quem lê o quê na Biblioteca. Os guias do "Conhecimento recomendado" (página de
 * Planos) são abertos para todos; o resto é dos planos Explorer, Builder e Forge.
 * Para quem não assina, o servidor envia só a prévia: o conteúdo nem sai do servidor.
 */
export const OPEN_DOCS: ReadonlySet<string> = new Set(recommendedKnowledge.flatMap((k) => [...k.guides]));

export const hasLibraryAccess = (session: Session | null) => checkAreaAccess(getArea("biblioteca"), session).allowed;

export const canReadDoc = (slug: string, session: Session | null) => OPEN_DOCS.has(slug) || hasLibraryAccess(session);

export type DocBadge = "aberto" | "assinantes";

/** Etiquetas do catálogo para quem não assina (assinante não vê etiqueta). */
export function docBadges(slugs: string[], session: Session | null): Record<string, DocBadge> {
  if (hasLibraryAccess(session)) return {};
  return Object.fromEntries(slugs.map((s) => [s, OPEN_DOCS.has(s) ? "aberto" : "assinantes"]));
}
