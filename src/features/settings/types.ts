/** Tipos e rótulos do suporte (usados no servidor e no navegador). */
export type TicketTopic = "duvida" | "problema" | "cobranca" | "sugestao" | "outro";
export interface Ticket {
  id: string;
  topic: TicketTopic;
  message: string;
  page: string | null;
  status: "aberto" | "respondido" | "fechado";
  reply: string | null;
  replied_at: string | null;
  created_at: string;
}

export const TOPIC_LABEL: Record<TicketTopic, string> = {
  duvida: "Dúvida",
  problema: "Algo não funciona",
  cobranca: "Pagamento e plano",
  sugestao: "Sugestão",
  outro: "Outro assunto",
};
