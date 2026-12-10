import type { GlyphId } from "@/lib/matrix/glyphs";

/** Módulos do sistema FORGE. */
export type ModuleId = "learn" | "build" | "lab" | "agent" | "prospect" | "stack" | "projects";

/** Áreas navegáveis da plataforma. */
export type AreaId =
  | "home"
  | "explorar"
  | "ferramentas"
  | "laboratorios"
  | "stack-builder"
  | "prospeccao"
  | "agente"
  | "projetos"
  | "biblioteca"
  | "planos"
  | "painel"
  | "cobrancas"
  | "funil";

/** Onde a área vive: site público (cabeçalho/rodapé) ou shell da plataforma (sidebar). */
export type AreaScope = "site" | "platform";

export type AreaStatus = "available" | "building" | "planned";

/** Nível de acesso necessário — usado pela camada de autenticação. */
/** "prospect" = planos só de prospecção: abre a Prospecção e nada que use IA. */
export type AccessLevel = "public" | "member" | "prospect" | "explorer" | "builder" | "pro";

export interface AreaDefinition {
  id: AreaId;
  index: number;
  title: string;
  /** Nome curto para navegação compacta (tab bar mobile). */
  short: string;
  href: string;
  scope: AreaScope;
  module: ModuleId | null;
  status: AreaStatus;
  access: AccessLevel;
  glyph: GlyphId;
  summary: string;
  /** Capacidades planejadas — exibidas enquanto a área está em construção. */
  planned: string[];
}

export interface ModuleDefinition {
  id: ModuleId;
  code: string;
  name: string;
  label: string;
  description: string;
  glyph: GlyphId;
  areas: AreaId[];
  connects: ModuleId[];
}

export interface PlanDefinition {
  id: "explorer" | "builder" | "forge" | "prospect_basic" | "prospect_pro";
  name: string;
  /** Selo curto no topo do cartão ("Para começar"). */
  kicker: string;
  tagline: string;
  /**
   * null = preço ainda não definido. `monthly` = valor mensal cheio;
   * `first` = valor só do 1º pagamento (promoção); `note` = condição da promoção.
   */
  price: { monthly: number; first?: number; note?: string; currency: "BRL" } | null;
  access: AccessLevel;
  /** Nome da IA que move as ferramentas do plano. */
  ai: string;
  /** As ferramentas do plano e o que muda em cada uma. */
  tools: { name: string; detail: string }[];
  features: string[];
  highlight?: boolean;
  /** Plano só de prospecção: sem IA, sem sites, sem Funil e sem Cobranças. */
  prospectOnly?: boolean;
}
