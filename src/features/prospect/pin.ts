import L from "leaflet";

/** Cores da chance (as mesmas da lista e da demonstração). */
export const PIN_COLOR = { alta: "#2dff85", media: "#ffc94d", baixa: "#7d8781" } as const;
export type PinChance = keyof typeof PIN_COLOR;

/**
 * Tamanho do alfinete pela quantidade no mapa: com muitos, eles encolhem e perdem o número
 * (que segue no alfinete escolhido e na lista), para o mapa não ficar carregado.
 */
export function pinScale(count: number) {
  if (count > 80) return { size: 13, numbered: false };
  if (count > 40) return { size: 16, numbered: false };
  if (count > 20) return { size: 20, numbered: true };
  return { size: 23, numbered: true };
}

/**
 * Alfinete do mapa: gota com a ponta no lugar exato da empresa e contorno escuro fino para
 * separar dos vizinhos. Com número, ganha um miolo escuro com a pontuação; sem número, só um
 * furinho escuro. Só números entram no HTML, nunca texto vindo de fora.
 */
export function pinIcon({ chance, score, size = 23, selected = false, className }: { chance: PinChance; score?: number; size?: number; selected?: boolean; className?: string }) {
  const color = PIN_COLOR[chance];
  const w = Math.round(size);
  const h = Math.round(size * 1.3);
  const label = typeof score === "number" && Number.isFinite(score) ? String(Math.max(0, Math.min(100, Math.round(score)))) : "";
  const inner = label
    ? `<circle cx="12" cy="12" r="6.6" fill="#030403" fill-opacity="0.88"/><text x="12" y="12" dy="0.36em" text-anchor="middle" font-size="${label.length > 2 ? 6 : 7.4}" font-weight="700" fill="${color}" font-family="var(--font-geist-mono), ui-monospace, monospace">${label}</text>`
    : `<circle cx="12" cy="12" r="3.4" fill="#030403" fill-opacity="0.85"/>`;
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
