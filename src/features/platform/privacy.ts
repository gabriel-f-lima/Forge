"use client";

import { useSyncExternalStore } from "react";

/**
 * Modo privado: esconde os valores em dinheiro da tela (para usar em público).
 * Fica salvo neste navegador; o script do `PlatformLayout` aplica antes da página
 * aparecer, então os valores não "piscam". Só muda a tela, não os dados.
 * Marque o que é dinheiro com `data-money`.
 */
import { PRIVATE_KEY } from "./privacy-boot";

const EVENT = "forge:privado";

export function setPrivate(on: boolean) {
  try {
    window.localStorage.setItem(PRIVATE_KEY, on ? "1" : "0");
  } catch {
    // armazenamento bloqueado: vale só até recarregar
  }
  document.documentElement.toggleAttribute("data-private", on);
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function usePrivate(): boolean {
  return useSyncExternalStore(subscribe, () => document.documentElement.hasAttribute("data-private"), () => false);
}
