/** Programa de afiliados: regras compartilhadas (navegador e servidor). O banco valida de novo. */

/** Versão dos termos (igual a affiliate_terms_version() no banco). */
export const AFFILIATE_TERMS_VERSION = "2026-11-29";

export const REF_COOKIE = "forge_ref";
export const REF_COOKIE_DAYS = 30;

export const TIERS = [
  { min: 0, rate: 30 },
  { min: 3, rate: 40 },
  { min: 10, rate: 50 },
] as const;

export const PIX_TYPES = [
  { id: "cpf", label: "CPF", placeholder: "000.000.000-00" },
  { id: "phone", label: "Telefone", placeholder: "(19) 99999-0000" },
  { id: "email", label: "E-mail", placeholder: "voce@exemplo.com" },
  { id: "random", label: "Chave aleatória", placeholder: "123e4567-e89b-42d3-a456-426614174000" },
] as const;
export type PixType = (typeof PIX_TYPES)[number]["id"];

export const SOCIAL_NETWORKS = [
  { id: "instagram", label: "Instagram", host: /^(www\.)?instagram\.com$/, example: "https://instagram.com/seuperfil" },
  { id: "tiktok", label: "TikTok", host: /^(www\.|vm\.)?tiktok\.com$/, example: "https://www.tiktok.com/@seuperfil" },
  { id: "youtube", label: "YouTube", host: /^(www\.|m\.)?(youtube\.com|youtu\.be)$/, example: "https://youtube.com/@seucanal" },
  { id: "facebook", label: "Facebook", host: /^(www\.|m\.)?(facebook\.com|fb\.com)$/, example: "https://facebook.com/seuperfil" },
  { id: "x", label: "X (Twitter)", host: /^(www\.)?(x\.com|twitter\.com)$/, example: "https://x.com/seuperfil" },
  { id: "kwai", label: "Kwai", host: /^(www\.)?(kwai\.com|kw\.ai)$/, example: "https://kwai.com/@seuperfil" },
  { id: "linkedin", label: "LinkedIn", host: /^(www\.|br\.)?linkedin\.com$/, example: "https://linkedin.com/in/seuperfil" },
  { id: "outra", label: "Outra", host: /\./, example: "https://seusite.com.br" },
] as const;
export type SocialNetwork = (typeof SOCIAL_NETWORKS)[number]["id"];

export const RESERVED_CODES = ["dono", "admin", "forge", "api", "www", "suporte", "contato", "oficial", "afiliados", "planos"];

// ── validação e normalização ─────────────────────────────────────────────

const digits = (v: string) => v.replace(/\D/g, "");

export function validCpf(value: string): boolean {
  const d = digits(value);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const check = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return check(9) === Number(d[9]) && check(10) === Number(d[10]);
}

/** Telefone brasileiro com DDD → "55DDDNÚMERO", ou null. */
export function normalizePhone(value: string): string | null {
  const d = digits(value);
  if (d.length === 10 || d.length === 11) return `55${d}`;
  if ((d.length === 12 || d.length === 13) && d.startsWith("55")) return d;
  return null;
}

export const validEmail = (v: string) => v.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);

/** Chave PIX no formato que o banco guarda, ou null se inválida. */
export function normalizePix(type: PixType, value: string): string | null {
  const v = value.trim();
  if (type === "cpf") return validCpf(v) ? digits(v) : null;
  if (type === "phone") {
    const p = normalizePhone(v);
    return p ? `+${p}` : null;
  }
  if (type === "email") return validEmail(v.toLowerCase()) && v.length <= 77 ? v.toLowerCase() : null;
  const r = v.toLowerCase();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(r) ? r : null;
}

/** Link do perfil (https, no domínio da rede escolhida), ou null. */
export function normalizeSocial(network: SocialNetwork, value: string): string | null {
  const raw = value.trim();
  if (!raw || raw.length > 300) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw.replace(/^http:/i, "https:") : `https://${raw}`);
    const rule = SOCIAL_NETWORKS.find((s) => s.id === network);
    if (url.protocol !== "https:" || !rule || !rule.host.test(url.hostname) || (url.pathname.length < 2 && network !== "outra")) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function normalizeCode(value: string): string | null {
  const c = value.trim().toLowerCase();
  return /^[a-z0-9][a-z0-9-]{1,22}[a-z0-9]$/.test(c) && !c.includes("--") && !RESERVED_CODES.includes(c) ? c : null;
}

export const validFullName = (v: string) => {
  const n = v.trim().replace(/\s+/g, " ");
  return n.length >= 5 && n.length <= 120 && n.split(" ").length >= 2;
};

export function rateFor(active: number): number {
  return [...TIERS].reverse().find((t) => active >= t.min)!.rate;
}

/** "5519999990000" → "(19) 99999-0000". */
export const formatPhone = (p: string) => {
  const d = p.replace(/^55/, "");
  return d.length >= 10 ? `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}` : p;
};

export const brl = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
