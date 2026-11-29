/**
 * Briefing de um site novo: só dados públicos da empresa (nada de quem pesquisou).
 * Tudo que volta do armazenamento do navegador passa por `toBrief`, com limite de tamanho.
 */
export interface SiteBrief {
  empresa: string;
  tipo: string | null;
  endereco: string | null;
  telefone: string | null;
  site: string | null;
}

const FIELDS = { empresa: 120, tipo: 60, endereco: 200, telefone: 30, site: 200 } as const;

const clean = (value: unknown, max: number) => {
  const s = typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  return s && s.length <= max ? s : null;
};

export function briefFromLead(lead: { name: string; category: string | null; address: string; phones: string[]; websites: string[] }): SiteBrief {
  const cut = (v: string | null | undefined, max: number) => (v ? v.slice(0, max) : null);
  return {
    empresa: lead.name.slice(0, FIELDS.empresa),
    tipo: cut(lead.category, FIELDS.tipo),
    endereco: cut(lead.address, FIELDS.endereco),
    telefone: cut(lead.phones[0], FIELDS.telefone),
    site: cut(lead.websites[0], FIELDS.site),
  };
}

export function toBrief(value: unknown): SiteBrief | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const empresa = clean(v.empresa, FIELDS.empresa);
  if (!empresa) return null;
  return {
    empresa,
    tipo: clean(v.tipo, FIELDS.tipo),
    endereco: clean(v.endereco, FIELDS.endereco),
    telefone: clean(v.telefone, FIELDS.telefone),
    site: clean(v.site, FIELDS.site),
  };
}
