/**
 * Cobranças: funções puras (servidor, tela e testes). Valores sempre em centavos.
 */

/** "1.200,50", "1200.50", "R$ 49,9", "49" → centavos; null se não for um valor. */
export function parseBrl(text: string): number | null {
  let t = text.replace(/R\$|\s/g, "");
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+([.,]\d{1,2})?$/.test(t)) return null;
  // com vírgula: ponto é milhar; só ponto com 3 casas depois (1.200) também é milhar
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  const cents = Math.round(Number(t) * 100);
  return Number.isFinite(cents) ? cents : null;
}

/** O Asaas não aceita cobrança abaixo de R$ 5,00. */
export const MIN_CENTS = 500;
export const MAX_CENTS = 100_000_000;

export const brl = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 }).replace(/ /g, " ");

/** "R$ 1,2 mil" para eixos e números grandes em pouco espaço. */
export function brlShort(cents: number): string {
  const v = cents / 100;
  if (v >= 1_000_000) return `R$ ${(v / 1_000_000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi`;
  if (v >= 1_000) return `R$ ${(v / 1_000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`;
  return `R$ ${v.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}`;
}

/** "2026-12-15" → "15/12/2026" (sem fuso: a data já é do calendário). */
export function dateBr(iso: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? "");
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
/** "2026-12" → "dez" (ou "dez 26" com ano). */
export function monthLabel(ym: string, withYear = false): string {
  const [y, m] = ym.split("-").map(Number);
  const name = MONTHS[(m || 1) - 1] ?? "";
  return withYear ? `${name} ${String(y).slice(2)}` : name;
}

/** Hoje em São Paulo (AAAA-MM-DD). */
export const todaySp = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(now);

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Vencimento válido: de hoje até 1 ano. */
export function validDueDate(iso: string, today = todaySp()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || Number.isNaN(Date.parse(`${iso}T12:00:00Z`))) return false;
  return iso >= today && iso <= addDays(today, 366);
}

export type Tone = "ok" | "wait" | "late" | "off";
/** Situação do Asaas → texto e cor. */
export function statusInfo(status: string, kind: "payment" | "subscription"): { label: string; tone: Tone } {
  if (kind === "subscription") {
    if (status === "ACTIVE") return { label: "Ativa", tone: "ok" };
    if (status === "EXPIRED") return { label: "Encerrada", tone: "off" };
    return { label: "Cancelada", tone: "off" };
  }
  switch (status) {
    case "RECEIVED":
    case "RECEIVED_IN_CASH":
      return { label: "Recebida", tone: "ok" };
    case "CONFIRMED":
      return { label: "Confirmada", tone: "ok" };
    case "PENDING":
      return { label: "Aguardando", tone: "wait" };
    case "AWAITING_RISK_ANALYSIS":
      return { label: "Em análise", tone: "wait" };
    case "OVERDUE":
      return { label: "Vencida", tone: "late" };
    case "REFUNDED":
    case "REFUND_REQUESTED":
    case "REFUND_IN_PROGRESS":
      return { label: "Estornada", tone: "off" };
    case "CHARGEBACK_REQUESTED":
    case "CHARGEBACK_DISPUTE":
    case "AWAITING_CHARGEBACK_REVERSAL":
      return { label: "Contestada", tone: "late" };
    case "DELETED":
      return { label: "Cancelada", tone: "off" };
    default:
      return { label: "Em andamento", tone: "wait" };
  }
}

/** Dá para cancelar? Só o que ainda não foi pago (o Asaas recusa apagar cobrança paga). */
export const cancellable = (status: string, kind: "payment" | "subscription") =>
  kind === "subscription" ? status === "ACTIVE" : status === "PENDING" || status === "OVERDUE";

export const billingLabel = (t: string) =>
  t === "PIX" ? "Pix" : t === "CREDIT_CARD" ? "Cartão" : t === "BOLETO" ? "Boleto" : t === "MANUAL" ? "Fora do Asaas" : "Pix, cartão ou boleto";

/** Mensagem pronta para mandar no WhatsApp do cliente, com o link de pagamento. */
export function whatsappMessage(input: {
  name: string | null;
  description: string | null;
  cents: number;
  dueDate: string | null;
  url: string;
  monthly: boolean;
  billingType: string;
}): string {
  const first = (input.name ?? "").trim().split(/\s+/)[0];
  const what = input.description?.trim() || (input.monthly ? "assinatura mensal" : "pagamento");
  const hello = first ? `Olá, ${first}!` : "Olá!";
  const due = input.dueDate ? dateBr(input.dueDate) : "";
  const lead = input.monthly
    ? `Segue o link da assinatura de ${what} (${brl(input.cents)} por mês${due ? `, 1º vencimento ${due}` : ""}).`
    : `Segue o link para pagamento de ${what} (${brl(input.cents)}${due ? `, vencimento ${due}` : ""}).`;
  const how = input.billingType === "PIX" ? "Pagamento por Pix" : input.billingType === "CREDIT_CARD" ? "Pagamento no cartão" : "Pagamento";
  return `${hello} ${lead} ${how}:\n${input.url}`;
}

/** wa.me com DDI 55; null sem celular válido. */
export function whatsappUrl(phone: string | null, text: string): string | null {
  const d = (phone ?? "").replace(/\D/g, "");
  if (d.length !== 10 && d.length !== 11) return null;
  return `https://wa.me/55${d}?text=${encodeURIComponent(text)}`;
}

/** Final da chave para a pessoa reconhecer (nunca a chave). */
export const keyHint = (key: string) => key.slice(-4);

/** Lembrete de cobrança atrasada (ou perto de vencer) para o WhatsApp. */
export function reminderMessage(input: { name: string | null; description: string | null; cents: number; dueDate: string; url: string; late: boolean }): string {
  const first = (input.name ?? "").trim().split(/\s+/)[0];
  const hello = first ? `Olá, ${first}!` : "Olá!";
  const what = input.description?.trim() || "pagamento";
  const when = input.late ? `que venceu em ${dateBr(input.dueDate)}` : `que vence em ${dateBr(input.dueDate)}`;
  return `${hello} Passando para lembrar do pagamento de ${what} (${brl(input.cents)}), ${when}. O link continua valendo:\n${input.url}`;
}

/** Dias entre hoje e a data (negativo = já passou), no calendário. */
export function daysUntil(iso: string, today = todaySp()): number {
  return Math.round((Date.parse(`${iso}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86_400_000);
}

/** "vence hoje", "vence amanhã", "em 5 dias", "venceu há 3 dias". */
export function dueLabel(iso: string, today = todaySp()): string {
  const d = daysUntil(iso, today);
  if (d === 0) return "vence hoje";
  if (d === 1) return "vence amanhã";
  if (d > 1) return `vence em ${d} dias`;
  if (d === -1) return "venceu ontem";
  return `venceu há ${-d} dias`;
}

/** Variação percentual entre dois valores (null se não dá para comparar). */
export function delta(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/** Iniciais para o avatar (até 2 letras). */
export function initials(name: string | null): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toLocaleUpperCase("pt-BR");
}

/** Topo "redondo" do eixo: 4 degraus de 1, 2, 2,5 ou 5 × 10ⁿ reais que cobrem o maior valor. */
export function niceTop(maxCents: number): number {
  const v = Math.max(maxCents / 100, 1);
  const raw = v / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((f) => f * pow).find((s) => s >= raw) ?? 10 * pow;
  return Math.round(step * 4 * 100);
}
