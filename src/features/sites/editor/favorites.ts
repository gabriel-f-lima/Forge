"use client";

import { useMemo, useSyncExternalStore } from "react";
import { LAYOUTS, SECTION_TYPES, type SectionType } from "../doc";

/**
 * Blocos favoritos ("tipo:layout"), salvos neste navegador: conveniência pessoal,
 * não vai para o servidor. Lista vazia se o armazenamento estiver bloqueado.
 */
const KEY = "forge:blocos-favoritos";
const EVENT = "forge:blocos-favoritos";

const valid = (id: unknown): id is string => {
  if (typeof id !== "string") return false;
  const [type, layout] = id.split(":");
  return (SECTION_TYPES as readonly string[]).includes(type) && LAYOUTS[type as SectionType].some((l) => l.id === layout);
};

function read(): string {
  try {
    return window.localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useFavorites(): string[] {
  const raw = useSyncExternalStore(subscribe, read, () => "[]");
  return useMemo(() => {
    try {
      const list = JSON.parse(raw);
      return Array.isArray(list) ? list.filter(valid).slice(0, 40) : [];
    } catch {
      return [];
    }
  }, [raw]);
}

export function toggleFavorite(current: string[], id: string) {
  const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id].slice(-40);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // sem armazenamento: o favorito só não fica salvo
  }
  window.dispatchEvent(new Event(EVENT));
}
