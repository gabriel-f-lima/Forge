/** Cores da chance (lista, legenda, mapa e demonstração). Sem Leaflet: pode ser importado no servidor. */
export const PIN_COLOR = { alta: "#2dff85", media: "#ffc94d", baixa: "#7d8781" } as const;
export type PinChance = keyof typeof PIN_COLOR;
