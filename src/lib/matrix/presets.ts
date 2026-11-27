import type { MatrixConfig } from "./types";

/**
 * Presets do motor de quadrados. Componentes partem de um preset e
 * sobrescrevem apenas o necessário — mantém a linguagem visual coerente.
 */

const base: MatrixConfig = {
  cell: 12,
  gap: 4,
  baseAlpha: 0.07,
  baseJitter: 0.6,
  decay: 0.93,
  shapeEase: 0.16,
  ambient: false,
  pointer: false,
  ripple: false,
  packets: false,
  boot: false,
  bloom: true,
};

export const matrixPresets = {
  /** Fundo do hero: inicialização, faíscas, ponteiro, ondas e pacotes. */
  hero: {
    ...base,
    cell: 11,
    gap: 4,
    breakpoints: [
      { maxWidth: 480, cell: 9, gap: 3 },
      { maxWidth: 1024, cell: 10, gap: 4 },
    ],
    baseAlpha: 0.075,
    ambient: { density: 2.2, signalRatio: 0.35, intensity: [0.18, 0.7], clusters: 0.12 },
    pointer: { radius: 120, intensity: 0.75 },
    ripple: true,
    packets: { count: 4, speed: 22, turnChance: 0.06 },
    boot: { duration: 1600, origin: "top" },
  },
  /** Visualizações enquadradas (pipeline, cases). Células maiores, sem ruído excessivo. */
  stage: {
    ...base,
    cell: 13,
    gap: 4,
    breakpoints: [
      { maxWidth: 420, cell: 8, gap: 3 },
      { maxWidth: 720, cell: 10, gap: 3 },
    ],
    baseAlpha: 0.09,
    baseJitter: 0.3,
    ambient: { density: 0.9, signalRatio: 0.5, intensity: [0.12, 0.4], clusters: 0 },
    pointer: { radius: 70, intensity: 0.5 },
    shapeEase: 0.2,
  },
  /** Campo de seção: discreto, reage ao ponteiro. */
  field: {
    ...base,
    cell: 10,
    gap: 4,
    breakpoints: [{ maxWidth: 640, cell: 8, gap: 3 }],
    baseAlpha: 0.05,
    ambient: { density: 0.8, signalRatio: 0.3, intensity: [0.12, 0.45], clusters: 0.08 },
    pointer: { radius: 100, intensity: 0.55 },
    ripple: true,
  },
  /** Assinatura final: forma controlada pelo scroll. */
  signature: {
    ...base,
    cell: 10,
    gap: 3,
    breakpoints: [
      { maxWidth: 480, cell: 7, gap: 2 },
      { maxWidth: 1024, cell: 9, gap: 3 },
    ],
    baseAlpha: 0.045,
    ambient: { density: 0.7, signalRatio: 0.4, intensity: [0.12, 0.4], clusters: 0.05 },
    pointer: { radius: 110, intensity: 0.6 },
    ripple: true,
    shapeEase: 0.22,
  },
  /** Ícones e telas internas: estático até receber uma forma. */
  still: {
    ...base,
    cell: 10,
    gap: 3,
    baseAlpha: 0.08,
    baseJitter: 0.25,
  },
} satisfies Record<string, MatrixConfig>;

export type MatrixPresetName = keyof typeof matrixPresets;
