/**
 * Briefing de um site novo, vindo da prospecção pela URL de /projetos.
 * Só dados públicos da empresa (nada de quem pesquisou), sempre com limite
 * de tamanho na leitura: a URL pode ser montada por qualquer um.
 */
export interface SiteBrief {
  empresa: string;
  tipo: string | null;
  endereco: string | null;
  telefone: string | null;
  site: string | null;
}

const FIELDS = { empresa: 120, tipo: 60, endereco: 200, telefone: 30, site: 200 } as const;

export function briefHref(base: string, lead: { name: string; category: string | null; address: string; phones: string[]; websites: string[] }) {
  const values: Record<keyof SiteBrief, string | undefined> = {
    empresa: lead.name,
    tipo: lead.category ?? undefined,
    endereco: lead.address,
    telefone: lead.phones[0],
    site: lead.websites[0],
  };
  const query = new URLSearchParams({ novo: "site" });
  for (const [k, v] of Object.entries(values)) if (v) query.set(k, v.slice(0, FIELDS[k as keyof SiteBrief]));
  return `${base}?${query}`;
}

const read = (params: Record<string, string | string[] | undefined>, key: keyof SiteBrief) => {
  const v = params[key];
  const s = typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
  return s && s.length <= FIELDS[key] ? s : null;
};

export function parseBrief(params: Record<string, string | string[] | undefined>): SiteBrief | null {
  if (params.novo !== "site") return null;
  const empresa = read(params, "empresa");
  if (!empresa) return null;
  return {
    empresa,
    tipo: read(params, "tipo"),
    endereco: read(params, "endereco"),
    telefone: read(params, "telefone"),
    site: read(params, "site"),
  };
}
