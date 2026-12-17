import L from "leaflet";
import { PIN_COLOR, type PinChance } from "./chance-colors";

export { PIN_COLOR, type PinChance };

/** Diâmetro do ponto pela quantidade no mapa: com muitos, eles encolhem para o mapa não ficar carregado. */
export function pinSize(count: number) {
  if (count > 80) return 8;
  if (count > 40) return 10;
  if (count > 20) return 11;
  return 12;
}

/** Ponto escolhido: maior, com anel branco e um pulso em volta. */
export const PIN_ON = 16;

/**
 * Ponto da empresa no mapa: bolinha na cor da chance, centrada no lugar exato, com contorno escuro
 * para separar dos vizinhos. Chance boa ganha um halo suave (gradiente, sem filtro: leve mesmo com
 * dezenas na tela). A área de toque é maior que o ponto (mín. 22 px), para acertar no celular.
 */
export function pinIcon({ chance, size = 12, selected = false, className }: { chance: PinChance; size?: number; selected?: boolean; className?: string }) {
  const s = Math.round(selected ? Math.max(size, PIN_ON) : size);
  const hit = Math.max(22, s + 10);
  return L.divIcon({
    html: `<span class="lead-dot" style="--c:${PIN_COLOR[chance]};--s:${s}px"></span>`,
    className: ["map-pin", `map-pin--${chance}`, selected && "map-pin--on", className].filter(Boolean).join(" "),
    iconSize: [hit, hit],
    iconAnchor: [hit / 2, hit / 2],
    tooltipAnchor: [0, -s / 2 - 2],
  });
}

/** Centro de uma área: anel numerado (o mesmo número da lista de áreas) e o nome ao lado. */
export function areaIcon({ n, label, active }: { n: number; label: string; active: boolean }) {
  const tag = document.createElement("span");
  tag.className = "area-pin";
  if (active) tag.dataset.active = "";
  const ring = document.createElement("b");
  ring.textContent = String(n);
  const name = document.createElement("span");
  // texto puro (nunca HTML): o nome pode vir da busca de endereço
  name.textContent = label;
  tag.append(ring, name);
  return L.divIcon({ html: tag, className: "area-marker", iconSize: [28, 28], iconAnchor: [14, 14] });
}
