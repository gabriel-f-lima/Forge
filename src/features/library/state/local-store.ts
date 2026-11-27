"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Conjuntos persistidos no navegador (favoritos, checklists), com
 * sincronização entre componentes e abas. É uma conveniência por visitante:
 * quando houver conta de usuário, a mesma interface passa a sincronizar no servidor.
 */
const EVENT = "forge:local-store";
const EMPTY: readonly string[] = Object.freeze([]);
const cache = new Map<string, { raw: string | null; value: readonly string[] }>();

function read(key: string): readonly string[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    return EMPTY;
  }
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value;
  let value: readonly string[] = EMPTY;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) value = Object.freeze(parsed.filter((v): v is string => typeof v === "string"));
  } catch {
    value = EMPTY;
  }
  cache.set(key, { raw, value });
  return value;
}

function write(key: string, values: readonly string[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify(values));
  } catch {
    // armazenamento indisponível (modo privado, bloqueado): mantém só na sessão
    cache.set(key, { raw: JSON.stringify(values), value: Object.freeze([...values]) });
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: key }));
}

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(EVENT, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(EVENT, notify);
  };
}

export function useLocalSet(key: string) {
  const values = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => EMPTY,
  );

  const toggle = useCallback(
    (item: string) => {
      const current = read(key);
      write(key, current.includes(item) ? current.filter((v) => v !== item) : [...current, item]);
    },
    [key],
  );

  const clear = useCallback(() => write(key, []), [key]);

  return { values, has: (item: string) => values.includes(item), toggle, clear };
}

export function useFavorites() {
  return useLocalSet("forge:biblioteca:favoritos");
}

export function useChecklist(slug: string) {
  return useLocalSet(`forge:biblioteca:checklist:${slug}`);
}
