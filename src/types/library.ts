import type {
  CategoryId,
  FormatId,
  LevelId,
  ObjectiveId,
  PhaseId,
  TechnologyId,
  ToolId,
} from "@/content/taxonomy";

/**
 * Esquema de conteúdo da Biblioteca.
 *
 * Um documento = metadados (para organizar e filtrar) + seções compostas por
 * blocos tipados (para renderizar). O mesmo esquema serve para arquivos locais
 * hoje e para um CMS/banco amanhã — a interface não muda.
 *
 * Texto "Rich" aceita marcação inline mínima e segura:
 *   **negrito** · `código` · [rótulo](https://url ou /rota-interna)
 */
export type Rich = string;

export type CodeLanguage = "bash" | "powershell" | "json" | "typescript" | "javascript" | "python" | "env" | "sql" | "text";

export type DocStatus = "publicado" | "em-producao";

export const PLAYGROUND_IDS = [
  "ai-request",
  "prompt-template",
  "json-extract",
  "agent-loop",
  "rag-chunks",
  "rls-policy",
  "ai-cost",
  "webhook-signature",
] as const;

export type PlaygroundId = (typeof PLAYGROUND_IDS)[number];

// ───────────────────────────────────────────── blocos

export interface CodeAnnotation {
  /** Linhas (1-indexadas, inclusivas) destacadas pela anotação. */
  lines: [number, number];
  label: string;
  text: Rich;
}

export type UiElement =
  | { kind: "text"; text: string; muted?: boolean; marker?: number }
  | { kind: "button"; label: string; primary?: boolean; marker?: number }
  | { kind: "input"; label: string; value?: string; marker?: number }
  | { kind: "select"; label: string; value: string; marker?: number }
  | { kind: "toggle"; label: string; on?: boolean; marker?: number }
  | { kind: "secret"; label: string; value: string; marker?: number }
  | { kind: "table"; columns: string[]; rows: string[][]; marker?: number }
  | { kind: "tabs"; items: string[]; active: number; marker?: number }
  | { kind: "row"; items: UiElement[] };

export type Block =
  | { type: "paragraph"; text: Rich }
  | { type: "heading"; text: string }
  | { type: "list"; ordered?: boolean; items: Rich[] }
  | { type: "callout"; tone: "info" | "tip" | "warning" | "danger"; title?: string; text: Rich }
  | {
      type: "code";
      language: CodeLanguage;
      code: string;
      filename?: string;
      caption?: Rich;
      annotations?: CodeAnnotation[];
    }
  | {
      type: "codeTabs";
      tabs: { label: string; language: CodeLanguage; code: string; filename?: string }[];
      caption?: Rich;
    }
  | {
      type: "config";
      title?: string;
      filename?: string;
      entries: { key: string; value: string; description: Rich; secret?: boolean }[];
    }
  | { type: "steps"; steps: { title: string; blocks: Block[] }[] }
  | { type: "table"; columns: string[]; rows: Rich[][]; highlightColumn?: number; caption?: Rich }
  | {
      type: "flow";
      nodes: { id: string; label: string; sublabel?: string; detail: Rich; why?: Rich }[];
      caption?: Rich;
    }
  | {
      type: "interface";
      app: string;
      url: string;
      nav?: { label: string; active?: boolean; marker?: number }[];
      title: string;
      elements: UiElement[];
      markers: { n: number; text: Rich }[];
      caption?: Rich;
    }
  | { type: "image"; src: string; alt: string; width: number; height: number; caption?: Rich }
  | { type: "video"; video: VideoRef }
  | {
      type: "playground";
      playground: PlaygroundId;
      title: string;
      intro?: Rich;
      /** Ponto de partida específico do guia (editor de prompts e extrator de JSON). */
      preset?: PlaygroundPreset;
    }
  | { type: "definitions"; items: { term: string; text: Rich }[] }
  | {
      /** Verificação de entendimento: múltipla escolha com explicação por alternativa. */
      type: "quiz";
      title?: string;
      questions: { prompt: Rich; options: { text: Rich; correct?: boolean; explain: Rich }[] }[];
    }
  | {
      /** Assistente de decisão: perguntas que somam pontos para cada resultado. */
      type: "decision";
      title: string;
      questions: { prompt: string; options: { label: string; scores: Record<string, number> }[] }[];
      outcomes: { id: string; label: string; text: Rich; href?: string }[];
    }
  | {
      /** Estrutura de arquivos do projeto, com o que é novo ou alterado. */
      type: "fileTree";
      title?: string;
      entries: { path: string; note?: Rich; status?: "new" | "edit" }[];
    }
  | {
      /** Sessão de terminal: comando + saída esperada. */
      type: "terminal";
      title?: string;
      steps: { command: string; output?: string; note?: Rich }[];
    }
  | {
      /** Alteração em um arquivo, em formato de diff (linhas com +, - ou espaço). */
      type: "diff";
      filename: string;
      language: CodeLanguage;
      diff: string;
      caption?: Rich;
    }
  | {
      /** Diagrama de sequência navegável, passo a passo. */
      type: "sequence";
      title?: string;
      participants: { id: string; label: string; sublabel?: string }[];
      messages: { from: string; to: string; label: string; detail: Rich; kind?: "request" | "response" | "event" }[];
      caption?: Rich;
    };

/**
 * Ponto de partida de um playground definido pelo guia.
 * prompt-template: `template` = template, `values` = valores das variáveis.
 * json-extract: `template` = payload de exemplo, `values` = nome do campo → caminho.
 */
export interface PlaygroundPreset {
  label: string;
  template: string;
  values: Record<string, string>;
}

export interface VideoRef {
  title: string;
  /** Ex.: "2 min" */
  duration: string;
  /** null = em produção; o bloco aparece como complemento futuro. */
  src: string | null;
  poster?: string;
}

// ───────────────────────────────────────────── documento

export type SectionKind = "conceito" | "passo-a-passo" | "exemplos" | "pratica" | "referencia";

export interface DocSection {
  id: string;
  title: string;
  phase: PhaseId;
  kind: SectionKind;
  blocks: Block[];
}

export interface DocMistake {
  title: string;
  symptom?: Rich;
  cause: Rich;
  solution: Block[];
}

export interface DocLink {
  /** Outro documento da Biblioteca. */
  slug?: string;
  /** Ou um destino qualquer (área da plataforma, página externa). */
  href?: string;
  label?: string;
  text: Rich;
}

export interface LibraryDocMeta {
  slug: string;
  title: string;
  description: string;
  format: FormatId;
  status: DocStatus;
  level: LevelId;
  minutes: number;
  complexity: 1 | 2 | 3 | 4 | 5;
  category: CategoryId;
  technologies: TechnologyId[];
  tools: ToolId[];
  objectives: ObjectiveId[];
  /** 0–100. Sinal editorial até existir telemetria de uso. */
  popularity: number;
  publishedAt: string;
  updatedAt: string;
  keywords?: string[];
  hasPlayground?: boolean;
  hasVideo?: boolean;
}

export interface LibraryDoc extends LibraryDocMeta {
  learn: string[];
  prerequisites: Rich[];
  video?: VideoRef;
  sections: DocSection[];
  mistakes: DocMistake[];
  bestPractices: Rich[];
  checklist: Rich[];
  next: DocLink[];
  resources: { label: string; url: string }[];
}

/** Entrada leve do índice — o que o catálogo precisa (sem o corpo). */
export type LibraryIndexEntry = LibraryDocMeta;
