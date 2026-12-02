/**
 * Funil de clientes: funções puras (tela e testes).
 */
import { prospectCategories } from "@/features/prospect/config";
import { brl, dateBr } from "@/features/payments/format";
import type { CrmEvent, CrmLead, CrmStage } from "./types";

export interface StageInfo {
  id: CrmStage;
  label: string;
  /** O que fazer nesta etapa (texto curto da coluna vazia). */
  hint: string;
  /** Etapas abertas são neutras; Fechado é verde; Perdido é cinza. Vermelho só para tarefa atrasada. */
  tone: "open" | "won" | "lost";
}

export const STAGES: StageInfo[] = [
  { id: "contato", label: "Primeiro contato", hint: "Quem você abordou ou vai abordar.", tone: "open" },
  { id: "site", label: "Fazendo o site", hint: "Criar um site já põe o cliente aqui.", tone: "open" },
  { id: "proposta", label: "Proposta enviada", hint: "Publicou o site? O cartão vem para cá sozinho.", tone: "open" },
  { id: "fechado", label: "Fechado", hint: "Cobrança do site paga no Asaas fecha sozinho.", tone: "won" },
  { id: "perdido", label: "Perdido", hint: "Não fechou desta vez.", tone: "lost" },
];

export const BOARD_STAGES: CrmStage[] = ["contato", "site", "proposta", "fechado"];
export const OPEN_STAGES: CrmStage[] = ["contato", "site", "proposta"];
export const stageInfo = (id: CrmStage) => STAGES.find((s) => s.id === id) ?? STAGES[0];

/** Nicho salvo como id da Prospecção ("barbearia") ou texto livre. */
export function nicheLabel(niche: string | null): string | null {
  if (!niche) return null;
  return prospectCategories.find((c) => c.id === niche)?.label ?? niche;
}

/** "11988887777" → "(11) 98888-7777". */
export function phoneBr(phone: string | null): string {
  const d = (phone ?? "").replace(/\D/g, "");
  const local = d.length > 11 && d.startsWith("55") ? d.slice(2) : d;
  if (local.length === 11) return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`;
  if (local.length === 10) return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`;
  return phone ?? "";
}

/** wa.me com DDI 55 (aceita 10/11 dígitos ou já com 55). */
export function waUrl(phone: string | null, text: string): string | null {
  const d = (phone ?? "").replace(/\D/g, "");
  const full = d.length === 10 || d.length === 11 ? `55${d}` : (d.length === 12 || d.length === 13) && d.startsWith("55") ? d : null;
  return full ? `https://wa.me/${full}?text=${encodeURIComponent(text)}` : null;
}

/** Mensagem do WhatsApp de acordo com a etapa (a pessoa edita antes de mandar). */
export function waMessage(lead: Pick<CrmLead, "contact" | "name" | "stage" | "site_slug" | "site_published">, origin: string): string {
  const first = (lead.contact ?? "").trim().split(/\s+/)[0];
  const hello = first ? `Olá, ${first}!` : "Olá!";
  const url = lead.site_published && lead.site_slug ? `${origin.replace(/\/$/, "")}/sites/${lead.site_slug}` : null;
  switch (lead.stage) {
    case "proposta":
      return url
        ? `${hello} O site da ${lead.name} já está no ar para você ver: ${url}\nO que achou? Se quiser, ajusto o que precisar.`
        : `${hello} Tudo bem? Conseguiu ver a proposta do site da ${lead.name}? Fico à disposição para tirar dúvidas.`;
    case "site":
      return `${hello} Estou montando o site da ${lead.name}. Pode me mandar fotos, horário de funcionamento e o que mais quer mostrar?`;
    case "fechado":
      return `${hello} Obrigado pela confiança! Qualquer ajuste no site da ${lead.name}, é só me chamar por aqui.`;
    default:
      return `${hello} Vi a ${lead.name} e montei uma ideia de site para vocês aparecerem melhor no Google e receberem pedidos pelo WhatsApp. Posso te mostrar?`;
  }
}

