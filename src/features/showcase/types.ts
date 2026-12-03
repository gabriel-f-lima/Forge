/** Vitrine pública: tipos compartilhados (servidor e navegador). */

export const SHOWCASE_SLUG = /^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])$/;
export const showcasePath = (slug: string) => `/vitrine/${slug}`;

export interface ShowcaseSite {
  id: string;
  name: string;
  niche: string | null;
  slug: string;
  published_at: string | null;
}

export interface ShowcaseConfig {
  enabled: boolean;
  slug: string | null;
  name: string | null;
  bio: string | null;
  city: string | null;
  whatsapp: string | null;
  hidden: string[];
  sites: ShowcaseSite[];
}

/** Sugestão de endereço a partir do nome ("Ana Paula" → "ana-paula"). */
export function suggestSlug(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32)
    .replace(/-+$/g, "");
}

/** "5519998765432" → "(19) 99876-5432" */
export function formatPhone(digits: string | null): string {
  const d = (digits ?? "").replace(/^55/, "");
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return d;
}
