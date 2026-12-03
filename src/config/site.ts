export const siteConfig = {
  name: "FORGE",
  tagline: "Pare de apenas usar IA. Comece a construir com ela.",
  description:
    "A FORGE reúne conhecimento, ferramentas, agentes e recursos práticos para transformar ideias em produtos, serviços e projetos reais com inteligência artificial.",
  locale: "pt-BR",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://forgebuild.com.br",
  version: "0.1",
} as const;

/** Rotas de ação usadas por CTAs — centralizadas para mudar o funil sem caçar links. */
export const routes = {
  home: "/",
  start: "/painel",
  /** CTA de entrada: vai direto ao login, que segue para o painel (quem já entrou cai no painel). */
  getStarted: "/entrar?next=%2Fpainel",
  signIn: "/entrar",
  /** Configurações (perfil, segurança, avisos, privacidade, plano, integrações, suporte). */
  account: "/configuracoes",
  accountPlan: "/configuracoes/plano",
  admin: "/admin",
  explore: "/explorar",
  plans: "/planos",
  checkout: "/assinar",
  affiliates: "/afiliados",
  affiliatePanel: "/afiliados/painel",
  affiliateSignup: "/afiliados/cadastro",
  system: "/sistema",
  buildSelector: "/#construir",
  prospect: "/prospeccao",
  /** Produção de sites (recebe o briefing da prospecção pela URL). */
  projects: "/projetos",
} as const;
