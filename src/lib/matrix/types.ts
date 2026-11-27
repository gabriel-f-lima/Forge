/**
 * FORGE Matrix — tipos do sistema visual de quadrados.
 *
 * A malha é uma grade de células quadradas. Cada célula tem um nível
 * (0..1, intensidade) e um tom (cor semântica). O motor combina camadas:
 *  - base: a malha "apagada", sempre visível em baixa intensidade;
 *  - energia: efeitos transitórios (ponteiro, ondas, pacotes, brilhos);
 *  - forma: padrões persistentes que se montam e se dissolvem.
 */

/** Tons semânticos das células. 0 = apagada. */
export const TONE = {
  off: 0,
  neutral: 1,
  signal: 2,
  bright: 3,
} as const;

export type Tone = (typeof TONE)[keyof typeof TONE];

export interface GridInfo {
  cols: number;
  rows: number;
  /** Lado da célula em px CSS. */
  cell: number;
  /** Distância entre o início de duas células consecutivas (cell + gap). */
  pitch: number;
  width: number;
  height: number;
  offsetX: number;
  offsetY: number;
}

export interface ShapeMask {
  levels: Float32Array;
  tones: Uint8Array;
  /** Células que pulsam suavemente enquanto a forma está montada. */
  pulse?: Uint8Array;
}

export type ShapeFactory = (grid: GridInfo) => ShapeMask | null;

/** Ordem em que as células acendem/apagam durante uma transição. */
export type RevealOrder =
  | "random"
  | "sweep-x"
  | "sweep-y"
  | "radial"
  | "diagonal";

export interface ShapeTransition {
  /** Duração total da transição em ms (modo temporal). */
  duration?: number;
  /** Ordem de montagem das células que acendem. */
  order?: RevealOrder;
  /** Ordem de dissolução das células que apagam. */
  dissolve?: RevealOrder;
  /** Modo scrub: o progresso é controlado externamente via setProgress(). */
  scrub?: boolean;
  /** Clarão branco quando uma célula acende. */
  flash?: boolean;
  /** Aplica a forma imediatamente, sem animação. */
  instant?: boolean;
}

export interface MatrixBreakpoint {
  /** Aplica-se quando a largura do canvas for <= maxWidth. */
  maxWidth: number;
  cell: number;
  gap: number;
}

export interface AmbientConfig {
  /** Faíscas por segundo a cada 1000 células. */
  density: number;
  /** Proporção de faíscas em verde (0..1). */
  signalRatio: number;
  /** Intensidade mínima e máxima das faíscas. */
  intensity: [number, number];
  /** Chance (0..1) de uma faísca virar um pequeno padrão (segmento/bloco). */
  clusters: number;
}

export interface PointerConfig {
  /** Raio de influência em px CSS. */
  radius: number;
  intensity: number;
}

export interface PacketConfig {
  count: number;
  /** Células por segundo. */
  speed: number;
  /** Chance de virar 90° a cada célula percorrida. */
  turnChance: number;
}

export interface BootConfig {
  duration: number;
  origin: "top" | "center" | "left";
}

export interface MatrixConfig {
  cell: number;
  gap: number;
  breakpoints?: MatrixBreakpoint[];
  /** Intensidade da malha apagada. */
  baseAlpha: number;
  /** Variação aleatória da malha apagada (0..1). */
  baseJitter: number;
  /** Fator de decaimento da energia por frame (a 60fps). */
  decay: number;
  /** Suavização da forma por frame (0..1). */
  shapeEase: number;
  ambient: AmbientConfig | false;
  pointer: PointerConfig | false;
  ripple: boolean;
  packets: PacketConfig | false;
  boot: BootConfig | false;
  /** Halo luminoso nas células verdes mais intensas. */
  bloom: boolean;
}
