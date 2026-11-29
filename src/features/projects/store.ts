"use client";

import { useSyncExternalStore } from "react";
import { toBrief, type SiteBrief } from "./brief";

/**
 * Projetos salvos no aparelho (localStorage), como favoritos e checklists.
 * Os dados da empresa vêm da TomTom, que não permite guardá-los nos nossos
 * servidores sem acordo; no navegador de quem escolheu a empresa, ficam com ele.
 */
export interface Project {
  id: string;
  createdAt: number;
  brief: SiteBrief;
}

const KEY = "forge:projetos";
const EVENT = "forge:projetos";
const MAX = 50;
const EMPTY: readonly Project[] = Object.freeze([]);
let cache: { raw: string | null; value: readonly Project[] } | null = null;

function read(): readonly Project[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return cache?.value ?? EMPTY;
  }
  if (cache && cache.raw === raw) return cache.value;
  let value: readonly Project[] = EMPTY;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) {
      value = Object.freeze(
        parsed.flatMap((p) => {
          const brief = toBrief(p?.brief);
          const id = typeof p?.id === "string" && p.id.length <= 120 ? p.id : null;
          return brief && id ? [{ id, createdAt: Number(p.createdAt) || 0, brief }] : [];
        }),
      );
    }
  } catch {
    value = EMPTY;
  }
  cache = { raw, value };
  return value;
}

function write(projects: readonly Project[]) {
  const raw = JSON.stringify(projects);
  try {
    window.localStorage.setItem(KEY, raw);
  } catch {
    // armazenamento indisponível (modo privado, bloqueado): vale só até fechar a página
    cache = { raw, value: Object.freeze([...projects]) };
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(EVENT, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(EVENT, notify);
  };
}

/** null até carregar no navegador (no servidor não há projetos para mostrar). */
export function useProjects(): readonly Project[] | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

/** Cria ou atualiza o projeto (mesma empresa = mesmo projeto) e o põe no topo. */
export function saveProject(id: string, brief: SiteBrief) {
  const rest = read().filter((p) => p.id !== id);
  const existing = read().find((p) => p.id === id);
  write([{ id, createdAt: existing?.createdAt ?? Date.now(), brief }, ...rest].slice(0, MAX));
}

export function removeProject(id: string) {
  write(read().filter((p) => p.id !== id));
}
