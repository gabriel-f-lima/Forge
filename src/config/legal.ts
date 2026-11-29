/**
 * Dados do responsável pela FORGE nos documentos legais.
 * Campos `null` não aparecem nas páginas: preencha quando estiverem disponíveis
 * (ex.: `document: "00.000.000/0001-00"`).
 */
export const legal: {
  company: string;
  document: string | null;
  address: string | null;
  dpo: string | null;
  contactEmail: string;
  privacyEmail: string;
  updatedAt: string;
} = {
  company: "Núcleo",
  document: null,
  address: "Piracicaba, SP",
  dpo: null,
  contactEmail: "contato@forgebuild.com.br",
  privacyEmail: "privacidade@forgebuild.com.br",
  updatedAt: "29 de novembro de 2026",
};

export const legalRoutes = {
  privacy: "/privacidade",
  terms: "/termos",
  purchases: "/compras",
  affiliates: "/afiliados/termos",
} as const;
