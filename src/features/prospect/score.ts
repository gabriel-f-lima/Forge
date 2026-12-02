/**
 * Pontuação de cada empresa encontrada, calculada no navegador (não guarda nada):
 * quanto maior, melhor a chance de vender um site. Sempre com o motivo escrito.
 */

export const digits = (phone: string) => phone.replace(/\D/g, "");

/** Celular brasileiro (+55 DDD 9XXXX-XXXX): oferece WhatsApp. */
export const whatsapp = (phone: string) => {
  const d = digits(phone);
  return d.length === 13 && d.startsWith("55") && d[4] === "9" ? d : null;
};

export const km = (m: number) =>
  m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km`;

export type Chance = "alta" | "media" | "baixa";

export interface LeadScore {
  score: number;
  chance: Chance;
  label: string;
  reasons: string[];
}

export const CHANCE_LABEL: Record<Chance, string> = { alta: "Boa chance", media: "Chance média", baixa: "Chance baixa" };

export function scoreLead(lead: { phones: string[]; websites: string[]; distance: number }, radius: number): LeadScore {
  const reasons: string[] = [];
  let score = 0;
  if (lead.websites.length === 0) {
    score += 45;
    reasons.push("sem site");
  } else reasons.push("já tem site");
  if (lead.phones.some((p) => whatsapp(p))) {
    score += 30;
    reasons.push("tem WhatsApp");
  } else if (lead.phones.length) {
    score += 15;
    reasons.push("só telefone fixo");
  } else reasons.push("sem telefone");
  const r = Math.max(radius, 1);
  score += lead.distance <= 1000 ? 25 : lead.distance <= r / 3 ? 15 : lead.distance <= (r * 2) / 3 ? 8 : 3;
  reasons.push(`a ${km(lead.distance)}`);
  const chance: Chance = score >= 70 ? "alta" : score >= 40 ? "media" : "baixa";
  return { score, chance, label: CHANCE_LABEL[chance], reasons };
}
