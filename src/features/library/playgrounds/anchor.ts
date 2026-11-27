import type { PlaygroundId } from "@/types/library";

/** Âncora do playground na página (usada pelo botão "Testar agora"). */
export function playgroundAnchor(id: PlaygroundId) {
  return `playground-${id}`;
}
