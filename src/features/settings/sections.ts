import type { AreaIconName } from "@/components/ui/AreaIcon";

export const SETTINGS = "/configuracoes";

/** Seções das Configurações, na ordem do menu. */
export const SECTIONS = [
  { id: "perfil", label: "Perfil", hint: "Como seu nome aparece", icon: "conta" },
  { id: "vitrine", label: "Vitrine", hint: "Portfólio com seus sites", icon: "explorar" },
  { id: "seguranca", label: "Segurança", hint: "Aparelhos e entradas", icon: "admin" },
  { id: "notificacoes", label: "Notificações", hint: "Avisos no celular", icon: "sino" },
  { id: "privacidade", label: "Privacidade", hint: "Modo privado e seus dados", icon: "privado" },
  { id: "plano", label: "Plano", hint: "Uso, cobranças e recibos", icon: "planos" },
  { id: "integracoes", label: "Integrações", hint: "Asaas e publicação", icon: "ferramentas" },
  { id: "suporte", label: "Suporte", hint: "Fale com a gente", icon: "ajuda" },
] as const satisfies readonly { id: string; label: string; hint: string; icon: AreaIconName }[];

export type SectionId = (typeof SECTIONS)[number]["id"];

export const settingsPath = (id: SectionId) => `${SETTINGS}/${id}`;
