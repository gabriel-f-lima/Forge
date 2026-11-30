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
  | "painel";

/** Onde a área vive: site público (cabeçalho/rodapé) ou shell da plataforma (sidebar). */
export type AreaScope = "site" | "platform";

export type AreaStatus = "available" | "building" | "planned";

/** Nível de acesso necessário — usado pela camada de autenticação. */
export type AccessLevel = "public" | "member" | "builder" | "pro";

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

export type BuildTypeId = "saas" | "app" | "site" | "automation" | "agent" | "tool" | "business" | "other";

export interface BuildStep {
  module: ModuleId;
  title: string;
  detail: string;
}

export interface BuildPathDefinition {
  id: BuildTypeId;
  label: string;
  glyph: GlyphId;
  headline: string;
  steps: BuildStep[];
  stack: string[];
  complexity: 1 | 2 | 3 | 4 | 5;
}

export type PipelineStageId =
  | "ideia"
  | "planejamento"
  | "stack"
  | "desenvolvimento"
  | "integracoes"
  | "ia"
  | "deploy"
  | "produto";

export interface PipelineStage {
  id: PipelineStageId;
  name: string;
  description: string;
  module: ModuleId;
  resources: string[];
}

export type ProjectStatus = "published" | "documenting" | "open-slot";

export interface ShowcaseProject {
  id: string;
  name: string;
  tagline: string;
  status: ProjectStatus;
  category: string;
  /** Tópicos que o case documenta. */
  covers: string[];
  href?: string;
  featured?: boolean;
}

export interface PlanDefinition {
  id: "builder" | "forge";
  name: string;
  tagline: string;
  /**
   * null = preço ainda não definido. `monthly` = valor mensal cheio; `was` = preço anterior (riscado);
   * `first` = valor só do 1º pagamento (promoção); `note` = condição da promoção.
   */
  price: { monthly: number; was?: number; first?: number; note?: string; currency: "BRL" } | null;
  access: AccessLevel;
  /** Nome da IA que move as ferramentas do plano. */
  ai: string;
  /** As ferramentas do plano e o que muda em cada uma. */
  tools: { name: string; detail: string }[];
  features: string[];
  highlight?: boolean;
}
