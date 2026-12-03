import type { AreaIconName } from "@/components/ui/AreaIcon";

export const SETTINGS = "/configuracoes";

/** Seções das Configurações, na ordem do menu. */
export const SECTIONS = [
  { id: "perfil", label: "Perfil", hint: "Como seu nome aparece", icon: "conta" },
  { id: "vitrine", label: "Vitrine", hint: "Seus sites numa página para clientes", icon: "explorar" },
  { id: "seguranca", label: "Segurança", hint: "Aparelhos conectados e entradas", icon: "admin" },
  { id: "notificacoes", label: "Notificações", hint: "Avisos no celular", icon: "cobrancas" },
  { id: "privacidade", label: "Privacidade", hint: "Modo privado, seus dados e exclusão", icon: "privado" },
  { id: "plano", label: "Plano", hint: "Uso do mês, cobranças e recibos", icon: "planos" },
  { id: "integracoes", label: "Integrações", hint: "Asaas e publicação dos sites", icon: "ferramentas" },
  { id: "suporte", label: "Suporte", hint: "Fale com a gente e perguntas", icon: "agente" },
] as const satisfies readonly { id: string; label: string; hint: string; icon: AreaIconName }[];

export type SectionId = (typeof SECTIONS)[number]["id"];

export const settingsPath = (id: SectionId) => `${SETTINGS}/${id}`;
