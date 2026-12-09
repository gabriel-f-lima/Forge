import L from "leaflet";

/** Cores da chance (as mesmas da lista e da demonstração). */
export const PIN_COLOR = { alta: "#2dff85", media: "#ffc94d", baixa: "#7d8781" } as const;
export type PinChance = keyof typeof PIN_COLOR;

/** Tamanho do alfinete pela quantidade no mapa: com muitos, eles encolhem para o mapa não ficar carregado. */
export function pinSize(count: number) {
  if (count > 80) return 13;
  if (count > 40) return 15;
  if (count > 20) return 18;
  return 20;
}

/**
 * Alfinete do mapa: gota na cor da chance, com a ponta no lugar exato da empresa, contorno escuro
 * fino para separar dos vizinhos e um furinho escuro no meio. Sem número (a pontuação fica na lista).
 */
export function pinIcon({ chance, size = 20, selected = false, className }: { chance: PinChance; size?: number; selected?: boolean; className?: string }) {
  const color = PIN_COLOR[chance];
  const w = Math.round(size);
  const h = Math.round(size * 1.3);
  const inner = `<circle cx="12" cy="12" r="3.4" fill="#030403" fill-opacity="0.85"/>`;
  const html = `<svg viewBox="0 0 24 31" width="${w}" height="${h}" aria-hidden="true">
<path d="M12 30.2C12 30.2 2.2 19.4 2.2 12A9.8 9.8 0 1 1 21.8 12C21.8 19.4 12 30.2 12 30.2Z" fill="${color}" stroke="${selected ? "#ffffff" : "#030403"}" stroke-width="${selected ? 1.8 : 1.6}"/>
${inner}
</svg>`;
  return L.divIcon({
    html,
    className: ["map-pin", `map-pin--${chance}`, selected && "map-pin--on", className].filter(Boolean).join(" "),
    iconSize: [w, h],
    // a ponta da gota fica exatamente na posição da empresa
    iconAnchor: [w / 2, h - 1],
    tooltipAnchor: [0, -h + 4],
  });
}