/** Data e hora do histórico, em pt-BR e no horário de São Paulo: "2 de dez. de 2026, 14:30". */
export function dateTimeBr(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** "hoje", "amanhã", "ontem", "em 3 dias", "há 2 dias" ou a data. */
export function dueText(iso: string, today: string): string {
  const days = Math.round((Date.parse(`${iso}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86_400_000);
  if (days === 0) return "hoje";
  if (days === 1) return "amanhã";
  if (days === -1) return "ontem";
  if (days > 1 && days <= 6) return `em ${days} dias`;
  if (days < -1 && days >= -30) return `há ${-days} dias`;
  return dateBr(iso);
}

/** Dias parado na etapa atual (para "parado há 12 dias"). */
export function daysInStage(stageChangedAt: string, today: string): number {
  const changed = new Date(stageChangedAt);
  if (Number.isNaN(changed.getTime())) return 0;
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(changed);
  return Math.max(0, Math.round((Date.parse(`${today}T12:00:00Z`) - Date.parse(`${day}T12:00:00Z`)) / 86_400_000));
}

/** Frase do histórico. Só fatos que aconteceram (o banco grava na hora). */
export function eventText(e: CrmEvent): string {
  const d = e.data as Record<string, string | number | boolean | undefined>;
  const stage = (id: unknown) => (typeof id === "string" ? stageInfo(id as CrmStage).label : "");
  switch (e.kind) {
    case "created":
      return d.origin === "site" ? "Cartão criado junto com o site" : `Cartão criado em ${stage(d.stage) || "Primeiro contato"}`;
    case "stage":
      return `${d.auto ? "Avançou sozinho" : "Mudou"}: ${stage(d.from)} → ${stage(d.to)}${d.reason ? ` (${d.reason})` : ""}`;
    case "site_linked":
      return `Site ligado: ${d.site ?? ""}`.trim();
    case "site_unlinked":
      return d.site ? `Site desligado: ${d.site}` : "Site desligado";
    case "site_published":
      return `Site publicado${d.site ? `: ${d.site}` : ""}`;
    case "charge_paid":
      return `Cobrança paga: ${brl(Number(d.value_cents) || 0)}${d.description ? ` · ${d.description}` : ""}`;
    case "charge_refunded":
      return `Cobrança estornada: ${brl(Number(d.value_cents) || 0)}`;
    case "task_done":
      return `Tarefa concluída: ${d.title ?? ""}`.trim();
    case "archived":
      return "Arquivado";
    case "restored":
      return "Voltou do arquivo";
    default:
      return "";
  }
}

/** Tira acento e caixa para a busca. */
export const fold = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function matches(lead: CrmLead, query: string): boolean {
  const q = fold(query.trim());
  if (!q) return true;
  return [lead.name, lead.contact, lead.place, nicheLabel(lead.niche), lead.site_name, lead.phone].some((v) => v && fold(v).includes(q));
}

/** Escapa texto para o .ics (vírgula, ponto e vírgula, barra e quebra de linha). */
const icsText = (t: string) => t.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/**
 * Lembrete para a agenda do celular (.ics): evento de dia inteiro com alarme às 9h do dia.
 * Abre no Google Agenda, Apple Calendário e Outlook, sem a FORGE guardar nada.
 */
export function taskIcs(input: { id: string; title: string; due: string; lead: string; stamp: string }): string {
  const day = input.due.replace(/-/g, "");
  const next = new Date(`${input.due}T12:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  const end = next.toISOString().slice(0, 10).replace(/-/g, "");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//FORGE//Funil de clientes//PT-BR",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${input.id}@forge-funil`,
    `DTSTAMP:${input.stamp}`,
    `DTSTART;VALUE=DATE:${day}`,
    `DTEND;VALUE=DATE:${end}`,
    `SUMMARY:${icsText(`${input.title} · ${input.lead}`)}`,
    `DESCRIPTION:${icsText(`Tarefa do funil de clientes (${input.lead}).`)}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${icsText(input.title)}`,
    "TRIGGER:PT9H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
